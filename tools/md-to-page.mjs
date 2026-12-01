// 把创作手记 markdown 转成与视频页同风格的静态 HTML。
// 只覆盖这份文档实际用到的构件：标题、段落、表格、代码块、列表、引用、行内代码/粗体。
// 不引第三方 parser —— 为 411 行文档装一个依赖不值得。
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = process.argv[2] ?? 'docs/COMPETITION_CREATOR_NOTE_DRAFT.md';
const OUT = process.argv[3] ?? 'public/media/creator-note.html';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// 行内：先转义，再贴标签。代码优先，避免里面的 * 被当粗体。
function inline(text) {
  let s = esc(text);
  s = s.replace(/`([^`]+)`/g, (_, c) => `\u0000CODE${c}\u0001`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  s = s.replace(/(?<![*\w])\*([^*\n]+)\*(?!\w)/g, '<i>$1</i>');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  s = s.replace(/\u0000CODE([^\u0001]*)\u0001/g, (_, c) => `<code>${c}</code>`);
  return s;
}

const lines = readFileSync(SRC, 'utf8').split(/\r?\n/);
const out = [];
let i = 0;
let inCode = false;
let codeBuf = [];
let listType = null;      // 'ul' | 'ol' | null
let inTable = false;
let tableHead = false;

const closeList = () => { if (listType) { out.push(`</${listType}>`); listType = null; } };
const closeTable = () => { if (inTable) { out.push('</tbody></table>'); inTable = false; tableHead = false; } };

while (i < lines.length) {
  const raw = lines[i];
  const line = raw.replace(/\s+$/, '');

  // 代码块
  if (line.startsWith('```')) {
    if (!inCode) { closeList(); closeTable(); inCode = true; codeBuf = []; }
    else { out.push(`<pre><code>${esc(codeBuf.join('\n'))}</code></pre>`); inCode = false; }
    i += 1; continue;
  }
  if (inCode) { codeBuf.push(raw); i += 1; continue; }

  // 表格：连续的 | 开头行
  if (line.startsWith('|')) {
    if (!inTable) {
      closeList();
      // 第一行是表头，第二行是分隔线
      const cells = line.split('|').slice(1, -1).map((c) => inline(c.trim()));
      out.push('<table><thead><tr>' + cells.map((c) => `<th>${c}</th>`).join('') + '</tr></thead><tbody>');
      inTable = true; tableHead = true;
      i += 2; // 跳过表头与分隔线
      continue;
    }
    const cells = line.split('|').slice(1, -1).map((c) => inline(c.trim()));
    out.push('<tr>' + cells.map((c) => `<td>${c}</td>`).join('') + '</tr>');
    i += 1; continue;
  }
  closeTable();

  // 空行
  if (line === '') { closeList(); i += 1; continue; }

  // 标题
  const h = /^(#{1,4})\s+(.*)$/.exec(line);
  if (h) {
    closeList();
    const lv = h[1].length;
    const txt = inline(h[2]);
    if (lv === 1) out.push(`<h1>${txt}</h1>`);
    else if (lv === 2) out.push(`<h2>${txt}</h2>`);
    else if (lv === 3) out.push(`<h3>${txt}</h3>`);
    else out.push(`<h4>${txt}</h4>`);
    i += 1; continue;
  }

  // 引用
  if (line.startsWith('>')) {
    closeList();
    const body = line.replace(/^>\s?/, '');
    if (body.trim() === '') { i += 1; continue; }
    out.push(`<blockquote>${inline(body)}</blockquote>`);
    i += 1; continue;
  }

  // 分隔线
  if (/^---+$/.test(line)) { closeList(); out.push('<hr>'); i += 1; continue; }

  // 无序列表
  const ul = /^(\s*)[-*]\s+(.*)$/.exec(line);
  if (ul) {
    if (listType !== 'ul') { closeList(); out.push('<ul>'); listType = 'ul'; }
    out.push(`<li>${inline(ul[2])}</li>`);
    i += 1; continue;
  }

  // 有序列表
  const ol = /^(\s*)\d+\.\s+(.*)$/.exec(line);
  if (ol) {
    if (listType !== 'ol') { closeList(); out.push('<ol>'); listType = 'ol'; }
    out.push(`<li>${inline(ol[2])}</li>`);
    i += 1; continue;
  }

// 段落可能跨多行（原文里有 `**...` 从上一行开、下一行收的地方），
// 必须先把连续的非空普通行合并成一个段落再跑 inline，
// 否则跨行的粗体会漏转，页面上会露出字面的 **。
closeList();
{
  const para = [line];
  i += 1;
  while (i < lines.length) {
    const ln = lines[i].replace(/\s+$/, '');
    if (ln === '' || ln.startsWith('#') || ln.startsWith('|') || ln.startsWith('>') ||
        ln.startsWith('```') || /^---+$/.test(ln) ||
        /^\s*[-*]\s+/.test(ln) || /^\s*\d+\.\s+/.test(ln)) break;
    para.push(ln);
    i += 1;
  }
  out.push(`<p>${inline(para.join(' '))}</p>`);
}
}
closeList(); closeTable();

// 首个 h1 提到 hero 区，正文里去掉避免重复
let body = out.join('\n');
const h1m = /<h1>([\s\S]*?)<\/h1>/.exec(body);
const title = h1m ? h1m[1] : '创作手记';
if (h1m) body = body.replace(h1m[0], '');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  :root{--ink:#05080b;--panel:#0d1318;--line:#1e2a33;--text:#ece8d8;--dim:#8a867c;--sec:#a8a49a;--green:#a8e0c8;--amber:#f4b66a}
  *{box-sizing:border-box}
  body{margin:0;background:var(--ink);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Microsoft YaHei","PingFang SC",sans-serif;line-height:1.78;-webkit-font-smoothing:antialiased}
  .wrap{max-width:820px;margin:0 auto;padding:44px 20px 90px}
  h1{font-size:30px;color:var(--green);font-weight:600;margin:0 0 6px;letter-spacing:.02em}
  .lead{color:var(--dim);font-size:14px;margin:0 0 8px}
  .lead a{color:var(--amber);text-decoration:none}
  .lead a:hover{text-decoration:underline}
  h2{font-size:21px;margin:46px 0 14px;font-weight:600;padding-bottom:8px;border-bottom:1px solid var(--line)}
  h2::before{content:"▍";color:var(--green);margin-right:8px}
  h3{font-size:16px;margin:30px 0 10px;color:var(--green);font-weight:600}
  h4{font-size:15px;margin:22px 0 8px;color:var(--sec);font-weight:600}
  p{margin:12px 0;font-size:15px}
  a{color:var(--amber);text-decoration:none;word-break:break-all}
  a:hover{text-decoration:underline}
  code{background:#141c22;padding:1.5px 5px;border-radius:3px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;color:var(--amber)}
  pre{background:var(--panel);border:1px solid var(--line);border-radius:4px;padding:14px 16px;overflow-x:auto;font-size:12.5px;line-height:1.6}
  pre code{background:none;padding:0;color:var(--sec)}
  blockquote{background:var(--panel);border-left:3px solid var(--green);margin:16px 0;padding:12px 16px;font-size:14px;color:var(--sec)}
  blockquote p{margin:0;font-size:14px}
  ul,ol{padding-left:22px;margin:12px 0}
  li{margin:6px 0;font-size:15px}
  hr{border:0;border-top:1px solid var(--line);margin:34px 0}
  table{width:100%;border-collapse:collapse;font-size:13.5px;margin:16px 0;display:block;overflow-x:auto}
  th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}
  th{color:var(--dim);font-weight:500;font-size:13px;white-space:nowrap}
  /* 第一列多是短标签（作品名称 / 作者 / 参赛方向），折成两行很难看。
     给一个最小宽度而不是 nowrap —— nowrap 会让「已知问题」「证据位置」
     这类长条目撑破表格，反而更糟。 */
  td:first-child{color:var(--sec);min-width:5.2em}
  b{color:#fff;font-weight:600}
  footer{margin-top:60px;padding-top:20px;border-top:1px solid var(--line);font-size:13px;color:var(--dim)}
  .back{display:inline-block;margin-bottom:22px;font-size:13px;color:var(--dim)}
  .back:hover{color:var(--amber)}
  @media(max-width:600px){.wrap{padding:26px 14px 60px}h1{font-size:23px}h2{font-size:18px}p,li{font-size:14.5px}}
</style>
</head>
<body>
<div class="wrap">
<a class="back" href="./">← 演示视频与证据</a>
${body}
<footer>
  作者：朱玉阳（Zhuyuyangyy）· 代码以 MIT 开放 ·
  <a href="https://www.modelscope.cn/studios/a1578804454/floor-100000">游戏本体</a>
</footer>
</div>
</body>
</html>
`;

writeFileSync(OUT, html, 'utf8');
console.log(`写入 ${OUT}  (${(html.length / 1024).toFixed(1)} kB)`);
console.log(`标题: ${title}`);
console.log(`表格数: ${(body.match(/<table>/g) || []).length}  代码块: ${(body.match(/<pre>/g) || []).length}  小标题: ${(body.match(/<h[234]>/g) || []).length}`);