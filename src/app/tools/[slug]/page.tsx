import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { auth } from "@/auth";
import { ToolWorkspace } from "@/components/tool-workspace";
import { isAuthConfigured } from "@/lib/auth/config";
import { getTool, tools } from "@/lib/tools";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return tools.filter((tool) => tool.ready).map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tool = getTool(slug);
  return tool
    ? { title: tool.name, description: `${tool.description} Process files privately in your browser with FileForge.` }
    : { title: "Tool not found" };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool?.ready) notFound();
  const session = isAuthConfigured() ? await auth() : null;
  const Icon = tool.icon;

  return (
    <main className="page-shell">
      <header className="tool-hero">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href="/tools">All tools</Link><ChevronRight size={13} /><span>{tool.category}</span><ChevronRight size={13} /><span>{tool.name}</span>
        </nav>
        <div style={{ display: "flex", alignItems: "center", gap: 13, marginTop: 22 }}>
          <span className={`tool-icon icon-${tool.accent}`} style={{ margin: 0 }}><Icon size={22} /></span>
          <div><h1 style={{ margin: 0 }}>{tool.name}</h1></div>
        </div>
        <p style={{ marginTop: 10 }}>{tool.description}</p>
      </header>
      <div className="tool-main">
        <ToolWorkspace
          userId={session?.user?.id}
          tool={{
            slug: tool.slug,
            name: tool.name,
            description: tool.description,
            category: tool.category,
            accent: tool.accent,
            accept: tool.accept,
            multiple: tool.multiple,
            ready: tool.ready,
          }}
        />
      </div>
      <section className="tool-info">
        <h2>Simple, secure, and right here in your browser.</h2>
        <p>{tool.slug === "ocr-pdf"
          ? "Your PDF stays on this device and is never uploaded. The OCR language pack is downloaded from the OCR provider the first time you use it. For best results, use a recent browser and keep your file under 50 MB."
          : tool.category === "Image tools"
            ? "Your JPG, PNG, or WebP image stays on this device and is never uploaded. Preview it, adjust the settings, and download a fresh copy; the original file is never changed. Input images are limited to 50 MB, and output images to 12,000 px per side and 40 megapixels."
            : "Choose your file to begin. FileForge processes this tool locally on your device; your document is not uploaded to a server. For best results, use a recent version of your browser and keep each file under 50 MB."}</p>
        <p style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 13, fontSize: 11 }}><ShieldCheck size={15} color="#53a27b" /> No account or installation required.</p>
      </section>
    </main>
  );
}
