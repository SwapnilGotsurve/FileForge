import {
  Combine,
  FileImage,
  FileOutput,
  Image,
  ImageDown,
  KeyRound,
  Layers3,
  RefreshCw,
  Scaling,
  ShieldCheck,
  ScanText,
  type LucideIcon,
} from "lucide-react";

export type ToolCategory =
  | "Organize PDF"
  | "Optimize PDF"
  | "Convert PDF"
  | "Image tools";

export type ToolDefinition = {
  slug: string;
  name: string;
  description: string;
  category: ToolCategory;
  icon: LucideIcon;
  accent: string;
  accept: string;
  multiple: boolean;
  ready: boolean;
};

export const tools: ToolDefinition[] = [
  {
    slug: "merge-pdf",
    name: "Merge PDF",
    description: "Combine PDFs in the order you choose.",
    category: "Organize PDF",
    icon: Combine,
    accent: "peach",
    accept: "application/pdf,.pdf",
    multiple: true,
    ready: true,
  },
  {
    slug: "split-pdf",
    name: "Split PDF",
    description: "Extract a page range into a new PDF.",
    category: "Organize PDF",
    icon: Layers3,
    accent: "lavender",
    accept: "application/pdf,.pdf",
    multiple: false,
    ready: true,
  },
  {
    slug: "compress-pdf",
    name: "Compress PDF",
    description: "Set a target size and optimize PDFs while preserving the best achievable quality.",
    category: "Optimize PDF",
    icon: FileOutput,
    accent: "mint",
    accept: "application/pdf,.pdf",
    multiple: false,
    ready: true,
  },
  {
    slug: "jpg-to-pdf",
    name: "JPG to PDF",
    description: "Turn one or more photos into a single PDF.",
    category: "Convert PDF",
    icon: FileImage,
    accent: "blue",
    accept: "image/jpeg,.jpg,.jpeg",
    multiple: true,
    ready: true,
  },
  {
    slug: "pdf-to-jpg",
    name: "PDF to JPG",
    description: "Export every PDF page as a JPG image.",
    category: "Convert PDF",
    icon: Image,
    accent: "yellow",
    accept: "application/pdf,.pdf",
    multiple: false,
    ready: true,
  },
  {
    slug: "compress-image",
    name: "Compress Image",
    description: "Reduce image file size while choosing the format and quality that work for you.",
    category: "Image tools",
    icon: ImageDown,
    accent: "mint",
    accept: "image/jpeg,.jpg,.jpeg,image/png,.png,image/webp,.webp",
    multiple: false,
    ready: true,
  },
  {
    slug: "resize-image",
    name: "Resize Image",
    description: "Set precise dimensions and keep the original proportions with one click.",
    category: "Image tools",
    icon: Scaling,
    accent: "blue",
    accept: "image/jpeg,.jpg,.jpeg,image/png,.png,image/webp,.webp",
    multiple: false,
    ready: true,
  },
  {
    slug: "convert-image",
    name: "Convert Image",
    description: "Convert JPG, PNG, and WebP images right in your browser.",
    category: "Image tools",
    icon: RefreshCw,
    accent: "lavender",
    accept: "image/jpeg,.jpg,.jpeg,image/png,.png,image/webp,.webp",
    multiple: false,
    ready: true,
  },
  {
    slug: "protect-pdf",
    name: "Protect PDF",
    description: "Password-protect a PDF with AES-256 encryption and keep its pages unchanged.",
    category: "Optimize PDF",
    icon: ShieldCheck,
    accent: "pink",
    accept: "application/pdf,.pdf",
    multiple: false,
    ready: true,
  },
  {
    slug: "unlock-pdf",
    name: "Unlock PDF",
    description: "Remove a password from a PDF you own when you know the password.",
    category: "Optimize PDF",
    icon: KeyRound,
    accent: "lavender",
    accept: "application/pdf,.pdf",
    multiple: false,
    ready: true,
  },
  {
    slug: "ocr-pdf",
    name: "OCR PDF",
    description: "Make scanned pages searchable and selectable.",
    category: "Optimize PDF",
    icon: ScanText,
    accent: "mint",
    accept: "application/pdf,.pdf",
    multiple: false,
    ready: true,
  },
];

export const categories: { name: ToolCategory; description: string; href: string }[] = [
  {
    name: "Organize PDF",
    description: "Arrange, combine, and extract pages.",
    href: "/tools?category=organize",
  },
  {
    name: "Optimize PDF",
    description: "Smaller, smarter, more searchable files.",
    href: "/tools?category=optimize",
  },
  {
    name: "Convert PDF",
    description: "Move between PDFs and everyday formats.",
    href: "/tools?category=convert",
  },
  {
    name: "Image tools",
    description: "Get images ready for your documents.",
    href: "/tools?category=image",
  },
];

export function getTool(slug: string) {
  return tools.find((tool) => tool.slug === slug);
}
