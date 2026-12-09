// Calendar subscription feed for the CRM: follow-ups and job dates as an iCalendar (.ics) feed.
// Calendar apps can't log in, so the link carries a private key (shown and reset on the CRM's Calendar screen).
import { getStore } from '@netlify/blobs';
import { buildCalendar } from '../lib/crm-core.mjs';

export default async (req) => {
  const url = new URL(req.url);
  const store = getStore({ name: 'crm', consistency: 'strong' });
  const key = await store.get('settings/calendar-key');
  const given = url.searchParams.get('key') || '';
  if (!key || given.length !== key.length || given !== key) return new Response('Not found', { status: 404 });
  const { blobs } = await store.list({ prefix: 'lead/' });
  const leads = (await Promise.all(blobs.map(b => store.get(b.key, { type: 'json' })))).filter(Boolean);
  return new Response(buildCalendar(leads, url.origin), {
    headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'no-store', 'content-disposition': 'inline; filename="dream-haven-crm.ics"' },
  });
};

export const config = { path: ['/api/crm-calendar', '/api/crm-calendar.ics'] };
