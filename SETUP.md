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
