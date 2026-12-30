# VedaGyanSetu Research Solutions — Website

Updated static website package. Built with HTML, CSS, vanilla JavaScript and JSON content. Ready for GitHub + Vercel static deployment.

## What's changed in this update

- Reworked visual system with larger, more readable typography, stronger contrast, more spacious layouts and responsive cards.
- Larger body text, navigation, labels, buttons, project/service descriptions and form fields.
- Service details now open in an on-page modal. No separate service detail pages are needed.
- Project details now open in an on-page modal. No separate project detail pages are needed.
- Modal closes with the close button, Escape key or clicking the backdrop.
- Existing JSON-driven content, visibility flags, project filters, contact form and Apps Script integration scaffold are retained.
- Assets are now in the root `images/` directory so `/images/...` URLs resolve directly on Vercel.
- Canonical website URL and sitemap/robots URLs set to `https://vedagyansetu.vercel.app`.
- Removed standalone service and project detail page directories; use the homepage overview modals instead.

## Repository structure

```text
vedagyansetu-website/
├── apps-script/Code.gs
├── data/
│   ├── company.json
│   ├── faq.json
│   ├── projects.json
│   ├── services.json
│   ├── settings.json
│   ├── team.json
│   └── testimonials.json
├── images/
│   ├── general/
│   ├── hero/
│   ├── logo/
│   ├── projects/
│   └── services/
├── src/main.js
├── src/styles.css
├── index.html
├── privacy-policy.html
├── 404.html
├── favicon.webp
├── robots.txt
├── sitemap.xml
├── site.webmanifest
└── vercel.json
```

## Deploy to Vercel

1. Replace the current repository files with the contents of this package (keep the repository root structure shown above).
2. Commit and push to the production branch (`main`).
3. Vercel should redeploy automatically.
4. Use Framework Preset `Other`, Root Directory `./`, leave Build Command empty and set Output Directory to `.`.
5. Confirm the homepage and a sample image, e.g. `/images/logo/logo.webp`, load successfully.

No npm install or build command is required.

## Content editing

Edit JSON files under `data/` and push a commit. Vercel redeploys the changes.

- `settings.json`: website URL, section visibility and navigation.
- `services.json`: service names, descriptions, features, image paths and visibility.
- `projects.json`: project title, category, type, description, technology tags, image path and visibility.
- `team.json`: confirmed team profiles only.
- `faq.json`: FAQ entries.
- `testimonials.json`: publish only genuine, permission-approved testimonials.

Set an item's `visible` property to `false` to hide it. Set a section flag in `settings.json` to `false` to hide the entire section.

## Service and project modals

The cards have a `View service overview` or `View project overview` action. The modal content is read from the matching JSON item. No routing or additional pages are used. To update a modal, edit the item's description, features or technologies in the JSON file.

## Contact form

The contact form is not live until the Apps Script Web App endpoint is configured. Follow the detailed steps below:

1. Create a Google Sheet named `VedaGyanSetu – Client Enquiry Management`.
2. In the sheet, open Extensions → Apps Script and paste `apps-script/Code.gs`.
3. Add Script Properties: `SPREADSHEET_ID`, `NOTIFICATION_EMAIL` (`vedagyanseturesearchsolutions@gmail.com`), `ALLOWED_ORIGIN` (`https://vedagyansetu.vercel.app`) and `ACK_ENABLED` (`true`).
4. Run `setupVedaGyanSetu` once and authorize it.
5. Deploy as a Web app, execute as you, access set to Anyone.
6. Copy the deployed `/exec` URL into `data/settings.json` under `contact.appsScriptEndpoint`.
7. Commit and push the updated JSON.
8. Submit a real test enquiry and verify the sheet row, business notification and customer acknowledgement.
https://script.google.com/macros/s/AKfycbw-YqwcvHK1MmaJmaZDc2Ho654gf5gnSSqRBlzkptWSB0Ocni_w-ic3xmymB0hTZr3DPA/exec
Until this endpoint is configured, the form will display a message directing visitors to email. Do not advertise the form as operational before the end-to-end test succeeds.

## Before public launch

- Review the privacy policy for your actual legal/business requirements.
- Verify all service descriptions and project claims.
- Keep demonstration projects labelled as demonstrations; publish client work only with permission.
- Add only confirmed team members, genuine testimonials and verified achievements.
- Replace placeholder illustrations with approved brand/project images when ready.
- Verify the site on desktop and mobile and check every image URL.
