import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms and conditions", description: "Terms for using FileForge." };

export default function TermsPage() {
  return (
    <main className="page-shell">
      <article className="simple-page">
        <span className="eyebrow">THE IMPORTANT DETAILS</span><h1>Terms and conditions</h1>
        <p className="lead">Last updated: December 25, 2026</p>
        <div className="simple-card">
          <h2>Using FileForge</h2>
          <p>FileForge provides browser-based document utilities for personal and business productivity. You are responsible for ensuring that you have the right to process the files you select.</p>
          <h2>Availability and output</h2>
          <p>Tools are provided as-is and may change or become unavailable. Always review processed files before relying on or sharing them. Keep your own copies of important originals.</p>
          <h2>Acceptable use</h2>
          <p>Do not use FileForge unlawfully, interfere with the service, or attempt to harm other users. You remain responsible for your files and how you use generated results.</p>
          <h2>Changes to these terms</h2>
          <p>These terms may be updated as functionality is introduced. Continued use after an update means you accept the revised terms.</p>
        </div>
      </article>
    </main>
  );
}
