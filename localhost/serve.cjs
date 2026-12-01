// A dependency-free preview of the exported files. No Next.js runtime or API routes.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.mjs': 'application/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.woff': 'font/woff', '.pdf': 'application/pdf' };
function createPreviewServer(root) {
  root = fs.realpathSync(root);
  return http.createServer((request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405, { Allow: 'GET, HEAD' }); response.end(); return; }
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
    catch { response.writeHead(400); response.end(); return; }
    if (pathname.includes('\\') || pathname.includes('\0')) { response.writeHead(400); response.end(); return; }
    let file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep) && file !== root) { response.writeHead(403); response.end(); return; }
    try {
      // Mirror the explicit Vercel HTML route rewrites, never asset casing.
      if (!path.extname(pathname)) {
        const segments = pathname.split('/').filter(Boolean);
        let candidate = root;
        for (const segment of segments) {
          const match = fs.readdirSync(candidate).find(name => name.toLowerCase() === segment.toLowerCase());
          if (!match) throw new Error('Missing route');
          candidate = path.join(candidate, match);
        }
        if (!fs.existsSync(path.join(candidate, 'index.html'))) throw new Error('Missing HTML route');
        const canonical = '/' + path.relative(root, candidate).replaceAll(path.sep, '/');
        if (canonical !== pathname.replace(/\/$/, '') && canonical !== pathname) {
          response.writeHead(308, { Location: canonical + new URL(request.url, 'http://localhost').search }); response.end(); return;
        }
        file = candidate;
      }
      if (fs.statSync(file).isDirectory()) {
        if (!pathname.endsWith('/')) { response.writeHead(308, { Location: pathname + '/' + new URL(request.url, 'http://localhost').search }); response.end(); return; }
        file = path.join(file, 'index.html');
      }
      file = fs.realpathSync(file);
      if (!file.startsWith(root + path.sep)) throw new Error('Outside preview');
      const { size } = fs.statSync(file);
      let start = 0, end = size - 1, status = 200;
      const headers = { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes', 'X-Robots-Tag': 'noindex, nofollow' };
      if (request.headers.range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
        if (match && (match[1] || match[2])) {
          if (!match[1]) start = Math.max(0, size - Number(match[2]));
          else { start = Number(match[1]); if (match[2]) end = Math.min(end, Number(match[2])); }
        }
        if (!match || !(match[1] || match[2]) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) {
          response.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}` }); response.end(); return;
        }
        status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
      }
      headers['Content-Length'] = Math.max(0, end - start + 1);
      response.writeHead(status, headers);
      if (request.method === 'HEAD' || !size) response.end();
      else fs.createReadStream(file, { start, end }).on('error', () => response.destroy()).pipe(response);
    } catch {
      response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      if (request.method === 'HEAD') response.end();
      else response.end(fs.existsSync(path.join(root, '404.html')) ? fs.readFileSync(path.join(root, '404.html')) : 'Not found');
    }
  });
}

function start(siteRoot) {
  if (!siteRoot || !fs.existsSync(path.join(siteRoot, 'present', 'intro', 'index.html'))) {
    throw new Error('Could not find the extracted portfolio. Run Start Portfolio.bat.');
  }
  const server = createPreviewServer(siteRoot);
  const host = '127.0.0.1';
  let port = 3241;
  server.on('error', error => {
    if (port !== 0 && ['EADDRINUSE', 'EACCES'].includes(error.code)) {
      port = 0;
      server.listen(port, host);
      return;
    }
    console.error(error.message);
    process.exitCode = 1;
  });
  server.once('listening', () => {
    const home = `http://${host}:${server.address().port}/`;
    const presentation = `${home}present/intro/?slugs=intotheether-space,canningclimb,horizonhues,spider#intro-hello`;
    console.log(`Portfolio: ${home}\nPresentation: ${presentation}\nClose this window to stop localhost.`);
    if (process.env.PORTFOLIO_NO_BROWSER === '1') return;
    const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', presentation], {
      detached: true, windowsHide: true, stdio: 'ignore',
    });
    browser.on('error', () => console.log('Open the presentation address above in your browser.'));
    browser.unref();
  });
  server.listen(port, host);
}

if (require.main === module) start(process.argv[2]);
