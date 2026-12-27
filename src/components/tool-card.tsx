import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ToolDefinition } from "@/lib/tools";

export function ToolCard({ tool }: { tool: ToolDefinition }) {
  const Icon = tool.icon;
  return (
    <Link
      href={tool.ready ? `/tools/${tool.slug}` : "/tools"}
      className={`tool-card ${!tool.ready ? "tool-card-disabled" : ""}`}
      aria-label={`${tool.name}: ${tool.description}${tool.ready ? "" : " (coming soon)"}`}
    >
      <span className={`tool-icon icon-${tool.accent}`}><Icon size={21} strokeWidth={1.8} /></span>
      <span className="tool-card-title">{tool.name}</span>
      <span className="tool-card-description">{tool.description}</span>
      <span className="tool-card-arrow">{tool.ready ? <ArrowUpRight size={17} /> : <span className="coming-soon">Coming soon</span>}</span>
    </Link>
  );
}
