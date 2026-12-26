# Crystal Stones Website

Repository: `crystal-stones-website`

A Next.js App Router rebuild for the Crystal Stones website, including:
- Premium, responsive visual system
- Material catalogue with search and family/colour filters
- Dedicated Neolith journey and a multi-brand architectural-surface hub
- Brand reference pages for Dekton, Laminam, Stonelam, Techlam, Silestone and SapienStone, each collection with its own detail page
- Editorial, image-led Dekton and Silestone pages with Cosentino-inspired application tiles, catalogue-direction references, colour swatches and a persistent enquiry control
- Imported-marble origin collections and variety detail routes with search, filters and shortlist comparison
- Material detail templates
- Preserved known route examples: `/`, `/about/`, `/all-materials/`, `/granite/`
- Three-step Stone Requirement Builder
- Area conversion between square feet and square metres
- Adjustable cutting/wastage allowance (shown separately from measured area)
- Material, colour, finish, thickness, format, dimensions, known piece quantity, destination and contact details
- Enquiry API using Zod validation and optional Resend email delivery
- Metadata, canonical URLs, `robots.txt` and generated XML sitemap

## Important status

The Next.js rebuild is deployed at https://crystalstones.co.in on Hostinger. The old WordPress content has not been imported, and the site has not been connected to a verified current material inventory. Demo material cards and images are illustrative; brand pages are manufacturer references and do not claim Crystal Stones authorization, current stock or supply terms.

The only old URL examples included so far are those already identified: `/`, `/about/`, `/all-materials/`, and `/granite/`. A full crawl and Search Console export are required before creating the final redirect map.

## Deploying to Hostinger

Hostinger does **not** serve a new commit until its Node.js app rebuilds. After pushing to `main`:

1. Open hPanel → the Node.js application for `crystalstones.co.in`.
2. Run **Deploy / Pull latest** (or wait for the Git auto-deploy job) and watch the build log.
3. Confirm the deployment picked up the new commit before testing the site.

The production build does not call Google Fonts. The display and sans files are committed in `app/fonts/` and loaded with `next/font/local`, so a build succeeds even when the server cannot reach `fonts.googleapis.com`.

Environment variables the running app needs:

- `NEXT_PUBLIC_SITE_URL=https://crystalstones.co.in`
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the Crystal Stones project
- `AI_API_KEY`, `AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`, `AI_MODEL=gemini-3.5-flash-lite`, and the fallback list from `.env.example` for “Fill with AI”
- `RESEND_API_KEY`, `ENQUIRY_TO_EMAIL`, `ENQUIRY_FROM_EMAIL` for enquiry email delivery

Restart the app after changing environment variables so the running process picks them up.

## Run locally

Requirements: Node.js 20.9+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Enquiry delivery

Set these environment variables before accepting real leads:
- `RESEND_API_KEY`
- `ENQUIRY_TO_EMAIL`
- `ENQUIRY_FROM_EMAIL` (must be a sender/domain verified in Resend)
- `NEXT_PUBLIC_SITE_URL`

The example uses `http://localhost:3000` so local canonical URLs, sitemap entries and structured data stay local. Set a site URL explicitly for any approved staging or production environment.

Without these settings, ordinary enquiry submissions return a clear 503. Requirement Builder submissions can still succeed when the private archive is writable, with the mail configuration issue shown in the admin workspace. Before production, add appropriate rate limiting, bot protection, privacy notice/consent, monitoring, and ideally persistent CRM/database storage. Requirement Builder submissions are archived before email delivery in the private requirements workspace below; other enquiry routes continue to send email only.

## Before launch — required work

1. Export all WordPress content and media; download a complete database + files backup.
2. Crawl the production website and record all status codes, canonical URLs, title tags, meta descriptions, image URLs, internal links and indexable pages.
3. Export Search Console landing pages and query performance; add high-value URLs to the migration register.
4. Map every old URL to the same path or a relevant replacement. Do not use the sample redirects as a complete migration map.
5. Replace illustrative content with verified current materials, approved photography, accurate specs and truthful availability.
6. Confirm whether WordPress remains the CMS/headless source or whether a new content admin is needed.
7. Connect production email/CRM, spam controls, consent/privacy, analytics events and enquiry ownership.
8. Run typecheck, lint, production build, accessibility checks, responsive checks and URL/redirect crawl.
9. Deploy to staging, review with the business, then launch with a rollback plan.

## Main routes

- `/`
- `/neolith/`
- `/shop/sintered-stone/` — multi-brand architectural-surface discovery hub
- `/architectural-surfaces/brands/dekton/`
- `/architectural-surfaces/brands/laminam/`
- `/architectural-surfaces/brands/stonelam/`
- `/marble/` — searchable imported marble catalogue with origin, colour, pattern, finish and application filters
- `/marble/origin/[origin]/` — Italy, Turkey, Spain, Greece, Portugal and other/pending origins
- `/marble/variety/[slug]/` — variety details and enquiry handoff
- `/all-materials/`
- `/granite/`
- `/about/`
- `/requirement-builder/`
- `/material/[slug]/`
- `/api/enquiries` (POST)

## Architecture notes

- `lib/materials.ts`: demo material data; replace with the audited catalogue.
- `lib/architectural-brands.ts`: manufacturer names, material categories and manufacturer references. The list does not assert a Crystal Stones authorization or current supply relationship.
- `lib/architectural-brand-index.ts` and `components/BrandFilterPanel.tsx`: country-wise brand index and top-of-page filter panel on `/shop/sintered-stone/` (country, colour direction, thickness, slab size; brand list collapsed by default). Italy and Spain are grouped by manufacturer origin; India is grouped by the Indian manufacturer or operator listed for each brand, not by brand country of origin. Specs are populated only where already recorded on the site; everything else stays on "Confirm on enquiry". The brands added from the reference table do not have dedicated detail pages.
- `lib/imported-marble.ts`: local source of truth for imported-marble varieties and origin pages. Add varieties here; set origin/family verification and evidence per variety before treating a trade name as a verified fact. There is no CMS/admin backend connected yet.
- Imported-marble image assets are illustrative development visuals, not product or slab photography, except named-stone reference photographs credited in `lib/imported-marble.ts` (`Wikimedia Commons` attribution shown in the image note). Origin heroes for Italy, Turkey, Spain, Greece and Portugal use a named stone from that country; other varieties still use colour-matched illustrations. Replace all references with approved, lot-specific photography before publishing.
- `components/RequirementBuilder.tsx`: multi-step guided requirement form.
- `app/api/enquiries/route.ts`: validated email submission endpoint.
- `app/sitemap.ts`: sitemap generated from the routes/material data.
- `next.config.ts`: only a small example redirect set; extend after audit.

## Private media workspace

The invitation-only team workspace is available at `/admin`. Without Supabase configuration it displays setup guidance and does not connect to another project.

### Local setup

1. Create a **dedicated Crystal Stones Supabase project** only after the project owner approves provisioning. Do not reuse credentials or projects from another business.
2. Copy `.env.example` to an ignored local environment file and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from that dedicated project. These are the only Supabase values used by the browser; never add a service-role or secret key to a `NEXT_PUBLIC_` variable.
3. Review `supabase/migrations/20261104181501_media_library.sql`. It creates media roles, records, audit log, RLS policies and private/published buckets. This migration is **not automatically applied** and has not been run against any project.
4. Enable the `public` schema in that project's Data API if it is not exposed by default. Enable the Supabase Auth email/password sign-in provider and disable public sign-up. Invite team members through the dedicated project. Add the initial administrator's Auth user UUID to `media_team_members` with role `administrator` using a separately reviewed, private setup step. Assign subsequent users `uploader`, `content_editor` or `administrator` through the project admin console until in-app team management is implemented.
5. Start with `npm run dev` and open `/admin/sign-in`.

### Media workflow and limitations

- Upload accepts JPEG, PNG, WebP and AVIF up to 15 MB each. The server checks decoded format and pixel limits, retains the original in private storage, and creates thumbnail/card/detail WebP derivatives with orientation applied and derivative metadata stripped.
- Metadata and catalogue association are captured at upload and can be corrected later by an editor. Failed derivatives can be retried from the original when it remains in private storage. Uploaded items remain private in `review_needed`; an editor or administrator must approve and publish them. Published image derivatives are copied to a separate public bucket and appear on associated imported-marble variety and material detail pages. The first published image tagged to a brand becomes that brand's page photo.
- Manufacturer catalogue PDFs are limited to 50 MB in `lib/catalogue-limits.ts` and the upload API, matching the private `brand-catalogues` bucket ceiling. Larger catalogues should be split or compressed before upload.
- Surface brands can be added in `/admin/brands`. Rows live in `catalogue_brands` (migration `20261202000000_catalogue_brands.sql`) and are merged over the brands defined in `lib/architectural-brands.ts`, so a published brand gets a menu entry, a brand page, a sitemap entry and a slot in the Catalogues uploader without a redeploy. Built-in brands stay in code and are listed in the admin for reference.
- A published PDF is private and never rendered on the public site. The public brand page shows the catalogue note plus item cards from `brand_catalogue_items`. Enter items in "Current items" when uploading, or use "Add current items" on the active catalogue in `/admin/catalogues` afterwards. "Extract from PDF" reads the uploaded PDF's text layer with `unpdf` and fills the review box with candidate lines; nothing is published until an editor confirms. With no items, the page shows a "request the current range" prompt instead.
- There is no AI provider configured by default. SEO fields are manual and require editorial verification. No existing approved content is overwritten.
- The catalogue assistant ("Fill with AI") is optional and off until an AI provider is configured. See **Catalogue assistant** below.
- This feature does not provision Supabase, apply migrations, send invitations, or deploy. Database-backed operation cannot be verified until a dedicated project is configured.
- A local test command is available as `npm test`; no live Supabase integration tests are included. If the original private upload itself failed, a team member needs to choose the source file again through a separate re-upload workflow (currently not implemented).

### Catalogue assistant ("Fill with AI")

Editors and administrators can fill a whole record from one click instead of typing every box:

- In the **media library**, the "Edit metadata & association" panel has a **✦ Fill with AI** control. It reads the uploaded image and can suggest the title, alt text, caption, description, SEO title and description, plus the stone category or colour family to tag the image with.
- In the **product form** (`/admin/products`), the same control fills the name, summary, description, tags, origin, colours, patterns, finishes, applications, care notes and SEO fields.
- If a name or a one-line description is supplied, the assistant first checks public reference material for that stone and passes it to the model; when nothing relevant is found it works from the image and the team's note alone.
- The assistant never invents certifications, prices, quarry names, thicknesses or availability — unknown facts are left empty and confirmed on enquiry. The team always reviews the wording before saving.

Configure it with environment variables (any OpenAI-compatible chat API that accepts images works — OpenAI, OpenRouter, Groq, Gemini's OpenAI-compatible endpoint):

- `AI_API_KEY` — required; without it the control explains that AI is not configured
- `AI_BASE_URL` — defaults to `https://api.openai.com/v1`
- `AI_MODEL` — defaults to `gpt-4o-mini`
- `AI_MODEL_FALLBACKS` — optional, comma separated; tried in order when the primary model is busy (Gemini returns 503/429 during demand spikes)

Gemini preset: `AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`, `AI_MODEL=gemini-3.5-flash-lite`, with the key from https://aistudio.google.com/apikey (newer keys start with `AQ.`, older ones with `AIza`). The full `gemini-3.x-flash` models regularly return `503` during demand spikes even when the key is valid, so the lite models are the primary choice; `AI_MODEL_FALLBACKS` lists the alternates tried when a model is busy. `gemini-2.5-flash` is no longer available to new Google accounts.

Never put the provider key in a `NEXT_PUBLIC_` variable.

Do not copy production secrets into Git or share hosting passwords in chat.

## Requirement Builder customer replies

Open `/admin/requirements/` with an invited **administrator** account. New Requirement Builder submissions are written to the private store **before** the team notification or customer acknowledgement is attempted. A mail outage cannot erase a successfully archived lead. A browser retry with an unchanged brief reuses its original reference within the same form session. If the archive is unavailable, the existing internal notification is the fallback, and the Node log records the reference. Other enquiry routes retain the existing email-only behaviour.

The private sales workspace shows new requirements, follow-ups due, the quotation pipeline and email attention. It recalculates the order area from the individual measured spaces rather than trusting client totals. Each request has a stage, assigned person, suggested follow-up date (same India calendar day for ASAP requests, next day otherwise), quotation reference, five-point verification checklist and internal activity log. A quotation cannot be marked as sent or won until the administrator supplies a reference and completes the checklist. Marking a stage never sends a quotation or email; a suggested stage-specific follow-up draft can be edited and copied into the email client for human review. For historical enquiries the team must use existing email records; they are not backfilled.

- **Review first** (default): each new submission creates a personalised, editable draft. Save edits, check the recipient, then approve the saved draft.
- **Automatic**: opt in from the settings and confirm. New requirements with email addresses receive a personalised acknowledgement, subject to safety limits (one per recipient per UTC day and at most 20 total per UTC day; excess entries remain drafts). There is no retroactive automatic sending. Customer emails require a matching browser request Origin and configured site URL. They are not proof of a verified email address; the auto mode is best used after adding suitable bot protection.
- **Collection only**: capture the form for review without generating a draft.
- The standard opening and closing are editable. The response uses deterministic, field-specific rules for each material/space, measured area and allowance, technical choices, project logistics and missing details; free-text notes are analysed for mentions of additional spaces but not reproduced. No new AI API credentials or third-party AI processing are needed. Stock, price, suitability, fabrication arrangements and delivery dates require human verification.
- Internal notifications and customer replies have distinct persisted send claims and provider idempotency keys. The dashboard reports provider acceptance, not inbox delivery. An explicitly rejected internal notification or missing mail configuration can be manually retried after correction. Ambiguous sends and accepted messages are not retried. Check the Resend provider log (message ID if available) before manual contact. Customer acknowledgements have no blind retry; review delivery and use manual follow-up if needed.
- Automatic follow-up emails and quotations are never sent based on a stage change. The only optional unattended message is the initial acknowledgement.

### Hostinger configuration and persistence

Use the existing `RESEND_API_KEY`, `ENQUIRY_TO_EMAIL`, `ENQUIRY_FROM_EMAIL` and `NEXT_PUBLIC_SITE_URL=https://crystalstones.co.in`. The sender must be verified by Resend; customer replies are directed to the configured enquiry inbox. No Supabase migration is necessary: the existing administrator sign-in controls access to the workspace.

The settings, submissions, follow-up history, notification status and sending claims live in the Node account's private `~/.crystal-stones/requirements` by default. In hPanel, set `REQUIREMENT_DATA_DIR` to a persistent writable absolute path **outside** the app checkout, `public` and `public_html`, for example a private folder in the hosting account's home directory. Restart/redeploy the Node app and confirm the path displayed in the admin settings. Do not use a public directory or a symlink. The dedicated directory and its data subdirectories must be private (0700). Keep this directory and its backups confidential; it contains customer contact details. The data store is designed for one Node hosting account sharing a local persistent filesystem, not distributed replicas. Restrict access, back up and periodically remove records and old rate-limit markers according to your retention policy; the dashboard lists the latest 100 records. Earlier submissions already delivered by email are not imported.

### Deployment acceptance checks

1. Build the release branch with `npm ci`, `npm test` and `npm run build`. In Hostinger hPanel, keep the current deployment available for rollback, select the merged release commit on `main`, and deploy/rebuild the Node application.
2. Confirm the production environment contains the existing Resend and Supabase sign-in settings (do not expose their values). Visit `/admin/requirements/` and check that the private directory is accessible and the mode is Review first.
3. Submit a new **test** brief with a staff-owned email from Requirement Builder. Check the reference, archived original specs, recalculated quantities, the team notification's status and the customer reply draft. A missing application must be flagged as incomplete.
4. Save a revised draft, verify the staff-owned recipient and send the approved test once. Verify provider status and the actual mailbox. Check that resending the same reference is blocked.
5. In a staging/safe test environment, simulate an email failure and an HTTP retry: the lead must stay archived and each reference must remain unique. Keep ambiguous delivery in the provider-review queue; never deliberately disrupt production email for a test.
6. Set the follow-up date, stage, owner and note, then confirm a quotation cannot be marked as sent before the checklist and reference are populated. Confirm the follow-up draft can be copied without sending.
7. Enable automatic acknowledgement only after the above checks and appropriate public-form bot protection. Quotations and subsequent messages remain manually reviewed. Check hPanel after redeployment to confirm the private directory persists.

If the release fails, return Hostinger to the previous known-good application commit. Do not delete the private requirement directory or place it under the web root; it holds business records and contact details.
