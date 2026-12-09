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
