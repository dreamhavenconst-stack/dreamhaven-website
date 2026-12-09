# Dream Haven Construction website

Live site: https://www.dreamhavenconstruction.com
Admin (edit the site): https://www.dreamhavenconstruction.com/admin

Four pages: Home, ADUs (/adu/), Kitchens (/kitchens/), Bathrooms (/bathrooms/), plus
your Scope Builder (/tools/scope-builder/) and ADU Selections (/tools/adu-selections/).

---

## Everyday updates (no code, works from your phone)

1. Go to **dreamhavenconstruction.com/admin** and log in.
2. Open **Website**, then pick what you want to change:
   - **Contact, reviews & shared info:** phone, email, reviews, Google rating,
     the 4 project steps, the cities you serve, lead tracking IDs.
   - **Home page**, **ADU page**, **Kitchens page**, **Bathrooms page**.
3. Make the change and press **Publish** (top right). The live site updates in about
   a minute.

### Add a project photo
Open the page (for example **Kitchens page → Our kitchens → Gallery**), click
**Add**, upload the photo, and fill in:
- **Photo description:** what's in the photo, e.g. "Oak kitchen with marble island".
  Google reads this.
- **Caption:** a short name shown under the photo, e.g. "Oak & marble".
- **Type label:** Kitchen, Bath or ADU.

Drag items up or down to change the order. Photos arrange themselves in rows of
three (or two), so you never get a photo alone in a row.

Upload photos straight from your phone: large photos are shrunk automatically when
the site rebuilds, so the site stays fast. Use JPEG or PNG. iPhone photos convert to
JPEG automatically when you upload them from Safari.

### Add a Google review
**Contact, reviews & shared info → Reviews → Add.** Paste the review text, the
reviewer's first name and last initial, and the project type. Also update
**Google rating → Number of reviews**. The first 3 reviews show on each page.

### Change the main photo at the top of a page
Open that page → **Top of page → Photo**.

### Show ADU prices again (optional)
**ADU page → Sizes →** open a size and fill in **Price from** and **Price to**.
Leave them blank to keep prices hidden.

### Italic gold words in headlines
Wrap a word in `<em>` and `</em>`, e.g. `What we <em>build</em>`.

---

## CRM: leads, follow-ups and jobs (dreamhavenconstruction.com/crm)

Log in with the same account you use for /admin. Add it to your phone's home screen
(Share → Add to Home Screen) so it opens like an app.

- **Today:** overdue follow-ups, what's due today, the next 7 days, and open leads with
  no follow-up set.
- **Leads:** the pipeline (New → Contacted → Walkthrough → Proposal sent → Won / Lost),
  search, and filters by stage and source.
- **Jobs:** leads marked Won, grouped by job status, with contract value and dates.
- **Sources:** leads, win rate and won value per source, website leads by page, and
  reasons for lost leads.

Every request sent through the website form shows up as a new lead automatically, with a
"call back" reminder for that day. Leads from Thumbtack, Yelp, Google, referrals and Payless:
tap **+** and enter them. Requests sent before the CRM went live stay in Netlify → Forms.

**Calendar sync:** on Today, tap **Sync to calendar** and subscribe from your iPhone or
Google Calendar. Follow-ups (with an optional time), job start dates and target finish
dates appear in the "Dream Haven CRM" calendar and update on their own. The link is
private; **Make a new link** turns the old one off.

**Import:** Leads → **Import** takes a list of leads as a JSON or CSV file.

Data is stored privately on Netlify (Blobs), not in GitHub. One-time safety check in
Netlify: **Site configuration → Identity → Registration** should be **Invite only**.
Optional: add an environment variable `CRM_ALLOWED_EMAILS` with your email so only you can
open the CRM even if someone else is given an admin login.

---

## Turn on lead tracking (once)

In **Contact, reviews & shared info → Lead tracking**, paste:
- your Google Analytics ID (starts with `G-`)
- your Google Ads ID (starts with `AW-`) and the two conversion labels

The site then reports form leads, phone taps and WhatsApp taps to Google.

---

## Where leads arrive

Form requests go to Netlify: **app.netlify.com → your site → Forms → contact-request**.
Turn on email notifications there (**Forms → Form notifications**) so each lead
lands in your inbox. Every request shows which page it came from.

---

## How it works (for a developer)

- Content lives in `content/*.json` (edited by the admin panel).
- `node build.js` builds the site into `dist/`; Netlify runs it on every publish.
  Optional `sharp` (in package.json) compresses large photos during the build;
  without it, photos are copied unchanged.
- Page layout: `build.js`. Styles: `src/site.css`. Script: `src/site.js`.
- Admin fields come from `tools/config.src.yml`. After changing fields run
  `python3 tools/make_config.py`: it writes `admin/config.yml` and checks every
  content file against the fields.
- Redirects and caching: `netlify.toml`.
