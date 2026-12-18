import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const types = { '.html': 'text/html; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.ttf': 'font/ttf' };
createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const file = path.endsWith('/') ? `${path}index.html` : path;
  const type = types[extname(file)];
  if (!type || !/^\/[\w@./-]+$/.test(file)) return response.writeHead(404).end();
  try {
    const body = await readFile(join('site-build', file));
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' }).end(body);
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(error);
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
}).listen(8175, '127.0.0.1', () => console.log('http://127.0.0.1:8175/'));
