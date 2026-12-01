// 线上部署验收：不看截图，只看事实。
// 判据三项：
//   1. 门户 iframe 里的 index.html 引用哪个 bundle（应与部署线本地 build 一致）
//   2. 白盒 grep 命中若干字符串（证明新代码真的在线上）
//   3. 真实浏览器能启动游戏并写入存档键
import { chromium } from 'playwright';

const STUDIO = 'https://www.modelscope.cn/studios/a1578804454/floor-100000';
const EXPECT_BUNDLE = process.env.EXPECT_BUNDLE ?? 'index-HSbcweit.js';

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));

console.log('→ 打开门户页', STUDIO);
await page.goto(STUDIO, { waitUntil: 'domcontentloaded', timeout: 90_000 });
await page.waitForTimeout(6000);

// 找到承载应用的那个 iframe
const frames = page.frames().filter((f) => f !== page.mainFrame());
console.log(`  子 frame 数: ${frames.length}`);
for (const f of frames) {
  console.log(`  frame url: ${f.url().slice(0, 100)}`);
}

let appFrame = null;
for (const f of frames) {
  try {
    const hasCanvas = await f.evaluate(() => !!document.querySelector('canvas'));
    if (hasCanvas) { appFrame = f; break; }
  } catch { /* 跨源 frame 可能取不到 */ }
}
if (!appFrame) {
  // 退一步：按 url 猜
  appFrame = frames.find((f) => f.url().includes('ms.show')) ?? frames[0] ?? null;
}
if (!appFrame) { console.log('✗ 没找到应用 frame'); await browser.close(); process.exit(1); }
console.log('→ 应用 frame:', appFrame.url().slice(0, 120));

// 判据 1：取这个 frame 的 index.html 源码里引用的 bundle
let html = '';
try {
  html = await appFrame.content();
} catch {
  const r = await appFrame.request.get(appFrame.url());
  html = await r.text();
}
const m = html.match(/assets\/index-[A-Za-z0-9_-]+\.js/);
const actualBundle = m ? m[0].split('/').pop() : '(未取到)';
console.log(`\n[判据1] bundle 名: ${actualBundle}`);
console.log(`        期望: ${EXPECT_BUNDLE}  → ${actualBundle === EXPECT_BUNDLE ? '✓ 一致' : '✗ 不一致'}`);

// 判据 2：白盒 grep —— 直接抓 bundle 源码找特征串
// frame url 带 query（?t=...&__theme=light&backend_url=/），直接拼会把
// /assets/... 塞进 query 里，拿到的是 2kB 的错误页。必须剥掉 query。
const u = new URL(appFrame.url());
const base = `${u.origin}${u.pathname.replace(/[^/]*$/, '')}`;
const bundleUrl = base + m?.[0];
console.log(`\n[判据2] 抓 bundle: ${bundleUrl}`);
// 探针必须是「压缩后仍会存活」的字符串常量或字面量。
// crowd / npcTick / drawCrowd 是函数名，rolldown 压缩后会被重命名，
// 本地 dist 里 grep 结果就是 0 —— 用它们做探针只会误报，已剔除。
const needles = [
  ['对话面板标题「对话」', '对话'],
  ['来源标签「基础对白」', '基础对白'],
  ['通铺搜刮键 bunksearch', 'bunksearch'],
  ['通铺拆解键 bunkgone', 'bunkgone'],
  ['章节卡「第 1 章」', '第 1 章'],
];
let src = '';
try {
  const r = await ctx.request.get(bundleUrl, { timeout: 60_000 });
  src = await r.text();
  console.log(`        HTTP ${r.status()} / ${(src.length / 1024).toFixed(0)} kB`);
} catch (e) {
  console.log('        抓取失败:', String(e).slice(0, 120));
}
let hit = 0;
for (const [label, needle] of needles) {
  const ok = src.includes(needle);
  if (ok) hit += 1;
  console.log(`        ${ok ? '✓' : '✗'} ${label} (${needle})`);
}
console.log(`        命中 ${hit}/${needles.length}`);

// 判据 3：真实浏览器启动游戏 + 存档键
console.log('\n[判据3] 真实浏览器启动游戏');
try { await appFrame.waitForSelector('canvas', { timeout: 30_000 }); } catch { /* ignore */ }
await page.waitForTimeout(8000);
const canvasBox = await (async () => {
  try { return await appFrame.evaluate(() => { const c = document.querySelector('canvas'); return c ? { w: c.width, h: c.height } : null; }); } catch { return null; }
})();
console.log('        canvas:', canvasBox ? `${canvasBox.w}x${canvasBox.h}` : '(跨源取不到)');

const keys = await (async () => {
  try { return await appFrame.evaluate(() => Object.keys(localStorage)); }
  catch { try { return await page.evaluate(() => Object.keys(localStorage)); } catch { return []; } }
})();
console.log('        localStorage keys:', JSON.stringify(keys));
const save = await (async () => {
  try {
    return await appFrame.evaluate(() => {
      const raw = localStorage.getItem('floor100000.save.v1');
      return raw ? JSON.parse(raw) : null;
    });
  } catch { return null; }
})();
if (save) {
  const s = save.state ?? save;
  console.log(`        存档: status=${s.status} floor=${s.floor} day=${s.day}`);
} else {
  console.log('        存档: (还没写，需真实操作触发)');
}

console.log('\npageerror:', errors.length ? errors.slice(0, 3) : '无');
console.log('\n结论:',
  actualBundle === EXPECT_BUNDLE ? 'bundle 已更新' : 'bundle 未更新',
  '/ 白盒', `${hit}/${needles.length}`,
  '/ canvas', canvasBox ? 'OK' : 'n/a');

await browser.close();