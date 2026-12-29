import { env } from './env.mjs';
// Welcome email. Sent through Resend (resend.com) from hello@thesongbird.club.
// Needs the RESEND_API_KEY environment variable in Netlify. Without it, signups
// still save; the email is skipped and the record says so.

const DEFAULT_SITE = 'https://thesongbird.club';

// Links and the logo point at the address the person signed up on, so they work on
// songbirdclub.netlify.app today and switch to thesongbird.club once the domain is connected.
export function siteFrom(requestUrl) {
  try {
    const u = new URL(requestUrl);
    const ok = u.protocol === 'https:' && /^(www\.)?thesongbird\.club$|^([a-z0-9-]+--)?songbirdclub\.netlify\.app$/.test(u.hostname);
    return ok ? u.origin : DEFAULT_SITE;
  } catch {
    return DEFAULT_SITE;
  }
}
const IG = 'https://www.instagram.com/thesongbird.club/';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function welcomeEmail(username, SITE = DEFAULT_SITE) {
  const subject = 'We got your request. The Songbird Club.';
  const text = [
    `Hi ${username},`,
    '',
    'Thanks for your interest in The Songbird Club. Your request is in. Our team will review it and get back to you by text and email within 48 hours.',
    '',
    'Save the date',
    'Saturday, March 27, 2027',
    'James Rashad records the live album I Love You and I Love Myself.',
    'An intimate room. Location revealed to members first.',
    'Free entry. Guests always welcome.',
    '',
    'It opens as an art show. Then a live album, recorded in a room of about 40 people. The auction for the night\u2019s art opens in the room and runs online.',
    '',
    `Add it to your calendar: ${SITE}/songbird-club-2027-03-27.ics`,
    `Follow along on Instagram: ${IG}`,
    '',
    'Found this in spam or Promotions? Move it to your inbox and add hello@thesongbird.club to your contacts, so show news reaches you.',
    '',
    'Questions? Reply to this email.',
    '',
    'The Songbird Club',
    'Produced by Beans.',
  ].join('\n');

  const html = `<!DOCTYPE html><html><body style="margin:0;background:#0E0D0C;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0E0D0C;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;color:#F3E6D3;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.55;">
<tr><td align="center" style="padding-bottom:10px;"><img src="${SITE}/assets/bird-mark.png" width="72" alt="" style="display:block;border:0;width:72px;height:auto;"></td></tr>
<tr><td align="center" style="padding-bottom:6px;font-size:28px;">thesongbird.club</td></tr>
<tr><td align="center" style="padding-bottom:28px;font-style:italic;color:#BFB3A3;font-size:16px;">Live Album Recording and Art Auction</td></tr>
<tr><td style="padding-bottom:14px;">Hi ${esc(username)},</td></tr>
<tr><td style="padding-bottom:22px;">Thanks for your interest in The Songbird Club. Your request is in. Our team will review it and get back to you by text and email within 48 hours.</td></tr>
<tr><td style="border-top:1px solid #4A433C;border-bottom:1px solid #4A433C;padding:18px 0;">
<div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#C8392C;font-family:Arial,sans-serif;">Save the date</div>
<div style="font-size:22px;padding-top:4px;">Saturday, March 27, 2027</div>
<div style="padding-top:6px;">James Rashad records the live album <i>I Love You and I Love Myself</i>.</div>
<div style="color:#BFB3A3;">An intimate room. Location revealed to members first.</div>
<div style="color:#BFB3A3;padding-top:6px;">Free entry. Guests always welcome.</div>
</td></tr>
<tr><td style="padding:22px 0;">It opens as an art show. Then a live album, recorded in a room of about 40 people. The auction for the night&rsquo;s art opens in the room and runs online.</td></tr>
<tr><td style="padding-bottom:12px;"><a href="${SITE}/songbird-club-2027-03-27.ics" style="display:block;background:#A70F0E;border:1px solid #B22A1F;border-radius:12px;color:#F3E6D3;text-align:center;text-decoration:none;padding:14px;font-family:Arial,sans-serif;font-weight:bold;">Add to calendar</a></td></tr>
<tr><td style="padding-bottom:26px;" align="center"><a href="${IG}" style="color:#F3E6D3;">Follow @thesongbird.club on Instagram</a></td></tr>
<tr><td style="color:#BFB3A3;font-size:15px;padding-bottom:18px;">Found this in spam or Promotions? Move it to your inbox and add hello@thesongbird.club to your contacts, so show news reaches you.</td></tr>
<tr><td style="color:#BFB3A3;font-size:15px;">Questions? Reply to this email.<br><br>The Songbird Club<br>Produced by Beans.</td></tr>
</table></td></tr></table></body></html>`;

  return { subject, text, html };
}

export async function sendWelcome(to, username, site = DEFAULT_SITE) {
  const { subject, text, html } = welcomeEmail(username, site);
  const key = env('RESEND_API_KEY');
  const from = env('MAIL_FROM') || 'The Songbird Club <hello@thesongbird.club>';

  if (!key) {
    // Local testing: write the email to a folder instead of sending it.
    if (process.env.MAIL_OUTBOX_DIR) {
      const fs = await import('node:fs/promises');
      const name = `${Date.now()}-${to.replace(/[^a-z0-9]/gi, '_')}`;
      await fs.mkdir(process.env.MAIL_OUTBOX_DIR, { recursive: true });
      await fs.writeFile(`${process.env.MAIL_OUTBOX_DIR}/${name}.html`, html);
      await fs.writeFile(`${process.env.MAIL_OUTBOX_DIR}/${name}.json`, JSON.stringify({ from, to, subject, text }, null, 2));
      return 'outbox';
    }
    return 'not_configured';
  }

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], reply_to: 'hello@thesongbird.club', subject, text, html }),
    });
    if (!r.ok) {
      console.error('Resend error', r.status, await r.text());
      return `failed_${r.status}`;
    }
    return 'sent';
  } catch (e) {
    console.error('Resend unreachable', e);
    return 'failed';
  }
}
