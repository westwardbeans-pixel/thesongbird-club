import { env } from '../lib/env.mjs';
import { getStore } from '@netlify/blobs';
import { timingSafeEqual } from 'node:crypto';

// Password-protected signup list at /admin, CSV download at /admin/signups.csv.
// Username: admin. Password: the ADMIN_PASSWORD environment variable in Netlify.

const COLUMNS = ['created_at', 'username', 'email', 'phone', 'phone_e164', 'phone_country', 'type', 'consent', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'referrer', 'landing_page', 'country', 'email_status'];

function authorized(req) {
  const pass = env('ADMIN_PASSWORD');
  if (!pass || pass.length < 8) return false;
  const h = req.headers.get('authorization') || '';
  if (!h.startsWith('Basic ')) return false;
  const [user, ...rest] = Buffer.from(h.slice(6), 'base64').toString().split(':');
  const given = Buffer.from(rest.join(':'));
  const want = Buffer.from(pass);
  return user === 'admin' && given.length === want.length && timingSafeEqual(given, want);
}

function csvCell(v) {
  let s = v === true ? 'yes' : v === false ? 'no' : String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s) && !/^\+\d{8,15}$/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// US numbers as 973-555-0123 so spreadsheets keep them as text.
const pretty = (p) => (/^\+1\d{10}$/.test(p || '') ? `${p.slice(2, 5)}-${p.slice(5, 8)}-${p.slice(8)}` : p);

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function allSignups() {
  const store = getStore({ name: 'signups', consistency: 'strong' });
  const { blobs } = await store.list({ prefix: 'email/' });
  const rows = await Promise.all(blobs.map((b) => store.get(b.key, { type: 'json' })));
  // Early signups were stored as "Storyteller", which is now "Artist".
  return rows.filter(Boolean).map((r) => (r.type === 'Storyteller' ? { ...r, type: 'Artist' } : r)).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export default async (req) => {
  if (!env('ADMIN_PASSWORD')) {
    return new Response('Admin is off: the site cannot see ADMIN_PASSWORD. In Netlify go to Project configuration > Environment variables, add ADMIN_PASSWORD (scope must include Functions, and it needs a Production value), then Deploys > Trigger deploy.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  if (!authorized(req)) {
    return new Response('Password required', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Songbird admin", charset="UTF-8"' } });
  }

  const rows = await allSignups();
  const noStore = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

  if (new URL(req.url).pathname.endsWith('.csv')) {
    const csv = [COLUMNS.join(','), ...rows.map((r) => ({ ...r, phone: pretty(r.phone), phone_e164: r.phone })).map((r) => COLUMNS.map((c) => csvCell(r[c])).join(','))].join('\r\n');
    const day = new Date().toISOString().slice(0, 10);
    return new Response('\uFEFF' + csv, {
      headers: { ...noStore, 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="songbird-signups-${day}.csv"` },
    });
  }

  const counts = rows.reduce((m, r) => ((m[r.type] = (m[r.type] || 0) + 1), m), {});
  const optedIn = rows.filter((r) => r.consent).length;
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Signups · Songbird admin</title><link rel="stylesheet" href="/styles.css">
<style>.wrap{max-width:72rem}table{width:100%;border-collapse:collapse;font-size:.85rem}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #24211E;white-space:nowrap}th{color:#BFB3A3;font-weight:600}.scroll{overflow-x:auto}.stats{display:flex;gap:22px;flex-wrap:wrap;margin:8px 0 18px;color:#BFB3A3}.stats b{color:#F3E6D3;font-size:1.3rem;display:block}</style></head>
<body><div class="wrap" style="padding-top:28px;padding-bottom:40px">
<h1 class="wordmark" style="font-size:1.8rem">Signups</h1>
<div class="stats"><div><b>${rows.length}</b>total</div><div><b>${counts.Artist || 0}</b>Artist</div><div><b>${counts.Patron || 0}</b>Patron</div><div><b>${counts.Both || 0}</b>Both</div><div><b>${optedIn}</b>said yes to texts and email</div></div>
<p class="muted" style="font-size:.9rem">Welcome email: ${env('RESEND_API_KEY') ? 'on' : '<b style="color:#E5735F">off</b> (RESEND_API_KEY is not set in Netlify)'}</p>
<p><a class="btn" style="max-width:280px" href="/admin/signups.csv">Download CSV</a></p>
<div class="scroll"><table><thead><tr><th>When (UTC)</th><th>Username</th><th>Email</th><th>Phone</th><th>Country</th><th>Type</th><th>Consent</th><th>Source</th><th>Email sent</th></tr></thead><tbody>
${rows.map((r) => `<tr><td>${esc(r.created_at.replace('T', ' ').slice(0, 16))}</td><td>${esc(r.username)}</td><td>${esc(r.email)}</td><td>${esc(pretty(r.phone))}</td><td>${esc(r.phone_country || '')}</td><td>${esc(r.type)}</td><td>${r.consent ? 'yes' : 'no'}</td><td>${esc([r.utm_source, r.utm_medium, r.utm_campaign].filter(Boolean).join(' / ') || r.referrer || 'direct')}</td><td>${esc(r.email_status)}</td></tr>`).join('')}
</tbody></table></div></div></body></html>`;
  return new Response(html, { headers: { ...noStore, 'Content-Type': 'text/html; charset=utf-8' } });
};

export const config = { path: ['/admin', '/admin/signups.csv'] };
