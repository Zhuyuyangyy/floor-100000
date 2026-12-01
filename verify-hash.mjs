// 从门户 iframe 内部抓 bundle 源码，与本地产物做 SHA256 逐字节对拍。
// 这是最强判据：内容一致 ⇒ 本地的一切验证（含对话框标题可见性）等价于线上。
import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const STUDIO = 'https://www.modelscope.cn/studios/a1578804454/floor-100000';
const LOCAL = 'dist/assets/index-HSbcweit.js';

const localBuf = readFileSync(LOCAL);
const localHash = createHash('sha256').update(localBuf).digest('hex');
console.log(`本地 ${LOCAL}`);
console.log(`  sha256=${localHash}`);
console.log(`  size=${localBuf.length}`);

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(STUDIO, { waitUntil: 'domcontentloaded', timeout: 90_000 });
await page.waitForTimeout(6000);

let app = null;
for (const f of page.frames()) {
  if (f === page.mainFrame()) continue;
  try { if (await f.evaluate(() => !!document.querySelector('canvas'))) { app = f; break; } } catch { /* */ }
}
if (!app) app = page.frames().find((f) => f.url().includes('ms.show'));
const u = new URL(app.url());
const base = `${u.origin}${u.pathname.replace(/[^/]*$/, '')}`;

const bundleName = 'index-HSbcweit.js';
const url = base + 'assets/' + bundleName;
console.log(`\n线上 ${url}`);
const r = await ctx.request.get(url, { timeout: 120_000 });
const remoteBuf = Buffer.from(await r.body());
const remoteHash = createHash('sha256').update(remoteBuf).digest('hex');
console.log(`  HTTP ${r.status()}`);
console.log(`  sha256=${remoteHash}`);
console.log(`  size=${remoteBuf.length}`);

const same = localHash === remoteHash;
console.log(`\n逐字节对拍: ${same ? '✓ 完全一致' : '✗ 不一致'}`);
if (!same) {
  console.log(`  长度差 = ${remoteBuf.length - localBuf.length} bytes`);
}
await browser.close();
process.exit(same ? 0 : 1);