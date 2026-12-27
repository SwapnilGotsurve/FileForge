import Link from "next/link";
import { FileText } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <Link className="brand footer-brand" href="/">
            <span className="brand-mark"><FileText size={18} strokeWidth={2.5} /></span>
            <span>fileforge<span className="brand-period">.</span></span>
          </Link>
          <p>Thoughtful tools for your everyday files.</p>
        </div>
        <div className="footer-links">
          <Link href="/tools">All tools</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
        <span className="footer-copy">© 2026 FileForge</span>
      </div>
    </footer>
  );
}
