import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Pricing",
  description: "FileForge pricing. Start with free, private browser-based document tools.",
};

export default function PricingPage() {
  return (
    <main className="page-shell">
      <header className="page-intro"><span className="eyebrow">STRAIGHTFORWARD BY DESIGN</span><h1>Useful tools. No surprises.</h1><p>Start free and get your everyday file jobs done right in your browser.</p></header>
      <div className="simple-page" style={{ paddingTop: 0 }}>
        <div className="simple-card">
          <span className="eyebrow">FREE · AVAILABLE NOW</span>
          <h2>FileForge Starter</h2>
          <p>All currently available tools are free to use with no account required.</p>
          <ul><li>Merge and split PDF files</li><li>Optimize PDF structure</li><li>Convert JPG images and PDFs</li><li>Local processing with a 50 MB per-file limit</li></ul>
          <Link className="button" href="/tools">Explore free tools</Link>
        </div>
        <p className="notice-box">Paid plans are not available yet. We’ll share plan details here when they are ready.</p>
      </div>
    </main>
  );
}
