import { getPublishedCategoryPhotos } from "@/lib/media/published";
import { LiveCategoryMediaStrip } from "@/components/LiveCategoryMediaStrip";

/**
 * Server wrapper: supplies build-time photos for SEO, then the client
 * component refreshes from the live media API so new uploads appear without
 * waiting for a rebuild/redeploy.
 */
export async function CategoryMediaStrip({ category, heading, copy }: { category: string; heading: string; copy: string }) {
  const photos = await getPublishedCategoryPhotos(category);
  return <LiveCategoryMediaStrip category={category} heading={heading} copy={copy} initial={photos} />;
}
