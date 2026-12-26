import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMediaMember } from "@/lib/media/auth";
import { canReviewMedia } from "@/lib/media/domain";
import { getBrandsForAdmin } from "@/lib/brands/db";
import { architecturalBrands } from "@/lib/architectural-brands";
import { BrandManager } from "./brand-manager";
import { SignOutButton } from "../sign-out-button";

export const metadata = { title: "Brands | Crystal Stones" };
export const dynamic = "force-dynamic";

export default async function AdminBrandsPage() {
  const { supabase, role } = await requireMediaMember();
  if (!canReviewMedia(role)) redirect("/admin");
  const { rows } = await getBrandsForAdmin(supabase);
  const builtIn = architecturalBrands.map((brand) => brand.name);
  return <div className="admin-workspace">
    <header className="admin-topbar"><Link href="/admin" className="admin-wordmark">CRYSTAL STONES <span>BRAND LIBRARY</span></Link><div><span className="admin-role">{role.replace("_", " ")}</span><SignOutButton /></div></header>
    <nav className="admin-nav" aria-label="Media workspace"><Link href="/admin/library">Image Library</Link><Link href="/admin/products">Products</Link><Link href="/admin/catalogues">Catalogues</Link><Link aria-current="page" href="/admin/brands">Brands</Link>{role === "administrator" && <Link href="/admin/requirements">Requirements</Link>}</nav>
    <main className="admin-main">
      <div className="admin-heading"><div><p className="eyebrow">Surface brands</p><h1>Brands</h1><p>Add a manufacturer that is not on the website yet. A published brand appears in the Architectural surfaces menu, the brand library and its own page, and it becomes available when you upload a catalogue.</p></div></div>
      <BrandManager initial={rows} builtIn={builtIn} />
    </main>
  </div>;
}
