import type { Metadata } from "next";
import Link from "next/link";
import { Bug, CircleHelp, LockKeyhole, MessageCircle } from "lucide-react";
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
          <span className="eyebrow">HERE TO HELP</span>
          <h1 id="contact-title">Contact us</h1>
          <p className="lead">Have a question or something to share? Send a note to the FileForge team.</p>
        </header>
        <div className="contact-layout">
          <aside className="simple-card contact-aside">
            <span className="contact-aside-icon"><MessageCircle size={21} /></span>
            <h2>How can we help?</h2>
            <p>Choose a topic and tell us what’s going on. We’ll reply to the email address you provide.</p>
            <ul className="contact-help-list">
              <li><CircleHelp size={17} /><span>Questions about using FileForge</span></li>
              <li><Bug size={17} /><span>Report a bug or unexpected result</span></li>
              <li><LockKeyhole size={17} /><span>Account or privacy requests</span></li>
            </ul>
            <p className="contact-aside-note">For your security, never send passwords or attach private documents.</p>
            <Link href="/privacy">Read our privacy policy</Link>
          </aside>
          <ContactForm />
        </div>
      </section>
    </main>
  );
}
