import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Canonicals, sitemap entries and internal links all use trailing slashes.
  // Serving the same URL shape avoids an extra redirect on every first visit.
  trailingSlash: true,
  experimental: {
    // Route-specific stylesheets are small after the CSS split; inlining them
    // removes the render-blocking stylesheet requests on first load.
    inlineCss: true,
  },
  // Keep old indexed routes where known. Add verified legacy URL mappings
  // only after crawling the production site and reviewing Search Console exports.
  async redirects() {
    return [
      // Next normalizes trailing slashes before matching redirects. One rule
      // therefore covers both /materials and /materials/ without looping.
      { source: "/materials", destination: "/all-materials/", permanent: true }
    ];
  },
  poweredByHeader: false,
  serverExternalPackages: ["unpdf"],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com", pathname: "/**" }, { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }]
  }
};

export default nextConfig;
