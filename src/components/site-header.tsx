"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, FileText, Menu, X } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";

const links = [
  { label: "PDF tools", href: "/tools?category=organize" },
  { label: "Image tools", href: "/tools?category=image" },
  { label: "Convert files", href: "/tools?category=convert" },
  { label: "Pricing", href: "/pricing" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link className="brand" href="/" aria-label="FileForge home">
          <span className="brand-mark"><FileText size={19} strokeWidth={2.5} /></span>
          <span>fileforge<span className="brand-period">.</span></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <div className="nav-dropdown-wrap">
            <button
              className="nav-link dropdown-trigger"
              type="button"
              aria-expanded={toolsOpen}
              onClick={() => setToolsOpen(!toolsOpen)}
            >
              All tools <ChevronDown size={15} />
            </button>
            {toolsOpen && (
              <div className="nav-dropdown">
                <Link href="/tools">Browse all tools</Link>
                <Link href="/tools?category=organize">Organize PDF</Link>
                <Link href="/tools?category=optimize">Optimize PDF</Link>
                <Link href="/tools?category=convert">Convert files</Link>
                <Link href="/dashboard">My dashboard</Link>
              </div>
            )}
          </div>
          {links.map((link) => <Link className="nav-link" href={link.href} key={link.label}>{link.label}</Link>)}
        </nav>
        <div className="nav-actions">
          <ThemeToggle />
          <Link className="nav-login" href="/login">Log in</Link>
          <Link className="button button-small" href="/register">Get started <span aria-hidden="true">↗</span></Link>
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
          <Link href="/tools" onClick={() => setMenuOpen(false)}>All tools</Link>
          <Link href="/dashboard" onClick={() => setMenuOpen(false)}>My dashboard</Link>
          {links.map((link) => (
            <Link key={link.label} href={link.href} onClick={() => setMenuOpen(false)}>{link.label}</Link>
          ))}
          <Link href="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
          <Link className="button" href="/register" onClick={() => setMenuOpen(false)}>Get started</Link>
        </nav>
      )}
    </header>
  );
}
