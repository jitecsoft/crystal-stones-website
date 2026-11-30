import Link from "next/link";

export const metadata = { title: "Media library setup | Crystal Stones" };

export default function AdminSetupPage() {
  return (
    <main className="admin-shell">
      <section className="admin-card">
        <p className="eyebrow">Private workspace</p>
        <h1>Workspace not available yet</h1>
        <p>Team access has not been switched on. Ask your developer to finish the one-time setup — you will not need to change any settings yourself.</p>
        <Link className="button button-outline" href="/">Return to website</Link>
      </section>
    </main>
  );
}
