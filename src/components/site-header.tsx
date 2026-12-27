"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, FileText, Menu, Sparkles, X } from "lucide-react";
import { useSession } from "next-auth/react";
import { ThemeToggle } from "./theme-toggle";

const links = [
  { label: "PDF tools", href: "/tools?category=pdf" },
  { label: "Image tools", href: "/tools?category=image" },
  { label: "Convert files", href: "/tools?category=convert" },
];

export function SiteHeader() {
  const { data: session, status } = useSession();
  const dashboardHref = session?.user.role === "admin" ? "/admin" : "/dashboard";
  const dashboardLabel = session?.user.role === "admin" ? "Admin dashboard" : "My dashboard";
  const [menuOpen, setMenuOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsMenuRef = useRef<HTMLDivElement>(null);
  const toolsTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!toolsOpen) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !toolsMenuRef.current?.contains(event.target)) {
        setToolsOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setToolsOpen(false);
        toolsTriggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [toolsOpen]);

  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link className="brand" href="/" aria-label="FileForge home">
          <span className="brand-mark"><FileText size={19} strokeWidth={2.5} /></span>
          <span>fileforge<span className="brand-period">.</span></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link className="nav-link ai-nav-link" href="/ai-assistant"><Sparkles size={14} /> AI assistant</Link>
          <div className="nav-dropdown-wrap" ref={toolsMenuRef}>
            <button
              ref={toolsTriggerRef}
              className="nav-link dropdown-trigger"
              type="button"
              aria-expanded={toolsOpen}
              aria-controls="tools-dropdown"
              onClick={() => setToolsOpen(!toolsOpen)}
            >
              All tools <ChevronDown size={15} />
            </button>
            {toolsOpen && (
              <div className="nav-dropdown" id="tools-dropdown">
                <Link href="/tools" onClick={() => setToolsOpen(false)}>Browse all tools</Link>
                <Link href="/tools?category=organize" onClick={() => setToolsOpen(false)}>Organize PDF</Link>
                <Link href="/tools?category=optimize" onClick={() => setToolsOpen(false)}>Optimize PDF</Link>
                <Link href="/tools?category=convert" onClick={() => setToolsOpen(false)}>Convert files</Link>
                <Link href={dashboardHref} onClick={() => setToolsOpen(false)}>{dashboardLabel}</Link>
              </div>
            )}
          </div>
          {links.map((link) => <Link className="nav-link" href={link.href} key={link.label}>{link.label}</Link>)}
        </nav>
        <div className="nav-actions">
          <ThemeToggle />
          {status === "loading" ? (
            <span className="nav-auth-placeholder" aria-hidden="true" />
          ) : status === "authenticated" ? (
            <Link className="button button-small" href={dashboardHref}>{dashboardLabel}</Link>
          ) : (
            <>
              <Link className="nav-login" href="/login">Log in</Link>
              <Link className="button button-small" href="/register">Get started <span aria-hidden="true">↗</span></Link>
            </>
          )}
          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          <Link href="/ai-assistant" onClick={() => setMenuOpen(false)}>AI file assistant</Link>
          <Link href="/tools" onClick={() => setMenuOpen(false)}>All tools</Link>
          <Link href={dashboardHref} onClick={() => setMenuOpen(false)}>{dashboardLabel}</Link>
          {links.map((link) => (
            <Link key={link.label} href={link.href} onClick={() => setMenuOpen(false)}>{link.label}</Link>
          ))}
          {status === "unauthenticated" && (
            <>
              <Link href="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
              <Link className="button" href="/register" onClick={() => setMenuOpen(false)}>Get started</Link>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
