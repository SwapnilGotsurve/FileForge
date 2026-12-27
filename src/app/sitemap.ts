import type { MetadataRoute } from "next";
import { tools } from "@/lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://fileforge.app";
  const pages = ["/", "/tools", "/pricing", "/privacy", "/terms"];
  return [
    ...pages.map((path) => ({ url: `${base}${path}`, lastModified: new Date() })),
    ...tools.filter((tool) => tool.ready).map((tool) => ({ url: `${base}/tools/${tool.slug}`, lastModified: new Date() })),
  ];
}
