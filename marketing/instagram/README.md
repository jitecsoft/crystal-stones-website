# Instagram publishing pipeline

A 30-post, theme-rotated content plan plus a small publisher that posts to an Instagram professional account through the official Meta Graph API. Nothing is published without you running the command.

## 1. What is in this folder

- `posts.json` — the 30-post plan. Each entry has a slug, theme, source image, honest alt text, caption and destination page on crystalstones.co.in.
- `published.json` — local state created after a post succeeds (gitignored). It prevents re-posting the same entry.
- This README — setup and safe usage.

Themes rotate through LIBRARY, VEINING, DETAIL, IN SITU, ORIGIN, COLOUR, EXTERIOR and PROCESS so the grid reads as an organized editorial feed rather than random stone photos.

## 2. Meta setup (one time)

1. Convert the Instagram account to a **professional account** (Business or Creator) and connect it to a **Facebook Page** you manage.
2. In Meta Business Suite, make sure the Page has **Page Publishing Authorization** completed if Meta asks for it.
3. Create a Meta app with **Facebook Login for Business** and add these permissions to the token:
   - `instagram_basic`
   - `instagram_content_publish`
   - `pages_read_engagement`
   - If the app user was granted a Page role through Business Manager, Meta may also require `ads_management` and `ads_read`.
4. Generate a **Page access token** with those permissions (Graph API Explorer or your own login flow), then exchange it for a long-lived token if required.
5. Find the Instagram professional account ID:
   - `GET https://graph.facebook.com/v27.0/<PAGE_ID>?fields=instagram_business_account&access_token=<TOKEN>`
   - Use the returned `instagram_business_account.id` as `META_IG_USER_ID`.
6. Put credentials in **`.env.local`** (never in chat, never in a commit):

```text
META_ACCESS_TOKEN=your_long_lived_page_token
META_IG_USER_ID=your_instagram_professional_account_id
META_GRAPH_HOST=https://graph.facebook.com
META_API_VERSION=v27.0
```

`NEXT_PUBLIC_SITE_URL` on the live server should be `https://crystalstones.co.in` — the publisher builds public image URLs from it. You can also pass `--base-url https://crystalstones.co.in` explicitly.

## 3. How images are served

Instagram's API accepts **JPEG**, while the site library is WebP. The route `GET /api/instagram/image/<slug>` converts the planned source image to a 1080×1350 JPEG on demand from `/images/...`. Meta fetches that public URL when creating a media container, so the site must be deployed and reachable.

## 4. Dry run first

```bash
npm run instagram:dry
```

Prints each queued post with its image URL, destination page, alt text and caption preview. Nothing is sent to Meta.

## 5. Publish

```bash
npm run instagram:publish          # next unpublished post
npm run instagram:publish -- --limit 3
```

The script:

1. Checks `/{ig-user-id}/content_publishing_limit`.
2. Creates a media container with `image_url`, `caption` and `alt_text`.
3. Polls the container until it is `FINISHED` (Meta recommends once per minute, up to five minutes).
4. Publishes with `/{ig-user-id}/media_publish`.
5. Records the slug and media ID in `published.json`.

If a post fails, the script stops immediately and the state file is untouched, so retrying starts from the same post. Meta currently allows 100 API-published posts per 24 hours; the plan is one post per day.

## 6. Scheduling

Run the publish command once a day from a scheduler (Hostinger cron, a machine cron, or manually). Suggested: one post per day at the same time, e.g. 09:00 IST.

## 7. Limitations and honesty

- The account must be professional; personal accounts cannot use this API.
- Only the app user granted the permissions can publish; Advanced Access may be required by Meta.
- Captions describe imagery honestly as illustrative/reference where appropriate. Do not present a reference photo as current stock.
- Instagram captions cannot contain clickable links. Each caption points to a site path and the profile bio should carry the current link.
- Likes/followers cannot be guaranteed. Consistency, honest captions and clear routing to the requirement builder are what this pipeline controls.
