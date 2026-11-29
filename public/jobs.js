export const defaultBoards = 'stripe,cloudflare,databricks,figma';
const graduateTitle = /\b(?:new grad(?:uate)?|graduate|early career|entry.level|junior|intern(?:ship)?|trainee|apprentice|university grad(?:uate)?|campus hire|level i|engineer i|analyst i)\b/i;
const seniorTitle = /\b(?:senior|staff|principal|director|head of|manager|lead)\b/i;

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

export async function readJobs(boards) {
  const results = await Promise.allSettled(boards.map(getBoard));
  return {
    jobs: results.flatMap(result => result.status === 'fulfilled' ? result.value : []),
    checked: results.filter(result => result.status === 'fulfilled').length,
    total: results.length,
  };
}
