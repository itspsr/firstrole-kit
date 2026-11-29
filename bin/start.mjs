#!/usr/bin/env node
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

import { defaultBoards, readJobs } from '../public/jobs.js';

const boards = [...new Set((process.env.FIRSTROLE_BOARDS ?? defaultBoards).split(',').map(value => value.trim()).filter(value => /^[a-z0-9_-]{1,80}$/i.test(value)))].slice(0, 20);
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/jobs.js', ['jobs.js', 'text/javascript; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/logo.svg', ['logo.svg', 'image/svg+xml']],
]);
let cache;
let pending;

function getJobs() {
  if (cache && Date.now() < cache.expires) return Promise.resolve(cache.data);
  pending ??= readJobs(boards).then(data => {
    cache = { data, expires: Date.now() + (data.checked ? 300_000 : 30_000) };
    return data;
  }).finally(() => { pending = undefined; });
  return pending;
}

createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  const path = req.url?.split('?')[0];
  if (req.method !== 'GET') return res.writeHead(405, { Allow: 'GET' }).end();
  if (path === '/api/jobs') return res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(await getJobs()));
  const asset = assets.get(path);
  if (!asset) return res.writeHead(404).end('Page not found');
  try {
    const body = await readFile(new URL('../public/' + asset[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': asset[1] }).end(body);
  } catch {
    res.writeHead(500).end('Unable to load page');
  }
}).listen(Number(process.env.PORT ?? 4173), process.env.HOST ?? '127.0.0.1', function () {
  console.log('FirstRole Kit is running on port ' + this.address().port);
});
