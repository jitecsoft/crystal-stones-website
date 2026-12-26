import Link from "next/link";
import { requireMediaMember } from "@/lib/media/auth";
import { canReviewMedia } from "@/lib/media/domain";
import { getBrandsForAdmin } from "@/lib/brands/db";
import { CatalogueManager } from "@/components/CatalogueManager";
import { SignOutButton } from "../sign-out-button";

export const metadata = { title: "Manufacturer catalogues | Crystal Stones" };
export const dynamic = "force-dynamic";

export default async function CataloguesPage() {
  const { role, supabase } = await requireMediaMember();
  if (!canReviewMedia(role)) return <div className="admin-workspace"><header className="admin-topbar"><Link href="/admin" className="admin-wordmark">CRYSTAL STONES <span>PRODUCT CATALOGUE</span></Link><div><span className="admin-role">{role.replace("_", " ")}</span><SignOutButton /></div></header><main className="admin-main"><p>Only editors can manage catalogues.</p></main></div>;
  const { data } = await supabase.from("brand_catalogues").select("id,brand_slug,version_label,status,published_at,pdf_path").order("published_at", { ascending: false }).limit(40);
  const { brands } = await getBrandsForAdmin(supabase);
  return (
    <div className="admin-workspace">
      <header className="admin-topbar"><Link href="/admin" className="admin-wordmark">CRYSTAL STONES <span>CATALOGUE OPERATIONS</span></Link><div><span className="admin-role">{role.replace("_", " ")}</span><SignOutButton /></div></header>
      <nav className="admin-nav" aria-label="Media workspace"><Link href="/admin/library">Image Library</Link><Link href="/admin/products">Products</Link><Link aria-current="page" href="/admin/catalogues">Catalogues</Link><Link href="/admin/brands">Brands</Link>{role === "administrator" && <Link href="/admin/requirements">Requirements</Link>}</nav>
      <main className="admin-main">
        <div className="admin-heading"><div><p className="eyebrow">Manufacturer documents</p><h1>Brand catalogues</h1><p>Upload an updated PDF to replace the active catalogue. The PDF stays private; the public brand page shows the item cards you add. Use “Extract from PDF” when the PDF has selectable text, then review the list before adding it. The previous version and its items stay in the archive as discontinued.</p></div></div>
        <CatalogueManager initial={(data ?? []) as { id: string; brand_slug: string; version_label: string; status: string; published_at: string; pdf_path: string }[]} brands={brands} />
      </main>
    </div>
  );
}
