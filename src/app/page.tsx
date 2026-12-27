import Link from "next/link";
import { ArrowRight, Check, FileImage, LockKeyhole, Sparkles, Zap } from "lucide-react";
import { HeroUpload } from "@/components/hero-upload";
import { ToolCard } from "@/components/tool-card";
import { categories, tools } from "@/lib/tools";

const steps = [
  ["01", "Choose your files", "Drop in a document or pick it from your device."],
  ["02", "Pick a tool", "Choose the right operation for the job."],
  ["03", "Let FileForge work", "Your browser processes files locally and securely."],
  ["04", "Download and go", "Get your finished file, ready to share."],
];

const questions = [
  ["Are my files uploaded to a server?", "No. The available PDF tools process files directly in your browser. Your documents stay on your device."],
  ["What file size can I process?", "Each file can be up to 50 MB. Some larger files may need more memory in your browser."],
  ["Can I use FileForge on my phone?", "Yes. The interface adapts to phone, tablet, and desktop screens."],
  ["Do I need an account?", "No account is needed for the currently available file tools."],
];

export default function HomePage() {
  return (
    <main>
      <section className="hero">
        <div>
          <span className="eyebrow"><Sparkles size={13} /> YOUR WORKFLOW, UNCOMPLICATED</span>
          <h1>Every file.<br />One powerful toolkit.</h1>
          <p className="hero-copy">The little things you need to do with documents, made refreshingly simple. Merge, convert, and organize — all in one place.</p>
          <div className="hero-actions">
            <Link className="button" href="/tools">Explore all tools <ArrowRight size={17} /></Link>
            <Link className="button button-secondary" href="/register">Get started</Link>
          </div>
          <div className="hero-meta">
            <span><Check size={14} /> Free to use</span>
            <span><LockKeyhole size={13} /> Private by design</span>
            <span><Zap size={13} /> No install needed</span>
          </div>
          <HeroUpload />
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="visual-glow" />
          <div className="file-stack">
            <div className="floating-sheet sheet-back" />
            <div className="floating-sheet sheet-middle" />
            <div className="floating-sheet sheet-front">
              <span className="sheet-badge">PDF</span>
              <span className="sheet-heading">Quarterly report</span>
              <span className="sheet-line" />
              <span className="sheet-line" />
              <span className="sheet-line short" />
              <span className="sheet-chart" />
              <span className="sheet-footer"><span /><span /><span /></span>
            </div>
            <div className="floating-chip chip-one"><span className="chip-icon"><Check size={15} /></span> All done!</div>
            <div className="floating-chip chip-two"><span className="chip-icon"><FileImage size={15} /></span> PDF · JPG · JPEG</div>
          </div>
        </div>
      </section>

      <section className="section" id="popular-tools">
        <div className="section-heading">
          <div><span className="eyebrow">A GOOD PLACE TO START</span><h2>Popular tools</h2><p>Everyday file tasks, just a little easier.</p></div>
          <Link className="arrow-link" href="/tools">See all tools <ArrowRight size={15} /></Link>
        </div>
        <div className="tool-grid">{tools.filter((tool) => tool.ready).slice(0, 4).map((tool) => <ToolCard key={tool.slug} tool={tool} />)}</div>
      </section>

      <section className="section section-tinted">
        <div className="section-inner">
          <div className="section-heading">
            <div><span className="eyebrow">TOOLS FOR THE WAY YOU WORK</span><h2>One toolkit, every kind of task.</h2><p>Find a tool for the file you have and the job you need done.</p></div>
          </div>
          <div className="category-grid">
            {categories.map((category, index) => (
              <Link className="category-card" href={category.href} key={category.name}>
                <span className="category-index">0{index + 1} / TOOLKIT</span>
                <h3>{category.name}</h3>
                <p>{category.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div><span className="eyebrow">THREE, TWO, DONE</span><h2>Simple from the start.</h2></div>
        </div>
        <div className="steps-grid">{steps.map(([number, title, text]) => (
          <div className="step-card" key={number}><span className="step-number">{number} / 04</span><h3>{title}</h3><p>{text}</p></div>
        ))}</div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="privacy-panel">
          <div><span className="eyebrow">YOUR FILES ARE YOURS</span><h2>Private from the very first click.</h2><p>Available tools work locally in your browser — no upload, no waiting for a server, and no copies left behind. Your documents stay yours.</p></div>
          <div className="privacy-pill"><span><LockKeyhole size={27} /><br />Files stay<br />on your device</span></div>
        </div>
      </section>

      <section className="section section-tinted">
        <div className="section-inner">
          <div className="section-heading"><div><span className="eyebrow">THE FORMAT SHOULDN’T BE THE HARD PART</span><h2>Made for your everyday files.</h2></div></div>
          <div className="format-strip">{["PDF", "JPG", "JPEG"].map((format) => <span className="format-chip" key={format}>{format}</span>)}</div>
        </div>
      </section>

      <section className="section">
        <div className="section-heading"><div><span className="eyebrow">GOOD QUESTIONS</span><h2>A few things you might wonder.</h2></div></div>
        <div className="faq-list">{questions.map(([question, answer]) => <div className="faq-item" key={question}><h3>{question}</h3><p>{answer}</p></div>)}</div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="cta-banner"><div><h2>Ready when you are.</h2><p>Find your next useful tool and get on with your day.</p></div><Link className="button" href="/tools">Explore all tools <ArrowRight size={16} /></Link></div>
      </section>
    </main>
  );
}
