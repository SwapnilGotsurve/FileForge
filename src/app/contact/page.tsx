import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Contact the FileForge team with questions, feedback, or support requests.",
};

export default function ContactPage() {
  return (
    <main className="page-shell">
      <section className="simple-page contact-page" aria-labelledby="contact-title">
        <header className="contact-intro">
          <span className="eyebrow">SUPPORT</span>
          <h1 id="contact-title">Contact us</h1>
        </header>
        <div className="contact-layout">
          <aside className="simple-card contact-aside">
            <span className="contact-aside-icon"><MessageCircle size={21} /></span>
            <h2>How can we help?</h2>
            <p>We’ll reply to the email address you provide.</p>
            <Link href="/privacy">Read our privacy policy</Link>
          </aside>
          <ContactForm />
        </div>
      </section>
    </main>
  );
}
