import "@/app/styles/builder.css";
import type { Metadata } from "next";
import { RequirementBuilder } from "@/components/RequirementBuilder";

export const metadata: Metadata = {
  title: "Build a Project Brief",
  description: "Share your stone requirement one space at a time — material, colour, finish, approximate area and project logistics for a Crystal Stones quotation.",
  alternates: { canonical: "/requirement-builder/" }
};

export default function RequirementBuilderPage() {
  return <main><section className="builder-wrap"><div className="builder-intro"><div className="eyebrow">Project requirement builder</div><h1>Build a project brief.</h1><p>Tell us about the spaces you&apos;re working on and the look you have in mind. You can give each space its own material and colour; exact products, finishes and availability are confirmed by our team.</p></div><RequirementBuilder /></section></main>;
}
