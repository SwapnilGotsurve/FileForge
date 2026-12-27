import type { Metadata } from "next";
import { AuthSessionProvider } from "@/components/auth/auth-session-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://fileforge.app"),
  title: {
    default: "FileForge — Every file. One powerful toolkit.",
    template: "%s | FileForge",
  },
  description: "Thoughtful tools to merge, split, optimize, and convert your documents. Private, fast file processing right in your browser.",
  openGraph: {
    title: "FileForge — Every file. One powerful toolkit.",
    description: "Thoughtful tools for your everyday files.",
    type: "website",
    siteName: "FileForge",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AuthSessionProvider>
          <SiteHeader />
        </AuthSessionProvider>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
