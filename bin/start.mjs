#!/usr/bin/env node
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const defaultBoards = 'stripe,cloudflare,databricks,figma';
const boards = [...new Set((process.env.FIRSTROLE_BOARDS ?? defaultBoards).split(',').map(value => value.trim()).filter(value => /^[a-z0-9_-]{1,80}$/i.test(value)))].slice(0, 20);
const graduateTitle = /\b(?:new grad(?:uate)?|graduate|early career|entry.level|junior|intern(?:ship)?|trainee|apprentice|university grad(?:uate)?|campus hire|level i|engineer i|analyst i)\b/i;
const seniorTitle = /\b(?:senior|staff|principal|director|head of|manager|lead)\b/i;
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/logo.svg', ['logo.svg', 'image/svg+xml']],
]);
let cache;
let pending;

async function getBoard(board) {
  const base = 'https://boards-api.greenhouse.io/v1/boards/' + board;
  const response = await fetch(base + '/jobs', { signal: AbortSignal.timeout(6000), redirect: 'error' });
  if (!response.ok) throw new Error('Board unavailable');
  const { jobs } = await response.json();
  return jobs.filter(job => graduateTitle.test(job.title) && !seniorTitle.test(job.title))
    .flatMap(job => {
      let url;
      try { url = new URL(job.absolute_url); } catch { return []; }
      if (url.protocol !== 'https:' || url.username || url.password) return [];
      return [{ id: board + ':' + job.id, title: job.title, company: board, location: job.location?.name || 'See employer listing', url: url.href }];
    });
}

function getJobs() {
  if (cache && Date.now() < cache.expires) return Promise.resolve(cache.data);
  pending ??= Promise.allSettled(boards.map(getBoard)).then(results => {
    const data = {
      jobs: results.flatMap(result => result.status === 'fulfilled' ? result.value : []),
      checked: results.filter(result => result.status === 'fulfilled').length,
      total: results.length,
    };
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
