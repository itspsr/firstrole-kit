import { defaultBoards, readJobs } from './jobs.js';

const byId = id => document.getElementById(id);
const search = byId('search');
const builder = byId('builder');
const dialog = byId('apply-dialog');
byId('close-apply').onclick = () => dialog.close();
const statuses = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Closed'];
const storageKey = 'firstrole-kit:applications:v1';
let jobs = [];
let resumeFile;
let applications = [];

function httpsUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch { /* Invalid URL */ }
  return '';
}

try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(stored)) {
    applications = stored.filter(job => job && typeof job.title === 'string' && typeof job.company === 'string' &&
      typeof job.id === 'string' && httpsUrl(job.url) && statuses.includes(job.status));
  }
} catch {
  byId('tracker-status').textContent = 'Browser storage is unavailable or could not be read.';
}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function button(text, action, quiet = true) {
  const node = element('button', text);
  node.type = 'button';
  if (quiet) node.className = 'quiet';
  node.addEventListener('click', action);
  return node;
}

function link(text, url) {
  const node = element('a', text);
  node.href = url;
  node.target = '_blank';
  node.rel = 'noopener noreferrer';
  return node;
}

function updateApplications(next, message) {
  applications = next;
  try {
    localStorage.setItem(storageKey, JSON.stringify(applications));
  } catch {
    message += ' Browser storage is unavailable. Changes will last until this page closes.';
  }
  byId('tracker-status').textContent = message;
  renderApplications();
}

function saveJob(job) {
  if (applications.some(saved => saved.url === job.url)) {
    byId('tracker-status').textContent = 'This job is already saved.';
    return false;
  }
  updateApplications([...applications, { ...job, status: 'Saved' }], 'Saved ' + job.title + '.');
  return true;
}

function applyLink(job) {
  const apply = link('Apply', job.url);
  apply.className = 'button';
  apply.addEventListener('click', () => saveJob(job));
  return apply;
}

function openApplication(job) {
  byId('apply-role').textContent = job.title + ' · ' + job.company;
  const file = byId('apply-file');
  file.textContent = resumeFile
    ? 'Resume selected: ' + resumeFile.name + '. Attach that file on the employer’s site.'
    : 'Before applying, have your resume file ready. You can also create a PDF in the Resume section.';
  byId('continue').href = job.url;
  byId('continue').onclick = () => {
    saveJob(job);
    dialog.close();
  };
  dialog.showModal();
}

function renderApplications() {
  const list = byId('applications');
  const summary = byId('tracker-summary');
  const totals = [['Total', applications.length], ...statuses.map(status => [status, applications.filter(job => job.status === status).length])];
  summary.replaceChildren(...totals.map(([label, count]) => {
    const stat = element('div', '');
    stat.append(element('dt', label), element('dd', count));
    return stat;
  }));
  byId('export').disabled = !applications.length;
  list.replaceChildren(...applications.map(job => {
    const card = element('li', '');
    const select = element('select', '');
    select.setAttribute('aria-label', 'Status for ' + job.title + ' at ' + job.company);
    select.append(...statuses.map(status => element('option', status)));
    select.value = job.status;
    select.onchange = () => {
      const activeId = job.id;
      updateApplications(applications.map(item => item.id === activeId ? { ...item, status: select.value } : item), 'Application status updated.');
      Array.from(list.querySelectorAll('select'))[applications.findIndex(item => item.id === activeId)]?.focus();
    };
    card.append(element('h3', job.title), element('p', job.company), select,
      applyLink(job), button('Application checklist', () => openApplication(job)),
      button('Remove', () => updateApplications(applications.filter(item => item.id !== job.id), 'Job removed.')));
    return card;
  }));
  if (!applications.length) list.append(element('li', 'No saved jobs yet.'));
}

function renderJobs() {
  const filters = new FormData(search);
  const role = filters.get('role').trim();
  const place = filters.get('place').trim();
  const kind = filters.get('kind');
  const query = [role || 'graduate', kind === 'intern' ? 'internship' : 'entry level'].join(' ');
  const linkedin = new URL('https://www.linkedin.com/jobs/search/');
  linkedin.search = new URLSearchParams({ keywords: query, location: place });
  const indeed = new URL('https://www.indeed.com/jobs');
  indeed.search = new URLSearchParams({ q: query, l: place });
  byId('search-links').replaceChildren(link('Search LinkedIn', linkedin), link('Search Indeed', indeed));
  const matches = jobs.filter(job => {
    const searchable = (job.title + ' ' + job.company).toLowerCase();
    const internship = /\bintern(?:ship)?\b/i.test(job.title);
    return role.toLowerCase().split(/\s+/).every(word => searchable.includes(word)) &&
      job.location.toLowerCase().includes(place.toLowerCase()) &&
      (!kind || (kind === 'intern' ? internship : !internship));
  });
  byId('results').replaceChildren(...matches.map(job => {
    const card = element('li', '');
    const note = element('p', '');
    note.setAttribute('role', 'status');
    card.append(element('h3', job.title), element('p', job.company + ' · ' + job.location),
      applyLink(job), button('Application checklist', () => openApplication(job)), button('Save', () => {
        note.textContent = saveJob(job) ? 'Saved to tracker.' : 'Already saved.';
      }), note);
    return card;
  }));
  return matches.length;
}

let feed;
function showJobStatus() {
  const matches = renderJobs();
  const status = byId('job-status');
  if (!feed) return;
  status.textContent = feed.checked
    ? matches + ' matching roles · ' + feed.checked + ' of ' + feed.total + ' employer boards loaded.'
    : 'Employer listings are unavailable. Use the job-board search links or try again later.';
}

async function refreshJobs() {
  const refresh = byId('refresh');
  refresh.disabled = true;
  byId('job-status').textContent = 'Checking employer listings…';
  try {
    if (document.documentElement.dataset.hosted === 'true') {
      feed = await readJobs(defaultBoards.split(','));
    } else {
      const response = await fetch('/api/jobs');
      if (!response.ok) throw new Error('Feed unavailable');
      feed = await response.json();
    }
    jobs = feed.jobs;
  } catch {
    feed = { checked: 0 };
    jobs = [];
  } finally {
    refresh.disabled = false;
    showJobStatus();
  }
}

search.onsubmit = event => { event.preventDefault(); showJobStatus(); };
byId('refresh').onclick = refreshJobs;

for (const preset of document.querySelectorAll('[data-preset]')) {
  preset.onclick = () => {
    const { place, kind } = search.elements;
    if (preset.dataset.preset === 'all') search.reset();
    if (preset.dataset.preset === 'remote') place.value = 'Remote';
    if (preset.dataset.preset === 'india') place.value = 'India';
    if (preset.dataset.preset === 'intern') kind.value = 'intern';
    showJobStatus();
  };
}

byId('export').onclick = () => {
  const rows = [['Job title', 'Company', 'Application URL', 'Status'],
    ...applications.map(job => [job.title, job.company, job.url, job.status])];
  const csv = rows.map(row => row.map(value => {
    const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const download = document.createElement('a');
  download.href = url;
  download.download = 'firstrole-applications.csv';
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
byId('add-job').onsubmit = event => {
  event.preventDefault();
  const values = new FormData(event.currentTarget);
  const title = values.get('title').trim();
  const company = values.get('company').trim();
  const url = httpsUrl(values.get('url'));
  if (!url || !title || !company) {
    byId('tracker-status').textContent = 'Enter a title, a company and a valid HTTPS application URL.';
    return;
  }
  if (saveJob({ id: crypto.randomUUID(), title, company, url })) event.currentTarget.reset();
};

function clearResumeFile() {
  resumeFile = undefined;
  byId('upload').value = '';
  byId('remove-file').hidden = true;
  byId('file-status').textContent = 'Selected files stay in this tab.';
}

byId('remove-file').onclick = clearResumeFile;
byId('upload').onchange = event => {
  const file = event.currentTarget.files[0];
  if (!file) return clearResumeFile();
  if (!/\.(pdf|docx?)$/i.test(file.name) || file.size > 10 * 1024 * 1024 || file.size === 0) {
    clearResumeFile();
    byId('file-status').textContent = 'Choose a nonempty PDF, DOCX or DOC file up to 10 MB.';
    return;
  }
  resumeFile = file;
  byId('remove-file').hidden = false;
  byId('file-status').textContent = file.name + ' is ready to attach on an employer’s site.';
};

builder.onsubmit = event => {
  event.preventDefault();
  const data = new FormData(builder);
  const value = key => data.get(key).trim();
  const preview = byId('resume-page');
  if (!value('name') || !value('education')) return;
  preview.replaceChildren(element('h2', value('name')), element('p', [value('email'), value('contact')].filter(Boolean).join(' · ')));
  for (const [key, label] of [['education', 'Education'], ['skills', 'Skills'], ['experience', 'Projects and experience']]) {
    if (value(key)) preview.append(element('h3', label), element('p', value(key)));
  }
  byId('preview').hidden = false;
  byId('preview').scrollIntoView({ block: 'nearest' });
};
builder.onreset = () => {
  byId('preview').hidden = true;
  byId('resume-page').replaceChildren();
};
byId('print').onclick = () => window.print();

renderApplications();
renderJobs();
refreshJobs();
