import { getStore } from '@netlify/blobs';
import { sendWelcome, siteFrom } from '../lib/email.mjs';

// Every signup is saved in Netlify Blobs (storage built into Netlify).
// Key "email/<address>" holds the full record; "username/<name>" reserves the username.

const TYPES = ['Artist', 'Patron', 'Both'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USER = /^[A-Za-z0-9._-]{2,30}$/;
const MIN_FILL_MS = 2500; // real people take longer than this to fill the form

function normalizePhone(raw) {
  let d = String(raw || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) {
    if (/^\+1\d{10}$/.test(d)) d = d.slice(2); // fall through to the US check
    else return /^\+\d{8,15}$/.test(d) ? d : null;
  }
  d = d.replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('1')) d = d.slice(1);
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? `+1${d}` : null;
}

function clean(v, max = 200) {
  return String(v ?? '').trim().slice(0, max);
}

export default async (req, context) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const wantsJson = (req.headers.get('accept') || '').includes('application/json');
  const reply = (status, body) => {
    if (wantsJson) return Response.json(body, { status });
    // No-JavaScript fallback: send people to the right page.
    if (body.ok || body.code === 'already_in') return Response.redirect(new URL('/welcome', req.url), 303);
    return new Response(`${body.error} Go back and try again.`, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  };

  let data;
  try {
    const type = req.headers.get('content-type') || '';
    data = type.includes('application/json') ? await req.json() : Object.fromEntries(await req.formData());
  } catch {
    return reply(400, { ok: false, error: 'We couldn\u2019t read that form.' });
  }

  // Spam checks. Bots get a normal-looking success and nothing is saved.
  const elapsed = Number(data.t);
  if (clean(data.website) || (data.t && Number.isFinite(elapsed) && elapsed < MIN_FILL_MS)) {
    console.log('spam blocked', { honeypot: !!clean(data.website), elapsed });
    return reply(200, { ok: true, username: clean(data.username, 30) });
  }

  const username = clean(data.username, 60);
  const email = clean(data.email, 254).toLowerCase();
  const phone = normalizePhone(data.phone);
  const memberType = TYPES.find((t) => t.toLowerCase() === clean(data.type).toLowerCase());
  const consent = ['yes', 'on', 'true', '1'].includes(clean(data.consent).toLowerCase());

  if (!USER.test(username)) return reply(400, { ok: false, field: 'username', error: 'Use 2 to 30 letters, numbers, dots, dashes or underscores. No spaces.' });
  if (!EMAIL.test(email)) return reply(400, { ok: false, field: 'email', error: 'That email address doesn\u2019t look right.' });
  if (!phone) return reply(400, { ok: false, field: 'phone', error: 'Use a 10-digit US number, or start with + and your country code.' });
  if (!memberType) return reply(400, { ok: false, field: 'type', error: 'Choose Artist, Patron or Both.' });

  let source = {};
  try { source = JSON.parse(data.source || '{}') || {}; } catch {}
  const pick = (k) => clean(source[k], 300);

  const record = {
    created_at: new Date().toISOString(),
    username,
    email,
    phone,
    type: memberType,
    consent,
    utm_source: pick('utm_source'),
    utm_medium: pick('utm_medium'),
    utm_campaign: pick('utm_campaign'),
    utm_term: pick('utm_term'),
    utm_content: pick('utm_content'),
    ref: pick('ref'),
    referrer: pick('referrer') || clean(req.headers.get('referer'), 300),
    landing_page: pick('landing_page'),
    country: context?.geo?.country?.code || '',
    email_status: 'pending',
  };

  const store = getStore({ name: 'signups', consistency: 'strong' });
  const userKey = `username/${username.toLowerCase()}`;

  // Claim the email first. onlyIfNew makes this atomic: two signups with the same
  // email at the same moment can't both get through.
  const claimed = await store.setJSON(`email/${email}`, record, { onlyIfNew: true });
  if (!claimed.modified) {
    return reply(409, { ok: false, code: 'already_in', error: 'You\u2019re already in.' });
  }

  const userClaim = await store.set(userKey, email, { onlyIfNew: true });
  if (!userClaim.modified) {
    await store.delete(`email/${email}`); // release the email so they can retry with another username
    return reply(409, { ok: false, field: 'username', error: 'That username is taken. Try another.' });
  }

  record.email_status = await sendWelcome(email, username, siteFrom(req.url));
  await store.setJSON(`email/${email}`, record);

  return reply(200, { ok: true, username });
};

export const config = { path: '/api/signup' };
