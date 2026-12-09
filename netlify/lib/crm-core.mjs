// Dream Haven CRM: the lead/job record and the rules for changing it.
// Shared by the CRM API (crm.mjs) and the website-form hook (submission-created.mjs).

export const STAGES = ['new', 'contacted', 'walkthrough', 'proposal', 'won', 'lost'];
export const JOB_STATUSES = ['Pre-construction', 'Permitting', 'In progress', 'Punch list', 'Complete'];

const TEXT_FIELDS = ['name', 'phone', 'email', 'address', 'city', 'projectType', 'source', 'sourceDetail',
  'referredBy', 'details', 'nextAction', 'lostReason'];
const MAX = 4000;

const clean = v => String(v ?? '').trim().slice(0, MAX);
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const money = v => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(String(v).replace(/[$,\s]/g, ''));
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
};

export function newId(now = Date.now()) {
  return now.toString(36) + Math.random().toString(36).slice(2, 8);
}

// Apply a partial change from the CRM page to a lead (or create one when `existing` is null).
export function applyChange(existing, input, now = new Date().toISOString()) {
  const lead = existing ? structuredClone(existing) : {
    id: newId(), created: now, stage: 'new', stageHistory: [{ stage: 'new', at: now }], notes: [], photos: [],
  };
  const inp = input && typeof input === 'object' ? input : {};
  for (const f of TEXT_FIELDS) if (f in inp) lead[f] = clean(inp[f]);
  if ('estValue' in inp) lead.estValue = money(inp.estValue);
  if ('nextDate' in inp) lead.nextDate = isDate(inp.nextDate) ? inp.nextDate : '';
  if ('nextTime' in inp) lead.nextTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(inp.nextTime || '')) ? inp.nextTime : '';
  if (lead.nextDate === '') lead.nextTime = '';
  if ('stage' in inp && STAGES.includes(inp.stage) && inp.stage !== lead.stage) {
    lead.stage = inp.stage;
    lead.stageHistory = (lead.stageHistory || []).concat({ stage: inp.stage, at: now });
    if (inp.stage === 'won' && !lead.job) lead.job = { status: JOB_STATUSES[0], contractValue: lead.estValue ?? null, startDate: '', endDate: '', notes: '' };
  }
  if (inp.job && typeof inp.job === 'object') {
    const j = lead.job || { status: JOB_STATUSES[0], contractValue: null, startDate: '', endDate: '', notes: '' };
    if ('status' in inp.job && JOB_STATUSES.includes(inp.job.status)) j.status = inp.job.status;
    if ('contractValue' in inp.job) j.contractValue = money(inp.job.contractValue);
    if ('startDate' in inp.job) j.startDate = isDate(inp.job.startDate) ? inp.job.startDate : '';
    if ('endDate' in inp.job) j.endDate = isDate(inp.job.endDate) ? inp.job.endDate : '';
    if ('notes' in inp.job) j.notes = clean(inp.job.notes);
    lead.job = j;
  }
  if (inp.addNote && clean(inp.addNote)) lead.notes = (lead.notes || []).concat({ at: now, text: clean(inp.addNote) });
  if (!lead.name) lead.name = lead.phone || lead.email || 'New lead';
  lead.updated = now;
  return lead;
}

// A Netlify Forms submission from the website contact form -> a new CRM lead.
export function leadFromSubmission(payload, now = new Date().toISOString()) {
  const d = (payload && payload.data) || {};
  const photo = d.photos && (typeof d.photos === 'string' ? d.photos : d.photos.url);
  const lead = applyChange(null, {
    name: d.name, phone: d.phone, email: d.email, address: d.address,
    projectType: d.project_type, details: d.details,
    source: 'Website', sourceDetail: d.source_page || '',
    nextAction: 'Call back (website request)', nextDate: (payload.created_at || now).slice(0, 10),
  }, payload.created_at || now);
  if (payload.id) lead.submissionId = String(payload.id);
  if (photo) lead.photos = [String(photo)];
  return lead;
}

// ---------- calendar feed (iCalendar), so follow-ups and job dates show in a phone or Google calendar ----------
const TZ = 'America/Los_Angeles';

// Los Angeles wall-clock time -> UTC "YYYYMMDDTHHMMSSZ".
function laToUtc(date, time) {
  const [y, m, d] = date.split('-').map(Number), [hh, mm] = time.split(':').map(Number);
  let guess = Date.UTC(y, m - 1, d, hh, mm);
  for (let i = 0; i < 2; i++) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(new Date(guess)).map(p => [p.type, p.value]));
    const shown = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
    guess += Date.UTC(y, m - 1, d, hh, mm) - shown;
  }
  return new Date(guess).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}
const icsText = v => String(v ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const dayAfter = iso => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
function fold(line) {
  const out = []; let cur = '';
  for (const ch of line) { if (Buffer.byteLength(cur + ch) > 74) { out.push(cur); cur = ' ' + ch; } else cur += ch; }
  out.push(cur); return out.join('\r\n');
}

export function buildCalendar(leads, siteUrl, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = [];
  const open = ['new', 'contacted', 'walkthrough', 'proposal'];
  const ev = (uid, title, date, time, lead, extra) => {
    const lines = ['BEGIN:VEVENT', `UID:${uid}@dreamhavenconstruction.com`, `DTSTAMP:${stamp}`];
    if (time) { lines.push(`DTSTART:${laToUtc(date, time)}`, `DURATION:PT1H`); }
    else { lines.push(`DTSTART;VALUE=DATE:${date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${dayAfter(date)}`, 'TRANSP:TRANSPARENT'); }
    lines.push(`SUMMARY:${icsText(title)}`);
    if (lead.address) lines.push(`LOCATION:${icsText(lead.address)}`);
    const desc = [extra, lead.phone && 'Phone: ' + lead.phone, lead.email && 'Email: ' + lead.email, lead.projectType, `Open in CRM: ${siteUrl}/crm/#lead=${lead.id}`].filter(Boolean).join('\n');
    lines.push(`DESCRIPTION:${icsText(desc)}`, `URL:${siteUrl}/crm/#lead=${lead.id}`);
    if (time) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(title)}`, 'TRIGGER:-PT30M', 'END:VALARM');
    lines.push('END:VEVENT');
    events.push(lines.map(fold).join('\r\n'));
  };
  for (const l of leads) {
    if (open.includes(l.stage) && l.nextDate) ev(`${l.id}-next`, `${l.nextAction || 'Follow up'} – ${l.name}`, l.nextDate, l.nextTime, l, l.nextAction);
    if (l.stage === 'won' && l.job) {
      if (l.job.startDate) ev(`${l.id}-start`, `Job start – ${l.name}`, l.job.startDate, '', l, l.job.status);
      if (l.job.endDate) ev(`${l.id}-end`, `Target finish – ${l.name}`, l.job.endDate, '', l, l.job.status);
    }
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dream Haven Construction//CRM//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Dream Haven CRM', `X-WR-TIMEZONE:${TZ}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H',
    ...events, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
