// Netlify runs this automatically every time someone sends a website form.
// A "contact-request" submission becomes a new lead in the CRM, with a call-back reminder for today.
import { connectLambda, getStore } from '@netlify/blobs';
import { leadFromSubmission } from '../lib/crm-core.mjs';

export const handler = async (event) => {
  try {
    connectLambda(event);
    const { payload } = JSON.parse(event.body || '{}');
    if (!payload || payload.form_name !== 'contact-request') return { statusCode: 200, body: 'ignored' };
    const lead = leadFromSubmission(payload);
    await getStore({ name: 'crm', consistency: 'strong' }).setJSON(`lead/${lead.id}`, lead);
    return { statusCode: 200, body: 'ok' };
  } catch (err) {
    // Never block the visitor's form: Netlify still stores the submission and emails it as usual.
    console.error('CRM: could not save website lead', err);
    return { statusCode: 200, body: 'error logged' };
  }
};
