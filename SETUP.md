# The Songbird Club site: how it works and what to set up

## How it works, plainly

- **Netlify** hosts the site. Free plan. It also runs the two small bits of code below.
- **Signups** go to `/api/signup`. Every signup is checked, then saved in Netlify's built-in storage (called Blobs). Nothing to install, no database bill.
- **Duplicate emails are blocked.** Usernames are unique too, so a username can't be claimed twice at the auction.
- **Spam:** a hidden field that only bots fill in, plus a check that the form wasn't filled faster than a person could do it. Bots get a fake "success" and nothing is saved. Real people never see a puzzle.
- **Welcome email** goes out through **Resend** from hello@thesongbird.club the moment someone signs up.
- **Your list** lives at **thesongbird.club/admin** (username `admin`, password you pick). It shows counts and a table, and has a **Download CSV** button.

Every saved signup has: time, username, email, phone, type (Storyteller / Patron / Both), consent yes/no, UTM tags (`utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`), `ref`, referrer, landing page, country, and whether the welcome email sent.

Tip: tag every link you post. Instagram bio: `https://thesongbird.club/?utm_source=instagram&utm_medium=bio`. A flyer QR code: `?utm_source=flyer&utm_campaign=march27`.

## One-time setup (about 45 minutes, no code)

### 1. Put the site on Netlify
1. Push this folder to a GitHub repo.
2. netlify.com → Add new project → Import from GitHub → pick the repo. Leave build settings alone (they come from `netlify.toml`). Deploy.

### 2. Set two passwords/keys in Netlify
Project configuration → Environment variables → Add:
- `ADMIN_PASSWORD`: anything 12+ characters. This unlocks /admin.
- `RESEND_API_KEY`: from step 4.
Then Deploys → Trigger deploy, so the site picks them up.

### 3. Point thesongbird.club at Netlify (at Spaceship)
1. Netlify → Domain management → Add domain → `thesongbird.club`. Netlify shows the exact records; use those if they differ from below.
2. Spaceship → Domains → thesongbird.club → DNS records. Remove any parking records for `@` and `www`, then add:
   - `A` record, host `@`, value `75.2.60.5`
   - `CNAME` record, host `www`, value `<your-site-name>.netlify.app`
3. Back in Netlify, turn on HTTPS (it issues a free certificate once DNS catches up, usually under an hour).

### 4. Sending email from hello@thesongbird.club (Resend)
1. Sign up at resend.com (free up to 3,000 emails a month, 100 a day).
2. Domains → Add domain → `thesongbird.club`. Resend shows 3 or 4 DNS records (TXT and MX, on a `send` subdomain). Add each one at Spaceship exactly as shown. Click Verify.
3. API Keys → Create (sending access only) → paste it into Netlify as `RESEND_API_KEY` (step 2).

### 5. Receiving email at hello@thesongbird.club
Resend only sends. For replies to reach you, pick one:
- **Free:** ImprovMX forwards hello@thesongbird.club to your Gmail. Add the two MX records it gives you at Spaceship.
- **Paid, a real inbox:** Spaceship's Spacemail, or Google Workspace.
Either one works alongside Resend; they use different DNS records.

### 6. Test it live
Sign up with your own email on the live site. Check: you land on /welcome, the email arrives, and you show up at /admin with `email_status` = `sent`. Then delete your test row later in the CSV.

## Things to swap in

| What | Where |
| --- | --- |
| Real logo files | Drop `bird mark.png` into `public/assets/` as `bird-mark.png` and `app icon.png` as `app-icon.png`. Change `/assets/bird-mark.svg` to `/assets/bird-mark.png` in `public/index.html` and `public/welcome.html`, and point the `apple-touch-icon` and `icon` links at `app-icon.png`. The current cardinal is a placeholder. |
| Instagram handle | Set to `@thesongbird.club`. Search for `instagram.com/thesongbird.club` in `public/index.html`, `public/welcome.html` and `netlify/lib/email.mjs`. |
| Checkout links | `public/index.html`, the three `data-checkout` buttons. Replace `href="#"` and change the label from "Presale opens soon" to "Buy". |
| Open-call link | `public/index.html`, `data-link="open-call"`. |
| Show start time | The calendar file `public/songbird-club-2027-03-27.ics` is an all-day event because no start time was set. Give a time and it gets updated. |

## Adding pages later
Drop a new file in `public/`, e.g. `public/artists.html`, and it's live at `/artists`. Copy the head and footer from `welcome.html` so it matches.

## Local preview (for a developer)
`npm install`, `npm i -g netlify-cli`, put `ADMIN_PASSWORD=...` in `.env`, run `netlify dev`. With `MAIL_OUTBOX_DIR=/some/folder` in `.env` and no Resend key, welcome emails are written to that folder.
