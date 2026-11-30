/**
 * Public site URL used for canonicals, sitemap, structured data and the
 * llms.txt / index.md link headers.
 *
 * Set NEXT_PUBLIC_SITE_URL explicitly for each deployment. Hosting panels
 * sometimes leave it at a container address such as http://0.0.0.0:3000, so
 * production falls back to the real domain instead of publishing that value.
 */
const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
const isContainerAddress = /^https?:\/\/(localhost|0\.0\.0\.0|127\.0\.0\.1)(:\d+)?$/i.test(configured);
const fallback = process.env.NODE_ENV === "production" ? "https://crystalstones.co.in" : "http://localhost:3000";

export const siteUrl = configured && !isContainerAddress ? configured : fallback;
