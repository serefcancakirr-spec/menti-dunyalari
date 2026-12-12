// Serves a built folder the way GitHub Pages does: under a sub-folder (e.g. /menti-dunyalari/), 404.html for unknown paths.
// Usage: node pages-server.cjs <folder> <port> <prefix>
const http = require('http');
const fs = require('fs');
const path = require('path');
const [root, port, prefix = '/'] = process.argv.slice(2);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
http
  .createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const pre = prefix.endsWith('/') ? prefix : prefix + '/';
    if (!(url + '/').startsWith(pre)) {
      res.writeHead(404);
      return res.end('not found');
    }
    let rel = url.slice(pre.length) || 'index.html';
    let file = path.join(root, rel);
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) {
      res.writeHead(404, { 'content-type': types['.html'] });
      return res.end(fs.readFileSync(path.join(root, '404.html')));
    }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  })
  .listen(Number(port), '127.0.0.1');
