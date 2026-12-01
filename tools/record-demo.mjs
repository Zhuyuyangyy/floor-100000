// 演示视频录制脚本 —— 真实按键驱动，不注入状态、不改存档。
//
// 与 e2e/goldenRouteHarness.ts 同一套操作原语（walkTo / interact / pickOption），
// 但这里不跑断言，只负责把「评委黄金路线」按真实节奏走一遍并留视频。
//
// 用法：
//   BASE_URL=http://127.0.0.1:7860 node tools/record-demo.mjs
//
// 输出：artifacts/demo-video/<run>/*.webm（Playwright 逐页录制）
// 后续由 ffmpeg 合成 mp4 + 字幕。
import { chromium } from '@playwright/test';
import { mkdir, writeFile, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:7860';
const SEED = Number(process.env.SEED ?? 42);
const OUT_DIR = process.env.OUT_DIR ?? 'artifacts/demo-video';
const STAMP = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const RUN_DIR = join(OUT_DIR, `run-${STAMP}`);

/** 一个可观察的事件流，合成字幕时按时间码对齐 */
const timeline = [];
const t0 = Date.now();
function mark(kind, text, extra = {}) {
  const rec = { t: Number(((Date.now() - t0) / 1000).toFixed(2)), kind, text, ...extra };
  timeline.push(rec);
  console.log(`[${rec.t.toFixed(2).padStart(6)}s] ${kind.padEnd(8)} ${text}`);
  return rec;
}

// ── 操作原语：全部走真实按键 ────────────────────────────────────────────────
async function playerX(page) {
  return page.evaluate(() => Math.round(
    (window.__PHASER_SESSION__?.getState()?.player?.x) ?? 0,
  ));
}

async function sceneActive(page, key) {
  return page.evaluate((k) => {
    const g = window.__PHASER_GAME__;
    return !!g && g.scene.getScenes(true).some((s) => s.scene.key === k);
  }, key);
}

async function waitScene(page, key, timeout = 40_000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await sceneActive(page, key)) return;
    await page.waitForTimeout(120);
  }
  throw new Error(`scene ${key} never became active`);
}

async function walkTo(page, targetX, speedHold = 110) {
  const start = Date.now();
  while (Date.now() - start < 45_000) {
    const cur = await playerX(page);
    if (Math.abs(cur - targetX) <= 8) break;
    const key = cur < targetX ? 'ArrowRight' : 'ArrowLeft';
    await page.keyboard.down(key);
    await page.waitForTimeout(speedHold);
    await page.keyboard.up(key);
    await page.waitForTimeout(50);
  }
  await page.keyboard.up('ArrowRight').catch(() => {});
  await page.keyboard.up('ArrowLeft').catch(() => {});
  await page.waitForTimeout(180);
  return playerX(page);
}

async function labelX(page, needle) {
  return page.evaluate((n) => {
    const list = window.__PHASER_GAME__?.scene.getScene('Game')?.children.list ?? [];
    const hit = list.find((o) => o.type === 'Text' && o.visible && (o.text ?? '').trim().startsWith(n));
    return hit ? Math.round(hit.x) : null;
  }, needle);
}

async function visibleTexts(page) {
  return page.evaluate(() => {
    const list = window.__PHASER_GAME__?.scene.getScene('Game')?.children.list ?? [];
    return list.filter((o) => o.type === 'Text' && o.visible)
      .map((o) => (o.text ?? '').trim()).filter((t) => t.length > 0);
  });
}

async function dialogueOpen(page) {
  return page.evaluate(() => window.__PHASER_GAME__?.scene.getScene('Game')?.dialogueOpen === true);
}

async function dialogueOptions(page) {
  return page.evaluate(() => (
    window.__PHASER_GAME__?.scene.getScene('Game')?.dialogueOptions ?? []
  ).map((o) => (o.text ?? '').trim()));
}

async function dialogueMessage(page) {
  return page.evaluate(() => window.__PHASER_GAME__?.scene.getScene('Game')?.dialogueMessage?.text ?? '');
}

async function dialogueSource(page) {
  return page.evaluate(() => window.__PHASER_GAME__?.scene.getScene('Game')?.dialogueSource?.text ?? '');
}

async function pickOption(page, label) {
  const all = await dialogueOptions(page);
  const idx = all.indexOf(label);
  if (idx < 0) throw new Error(`option missing: ${label} in ${JSON.stringify(all)}`);
  for (let i = 0; i < 16; i += 1) {
    const cur = await page.evaluate(
      () => window.__PHASER_GAME__?.scene.getScene('Game')?.dialogue?.selected ?? -1,
    );
    if (cur === idx) return;
    await page.keyboard.press(cur < idx ? 'ArrowDown' : 'ArrowUp');
    await page.waitForTimeout(130);
  }
  throw new Error(`cursor stuck away from ${label}`);
}

async function pickOptionLike(page, prefix) {
  const all = await dialogueOptions(page);
  const label = all.find((o) => o.startsWith(prefix));
  if (!label) throw new Error(`no option starting with ${prefix} in ${JSON.stringify(all)}`);
  await pickOption(page, label);
  return label;
}

async function openDialogue(page) {
  await page.keyboard.press('E');
  const start = Date.now();
  while (Date.now() - start < 15_000) {
    if (await dialogueOpen(page)) return;
    await page.waitForTimeout(100);
  }
  throw new Error('dialogue never opened');
}

async function readState(page) {
  return page.evaluate(() => window.__PHASER_SESSION__?.getState() ?? null);
}

async function readNpc(page, id) {
  return page.evaluate((npcId) => {
    const raw = window.__PHASER_SESSION__?.getState()?.npcStates?.[npcId];
    if (!raw) return null;
    try {
      const n = JSON.parse(raw);
      return {
        trust: n.relationship?.player ?? null,
        memoryCount: n.memory?.length ?? 0,
        inventory: (n.competitionInventory ?? []).map((x) => `${x.itemId}x${x.quantity}`),
      };
    } catch { return null; }
  }, id);
}

function qty(state, id) {
  return state?.player?.inventory?.slots?.find((s) => s.itemId === id)?.quantity ?? 0;
}

// ── 主流程 ──────────────────────────────────────────────────────────────────
async function main() {
  await mkdir(RUN_DIR, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ['--force-device-scale-factor=1', '--hide-scrollbars'],
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: RUN_DIR, size: { width: 1280, height: 720 } },
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  });
  const page = await context.newPage();

  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));

  const evidence = { base: BASE, seed: SEED, timeline, runs: {} };

  try {
    // ① 标题菜单
    mark('nav', '打开公开试玩地址');
    // debug=1 在生产包里只注册**只读快照**（src/main.ts:79-90），
    // 这里只用它读状态做时间线标注，没有任何写入通道被使用。
    await page.goto(`${BASE}/?seed=${SEED}&debug=1&demo=ai-npc`, { waitUntil: 'domcontentloaded' });
    await waitScene(page, 'Menu');
    await page.waitForTimeout(1500);
    mark('scene', '标题界面：开始新游戏');
    await page.screenshot({ path: join(RUN_DIR, '01-menu.png') });

    // ② 进游戏
    await page.locator('canvas').first().click({ position: { x: 10, y: 10 } });
    await page.waitForTimeout(400);
    await page.keyboard.press('Enter');
    await waitScene(page, 'MetaSelect');
    await page.waitForTimeout(600);
    mark('scene', '选人界面');
    await page.screenshot({ path: join(RUN_DIR, '02-select.png') });

    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press('Enter');
      const started = await (async () => {
        const s = Date.now();
        while (Date.now() - s < 2500) {
          if (await sceneActive(page, 'Game')) return true;
          await page.waitForTimeout(150);
        }
        return false;
      })();
      if (started) break;
    }
    await waitScene(page, 'Game');
    await page.waitForTimeout(2000);

    const hud = (await visibleTexts(page)).join(' | ');
    mark('scene', '第一层开局', { hud });
    await page.screenshot({ path: join(RUN_DIR, '03-floor1-start.png') });

    const s0 = await readState(page);
    evidence.runs.start = {
      floor: s0?.currentFloor, day: s0?.day,
      clean_water: qty(s0, 'clean_water'),
    };

    // ③ 走到楼梯上二层
    mark('nav', '走到上行楼梯');
    await walkTo(page, 40);
    await page.waitForTimeout(500);
    await page.keyboard.press('E');
    await page.waitForFunction(
      () => window.__PHASER_SESSION__?.getState()?.currentFloor === 2,
      undefined, { timeout: 25_000 },
    );
    await page.waitForTimeout(2200);
    mark('scene', '抵达第二层');
    await page.screenshot({ path: join(RUN_DIR, '04-floor2.png') });

    // ④ 开维修材料箱
    const boxX = await labelX(page, '维修材料箱');
    if (boxX === null) throw new Error('没有找到维修材料箱');
    mark('nav', `走到维修材料箱 (x=${boxX})`);
    await walkTo(page, boxX);
    await page.waitForTimeout(400);
    await page.keyboard.press('E');
    await page.waitForTimeout(1800);
    const s1 = await readState(page);
    evidence.runs.repairCache = { wood: qty(s1, 'wood'), tape: qty(s1, 'tape') };
    mark('event', `拿到维修材料：木材×${qty(s1, 'wood')}、胶带×${qty(s1, 'tape')}`);
    await page.screenshot({ path: join(RUN_DIR, '05-cache-looted.png') });

    // ⑤ 找阿林、赠礼
    const alinX = await labelX(page, '阿林');
    if (alinX === null) throw new Error('没有找到阿林');
    mark('nav', `走到阿林 (x=${alinX})`);
    await walkTo(page, alinX);
    await page.waitForTimeout(500);
    await openDialogue(page);
    await page.waitForTimeout(1800);

    const npcBefore = await readNpc(page, 'alin');
    const srcLabel = await dialogueSource(page);
    mark('event', `对话打开｜来源=${srcLabel || '(加载中)'}｜信任=${npcBefore?.trust}`);
    await page.screenshot({ path: join(RUN_DIR, '06-dialogue-open.png') });

    // 等模型回第一句。开场白是异步补的：先显示基础台词，模型回来再替换。
    // 判据不是「等够几秒」，而是「来源标签从基础对白变成代理」，或者超时。
    mark('nav', '等模型生成开场白');
    const openingDeadline = Date.now() + 45_000;
    let srcAfter = await dialogueSource(page);
    while (Date.now() < openingDeadline) {
      srcAfter = await dialogueSource(page);
      if (srcAfter && !srcAfter.includes('基础对白')) break;
      await page.waitForTimeout(600);
    }
    const firstLine = await dialogueMessage(page);
    mark('event', `阿林开口｜来源=${srcAfter}｜「${(firstLine || '').slice(0, 40)}」`);
    // 模型这句台词是给评委看的关键证据，只停 1 秒等于没录到。
    // 停 4.5 秒：够读完一句 30 字的中文，又不至于让节奏拖沓。
    await page.waitForTimeout(4500);
    await page.screenshot({ path: join(RUN_DIR, '07-alin-speaking.png') });

    // 赠礼：送三次净水，把信任推过维修门槛（70）
    for (let round = 1; round <= 3; round += 1) {
      mark('nav', `第 ${round} 次赠礼：选择「赠礼」`);
      await pickOption(page, '赠礼');
      await page.waitForTimeout(300);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1000);
      const giftOpts = await dialogueOptions(page);
      if (round === 1) {
        mark('event', `赠礼面板：${giftOpts.join(' / ')}`);
        await page.screenshot({ path: join(RUN_DIR, '08-gift-list.png') });
      }

      await pickOptionLike(page, '赠送 净水');
      await page.waitForTimeout(300);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(3500);

      const sRound = await readState(page);
      const npcRound = await readNpc(page, 'alin');
      mark(
        'event',
        `赠礼 ${round}/3 生效：净水剩 ${qty(sRound, 'clean_water')}｜`
        + `阿林 ${JSON.stringify(npcRound?.inventory)}｜信任 ${npcRound?.trust}｜记忆 ${npcRound?.memoryCount} 条`,
      );
      await page.screenshot({ path: join(RUN_DIR, `09-after-gift-${round}.png`) });

      // 回到主菜单才能再选赠礼
      const backNow = (await dialogueOptions(page)).find((o) => o === '返回');
      if (backNow) {
        await pickOption(page, '返回');
        await page.waitForTimeout(250);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(1500);
      }
    }

    const s2 = await readState(page);
    const npcAfter = await readNpc(page, 'alin');
    evidence.runs.gift = {
      clean_water_after: qty(s2, 'clean_water'),
      npc_inventory: npcAfter?.inventory,
      trust_before: npcBefore?.trust,
      trust_after: npcAfter?.trust,
      memory_before: npcBefore?.memoryCount,
      memory_after: npcAfter?.memoryCount,
      source: await dialogueSource(page),
      message: await dialogueMessage(page),
    };
    mark(
      'event',
      `送完三瓶：净水 ${qty(s2, 'clean_water')} 瓶在手｜阿林 ${JSON.stringify(npcAfter?.inventory)}｜`
      + `信任 ${npcBefore?.trust ?? '(初始)'}→${npcAfter?.trust}｜记忆 ${npcAfter?.memoryCount} 条`,
    );

    // ⑥ 维修门
    mark('nav', '选择「维修门计划」');
    const opts2 = await dialogueOptions(page);
    const repairLabel = opts2.find((o) => o.includes('维修'));
    if (!repairLabel) throw new Error(`维修选项不在列表：${JSON.stringify(opts2)}`);
    await pickOption(page, repairLabel);
    await page.waitForTimeout(300);
    await page.keyboard.press('Enter');

    // 真实模型决策要 5–10 秒，外加可能是失败重试。等到占位文案被真正的
    // 结果替换为止，而不是干等一个固定秒数——固定秒数要么录到「校验…」，
    // 要么白等。
    mark('nav', '维修请求已提交，等模型与规则裁决');
    const repairDeadline = Date.now() + 60_000;
    let repairMsg = '';
    while (Date.now() < repairDeadline) {
      repairMsg = await dialogueMessage(page);
      if (repairMsg && !repairMsg.includes('只读观察')) break;
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(1500);
    repairMsg = await dialogueMessage(page);
    const s3 = await readState(page);
    evidence.runs.repair = {
      message: repairMsg,
      source: await dialogueSource(page),
      wood_after: qty(s3, 'wood'),
      tape_after: qty(s3, 'tape'),
      flags: s3?.flags,
    };
    mark('event', `维修结果：「${repairMsg}」｜木材剩 ${qty(s3, 'wood')}、胶带剩 ${qty(s3, 'tape')}`);
    await page.screenshot({ path: join(RUN_DIR, '10-repair-done.png') });

    // ⑦ 关对话，走到楼梯上三层
    await page.keyboard.press('E');
    await page.waitForTimeout(1200);
    mark('nav', '关闭对话，走向上行楼梯');
    await walkTo(page, 40);
    await page.waitForTimeout(600);
    await page.keyboard.press('E');

    // 上楼是一次「换层」渐变，门没开时按 E 什么都不会发生——
    // 这里等到楼层真的变成 3 才算成功，超时则如实记录没上去。
    let s4 = await readState(page);
    const climbDeadline = Date.now() + 30_000;
    while (Date.now() < climbDeadline && s4?.currentFloor !== 3) {
      await page.waitForTimeout(500);
      s4 = await readState(page);
    }
    const on3 = s4?.currentFloor === 3;
    mark('event', `楼层现在是第 ${s4?.currentFloor} 层`);
    await page.screenshot({ path: join(RUN_DIR, '11-floor3.png') });

    // ⑧ 等结算卡
    await page.waitForTimeout(3000);
    const endTexts = (await visibleTexts(page)).join(' | ');
    evidence.runs.chapter1 = { floor: s4?.currentFloor, texts: endTexts.slice(0, 300) };
    mark('event', `结算/画面文本：${endTexts.slice(0, 120)}`);
    await page.screenshot({ path: join(RUN_DIR, '12-chapter1.png') });
    // 结算卡是「第 1 章完成」的成品证据，停 5 秒让评委读完两个出口。
    await page.waitForTimeout(5000);

    // ⑨ Judge Mode 证据面板
    mark('nav', '打开 Judge Mode 证据面板');
    await page.evaluate(() => {
      const btn = document.querySelector('[data-judge-toggle], #judge-toggle, .judge-toggle');
      if (btn) btn.click();
    });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: join(RUN_DIR, '13-judge-mode.png') });
    mark('scene', 'Judge Mode：规则裁决与来源留痕');

    // 收尾：面板留 6 秒，视频最后一帧停在「可审计」这件事上。
    await page.waitForTimeout(6000);

    evidence.pageErrors = pageErrors;
    evidence.ok = pageErrors.length === 0 && on3;
  } catch (err) {
    evidence.error = String(err?.message ?? err);
    evidence.pageErrors = pageErrors;
    console.error('录制中断:', evidence.error);
    await page.screenshot({ path: join(RUN_DIR, 'error.png') }).catch(() => {});
  } finally {
    await page.waitForTimeout(600);
    const videoPath = await page.video()?.path().catch(() => null);
    await context.close();
    await browser.close();

    if (videoPath && existsSync(videoPath)) {
      const dest = join(RUN_DIR, 'raw.webm');
      await cp(videoPath, dest);
      evidence.rawVideo = dest;
      console.log('视频:', dest);
    }
    await writeFile(join(RUN_DIR, 'timeline.json'), JSON.stringify(evidence, null, 2), 'utf8');
    console.log('时间线:', join(RUN_DIR, 'timeline.json'));
    console.log('证据:', JSON.stringify(evidence.runs, null, 2));
    if (evidence.error) process.exitCode = 1;
  }
}

main();