// CRM API for /crm/. Only people logged in with the site's admin login (Netlify Identity) can use it.
// Data lives in Netlify Blobs, store "crm", one record per lead under "lead/<id>".
import { getStore } from '@netlify/blobs';
import { applyChange } from '../lib/crm-core.mjs';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});

// Ask the site's own Identity service who owns this login token.
async function currentUser(req) {
  const auth = req.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/.test(auth)) return null;
  // Automation key (Claude's daily email check). Only a SHA-256 fingerprint of the key is kept here;
  // the key itself lives in the scheduled task. CRM_API_KEY_SHA256 in Netlify can replace it.
  const want = (process.env.CRM_API_KEY_SHA256 || '2ae32ccbfb235ff75cc8ae98634194f3b28708bc297f08921f04e973f9f66bbb').toLowerCase();
  const given = auth.replace(/^Bearer\s+/, '');
  if (given.length >= 32) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(given));
    const got = Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
    let diff = got.length ^ want.length;
    for (let i = 0; i < Math.min(got.length, want.length); i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i);
    if (diff === 0) return { email: 'automation' };
  }
  try {
    const r = await fetch(new URL('/.netlify/identity/user', req.url), { headers: { authorization: auth } });
    if (!r.ok) return null;
    const u = await r.json();
    // Optional: limit to specific emails with the CRM_ALLOWED_EMAILS environment variable (comma-separated).
    const allowed = (process.env.CRM_ALLOWED_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    if (allowed.length && !allowed.includes(String(u.email || '').toLowerCase())) return null;
    return u;
  } catch { return null; }
}

export default async (req) => {
  const user = await currentUser(req);
  if (!user) return json({ error: 'Please log in.' }, 401);

  const store = getStore({ name: 'crm', consistency: 'strong' });
  const params = new URL(req.url).searchParams;
  const id = params.get('id');

  // The private calendar link: a long random key the calendar app sends instead of a login.
  if (params.get('action') === 'calendar-key') {
    let key = await store.get('settings/calendar-key');
    if (!key || (req.method === 'POST' && params.get('reset') === '1')) {
      key = Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
      await store.set('settings/calendar-key', key);
    }
    return json({ key });
  }
  const key = id && /^[a-z0-9]{6,40}$/.test(id) ? `lead/${id}` : null;

  if (req.method === 'GET') {
    const { blobs } = await store.list({ prefix: 'lead/' });
    const leads = (await Promise.all(blobs.map(b => store.get(b.key, { type: 'json' })))).filter(Boolean);
    return json({ leads });
  }

  let body = {};
  if (req.method === 'POST' || req.method === 'PUT') {
    try { body = await req.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  }

  if (req.method === 'POST') {
    const lead = applyChange(null, body);
    // Imports may carry the original date the lead came in.
    if (/^\d{4}-\d{2}-\d{2}/.test(String(body.created || ''))) {
      const d = new Date(body.created);
      if (!isNaN(d)) { lead.created = d.toISOString(); lead.stageHistory = [{ stage: lead.stage, at: lead.created }]; }
    }
    await store.setJSON(`lead/${lead.id}`, lead);
    return json({ lead }, 201);
  }

  if (!key) return json({ error: 'Missing lead id.' }, 400);
  const existing = await store.get(key, { type: 'json' });
  if (!existing) return json({ error: 'Lead not found.' }, 404);

  if (req.method === 'PUT') {
    const lead = applyChange(existing, body);
    await store.setJSON(key, lead);
    return json({ lead });
  }
  if (req.method === 'DELETE') {
    await store.delete(key);
    return json({ ok: true });
  }
  return json({ error: 'Method not allowed.' }, 405);
};

export const config = { path: '/api/crm' };
