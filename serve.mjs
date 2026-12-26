// 本地预览：node serve.mjs [目录] ，默认打开 site/，改完代码刷新网页就生效。tools/ 里的检查脚本也用这里的 handler
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json' };
export const handler = (root) => (req, res) => {
  let f; try { f = path.join(root, decodeURIComponent(req.url.split('?')[0])); } catch { res.writeHead(400); return res.end(); }
  if (f !== root && !f.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  const head = { 'content-type': TYPE[path.extname(f).slice(1)] || 'application/octet-stream', 'cache-control': 'no-store' }, size = fs.statSync(f).size;
  // 只要文件里的一段（Range: bytes=从-到），录音是这样一句一句取的
  const m = /^bytes=(\d+)-(\d+)$/.exec(req.headers.range || '');
  if (m && +m[1] <= +m[2] && +m[1] < size) {
    const from = +m[1], to = Math.min(+m[2], size - 1);
    res.writeHead(206, { ...head, 'content-range': `bytes ${from}-${to}/${size}`, 'content-length': to - from + 1 });
    return fs.createReadStream(f, { start: from, end: to }).pipe(res);
  }
  res.writeHead(200, { ...head, 'content-length': size });
  fs.createReadStream(f).pipe(res);
};
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), process.argv[2] || 'site'), port = +process.env.PORT || 8080;
  http.createServer(handler(root)).listen(port, '127.0.0.1', () => console.log(`打开 http://localhost:${port}`));
}
