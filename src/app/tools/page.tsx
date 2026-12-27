import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ToolCard } from "@/components/tool-card";
import { categories, tools } from "@/lib/tools";

export const metadata: Metadata = {
  title: "All tools",
  description: "Browse FileForge tools to merge, split, optimize, and convert PDFs and images.",
};

const groups = [
  { name: "Organize PDF", category: "Organize PDF" },
  { name: "Optimize PDF", category: "Optimize PDF" },
  { name: "Convert PDF", category: "Convert PDF" },
  { name: "Image tools", category: "Image tools" },
];

export default async function ToolsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const categoryMap: Record<string, string> = {
    organize: "Organize PDF",
    optimize: "Optimize PDF",
    convert: "Convert PDF",
    image: "Image tools",
  };
  const isPdfCategory = category === "pdf";
  const activeCategory = category ? categoryMap[category] : undefined;
  const visibleGroups = isPdfCategory
    ? groups.filter((group) => group.category !== "Image tools")
    : activeCategory
      ? groups.filter((group) => group.category === activeCategory)
      : groups;

  return (
    <main className="page-shell">
      <header className="page-intro">
        <span className="eyebrow">THE FILEFORGE TOOLKIT</span>
        <h1>{isPdfCategory ? "PDF tools" : "All tools"}</h1>
        <p>{isPdfCategory
          ? "Browse every tool for organizing, optimizing, and converting PDFs."
          : "Choose a tool to get started."}</p>
      </header>
      <section className="tools-ai-feature">
        <div className="tools-ai-icon"><Sparkles size={21} /></div>
        <div><span className="eyebrow">AI ASSISTANT</span><h2>Work with a file using AI.</h2><p>Summarize, rewrite, or extract details from supported files.</p></div>
        <Link className="button" href="/ai-assistant">Open AI assistant <ArrowRight size={16} /></Link>
      </section>
      <div className="tool-directory">
        {visibleGroups.map((group) => {
          const category = categories.find((item) => item.name === group.category);
          const groupTools = tools.filter((tool) => tool.category === group.category);
          return (
            <section className="directory-group" key={group.name}>
              <h2>{group.name}</h2>
              <div className="tool-grid">{groupTools.map((tool) => <ToolCard key={tool.slug} tool={tool} />)}</div>
              {groupTools.length === 0 && <p className="empty-filter">{category?.description} — tools are coming soon.</p>}
            </section>
          );
        })}
      </div>
    </main>
  );
}
