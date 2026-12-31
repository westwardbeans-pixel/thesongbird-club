You're joining a project already in motion. Read this whole brief before you suggest anything. When you answer, say what you understood and ask about anything that's unclear. Don't invent details that aren't here.

# What you're looking at

**thesongbird.club/join** is the signup page for **The Songbird Club**, a live-music and art membership. It's produced by BEANS, out of Newark, NJ. Everything public says "Produced by BEANS," and the only names used in public are JAMES RASHAD and The Songbird Club. It has one job: turn a visitor into a member with a profile we can reach by email and text.

The club in one paragraph: **JAMES RASHAD** records live albums in front of a small room (about 40 seats). The first show is Saturday, March 27, 2027 (save the date). The venue is confirmed: Cova Cafe, 140 Halsey St, Newark. JAMES RASHAD records the live album ***i love you and i love myself*** that night. Each night opens as an art show, then the performance is recorded after the cafe closes. Visual artists send in artist submissions (never call it a competition); the selected piece is auctioned, opening in the room with bidding and payment online, and it also goes on a $60 show tee. Entry is free and guests are always welcome; members get members-only prices. The money comes from the presale (CDs, merch), the show tees, the auction and sponsors. There is no door money.

**Who it's for:** Black professionals, collectors and tastemakers. The feel is upscale and quiet luxury: cream and black, a red cardinal, a serif typeface. It's an invitation, not a flyer.

# Why the page exists

- **A Songbird profile is the ticket.** Members RSVP free. We take 100+ RSVPs for about 40 seats, because people don't always show. Arrive early to get in.
- **The member list is the asset.** Every signup gives us an email and a phone number. That list is how we sell the presale, the drops and the album.
- **A signup is a request, not instant membership.** The team reviews each one and replies within 48 hours. Entry is free with Songbird membership.
- **It's a front door to the app.** The club lives in the Songbird Club app, built on Reetune's Artist One. Artist One's own sign-up is unreliable, so this page collects signups and the team sets up app accounts by hand. The app link is never posted publicly. Members get it by text and email.
- **It tracks marketing.** Every link we post carries UTM tags, so we can see which platform and which content series brings people in.

# How it works

**Stack:** a static site on Netlify (HTML, CSS and a little vanilla JS) plus two Netlify Functions. Signups are stored in Netlify Blobs, and email is sent through Resend. There is no framework and no external database. Domain: thesongbird.club (registered at Spaceship).

**Pages and routes**
- `/` and `/join`: the signup page (same file). It shows the wordmark, "Live Album Recording and Art Auction", "Join free. Members get members-only prices and exclusive access to art, merch & more.", the form, then the first-show date and address.
- `/welcome`: the thank-you page after signup. It says the request is in and the team will get back to them by text and email within 48 hours. It also shows the show date, a downloadable calendar file (.ics) for March 27, 2027, and a tip to check the spam or Promotions folder.
- `/api/signup`: the function that receives the form.
- `/admin` and `/admin/signups.csv`: a password-protected signup list and its CSV export (HTTP Basic auth, username `admin`, password from an environment variable).

**The form fields**
- **Username:** 2 to 30 letters, numbers, dots, dashes or underscores. It must be unique.
- **Email:** it must be unique. A second signup with the same email gets "We already have your request."
- **Phone:** with a country-code dropdown (US +1 by default). It's checked and stored in international format with libphonenumber. A number typed with a leading + overrides the dropdown.
- **Member type:** Artist, Patron or Both.
- **Consent checkbox:** "Text and email me about shows, drops and the auction."
- **Hidden fields:** a honeypot field (`website`), a time-to-fill timer (`t`), and `source`, which holds the UTM tags, `ref`, the referrer and the landing page.

**What happens on submit**
1. **Spam check.** If the honeypot is filled, or the form was finished in under 2.5 seconds, the bot sees a normal success and nothing is saved.
2. **Validation** of each field, with a plain-English error shown next to the field.
3. **Duplicate protection.** The email is claimed first, then the username, and each claim succeeds only if the key is new, so two people can't grab the same one at the same moment. If the username is taken, the email claim is released so the person can try another username.
4. **The saved record** holds: the time, username, email, phone, phone country, member type, consent, the UTM tags (source, medium, campaign, term, content), ref, referrer, landing page, the visitor's country (from Netlify's location data), and whether the welcome email sent.
5. **Confirmation email** through Resend, from hello@thesongbird.club with replies to that address. Subject: "We got your request. The Songbird Club." It says the team will review the request and reply by text and email within 48 hours, and includes a tip to move it to the inbox and add us to contacts.
6. **Redirect to `/welcome`.** It works without JavaScript too.

**Email routing:** hello@thesongbird.club forwards to the team's inbox through ImprovMX.

**Environment variables (names only, values live in Netlify):** `RESEND_API_KEY`, `ADMIN_PASSWORD`, and optionally `MAIL_FROM`.

**Tracked links:** `thesongbird.club/join?utm_source=youtube&utm_medium=video` (the same pattern for tiktok and instagram), plus `&utm_campaign=shirt` or `&utm_campaign=opencall` for each content series. Each signup's source shows up in `/admin`.

# Ground rules if you work on it

- Keep it fast, plain and accessible. No frameworks, no trackers beyond the UTM tags, no pop-ups.
- Never put secrets in code, docs or chat. Keys go in Netlify environment variables only.
- Name styling: the artist is always **JAMES RASHAD**, all caps and bold. Project titles (the album and haiku collection ***i love you and i love myself***, always lowercase) are bold italic. The producer is always **BEANS**, all caps. Where text can't be bold (meta tags, plain-text email, calendar files), use the caps alone.
- Writing voice: direct, warm and short. Active verbs. Never use "tapestry", "unleash", "delve", "testament" or "vibrant". Don't write in the "it's not just X, it's Y" pattern.
- The plan: the bare domain thesongbird.club will later point to the Songbird Club app, while /join, /welcome and /admin stay on this site. That move is on hold until the team gives the go-ahead.

Start by playing back the page's purpose in two sentences and the signup flow in five steps. Then ask me your questions.
