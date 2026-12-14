import { createReadStream } from 'node:fs';
import { stat, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const mount = '/Free-lance/';
const media = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};
let newWorker = false;

const server = createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const url = new URL(request.url, 'http://127.0.0.1');
    const path = decodeURIComponent(url.pathname);
    if (!path.startsWith(mount)) {
      response.writeHead(404).end();
      return;
    }
    if (request.headers['x-tecsafe-offline'] === 'true') {
      response.destroy();
      return;
    }
    const name = path.slice(mount.length) || 'index.html';
    const updateHost = request.headers.host === 'localhost:4181';
    if (updateHost && name === '__test-update') {
      newWorker = url.searchParams.get('enabled') === 'true';
      response.writeHead(204).end();
      return;
    }
    if (updateHost && newWorker && name === 'assets/cache.js') {
      const code = await readFile(resolve(root, name), 'utf8');
      response.writeHead(200, { 'Content-Type': media['.js'], 'Cache-Control': 'no-store' })
        .end(code.replace(/offlineVersion = '[^']+'/, "offlineVersion = 'test-version'"));
      return;
    }
    const file = resolve(root, name);
    if (relative(root, file).startsWith('..') ||
        name.split('/').some((part) => part.startsWith('.'))) {
      response.writeHead(404).end();
      return;
    }
    const publicPath = /^(?:[^/]+\.(?:html|js|webmanifest)|assets\/)/u.test(name);
    const valid = publicPath && (await stat(file).catch(() => null))?.isFile();
    const target = valid ? file : resolve(root, '404.html');
    response.writeHead(valid ? 200 : 404, {
      'Content-Type': media[extname(target)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(target).pipe(response);
  } catch {
    response.writeHead(400).end();
  }
});

server.listen(Number(process.env.PORT ?? 4181), '127.0.0.1');
