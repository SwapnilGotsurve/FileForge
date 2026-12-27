import Link from "next/link";
import { ArrowRight, Check, FileImage, LockKeyhole, Sparkles, Zap } from "lucide-react";
import { ToolCard } from "@/components/tool-card";
import { categories, tools } from "@/lib/tools";

const questions = [
  ["Does AI upload my file?", "Only if you choose the AI assistant, check the consent box, and submit. That sends your file and prompt to Google Gemini. Other file tools run locally in your browser."],
  ["What file size can I process?", "Each file can be up to 50 MB. Some larger files may need more memory in your browser."],
  ["Do I need an account?", "No account is needed for the currently available file tools."],
];

export default function HomePage() {
  return (
    <main>
      <section className="hero">
        <div>
          <span className="eyebrow"><Sparkles size={13} /> FILE TOOLS</span>
          <h1>Every file.<br />One powerful toolkit.</h1>
          <p className="hero-copy">Use PDF and image tools in your browser, or ask AI to work with a document or image.</p>
          <div className="hero-actions">
            <Link className="button" href="/ai-assistant"><Sparkles size={16} /> Try the AI assistant <ArrowRight size={17} /></Link>
            <Link className="button button-secondary" href="/tools">Explore local tools</Link>
          </div>
          <div className="hero-meta">
            <span><Check size={14} /> Free to use</span>
            <span><LockKeyhole size={13} /> Private by design</span>
            <span><Zap size={13} /> No install needed</span>
          </div>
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

      <section className="section ai-home-section">
        <div className="ai-home-feature">
          <div className="ai-home-icon"><Sparkles size={23} /></div>
          <div className="ai-home-copy">
            <span className="eyebrow">AI ASSISTANT</span>
            <h2>AI assistance for files.</h2>
            <p>Summarize, rewrite, or extract details from a document or image.</p>
          </div>
          <Link className="button" href="/ai-assistant">Try it now <ArrowRight size={16} /></Link>
        </div>
      </section>

      <section className="section" id="popular-tools">
        <div className="section-heading">
          <div><span className="eyebrow">GET STARTED</span><h2>Popular tools</h2></div>
          <Link className="arrow-link" href="/tools">See all tools <ArrowRight size={15} /></Link>
        </div>
        <div className="tool-grid">{tools.filter((tool) => tool.ready).slice(0, 4).map((tool) => <ToolCard key={tool.slug} tool={tool} />)}</div>
      </section>

      <section className="section section-tinted">
        <div className="section-inner">
          <div className="section-heading">
            <div><span className="eyebrow">CATEGORIES</span><h2>Tools for every file.</h2></div>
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

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="privacy-panel">
          <div><span className="eyebrow">PRIVACY</span><h2>Your files stay in your control.</h2><p>PDF and image tools run in your browser. AI uploads only after you consent.</p></div>
          <div className="privacy-pill"><span><LockKeyhole size={27} /><br />You choose<br />what to send</span></div>
        </div>
      </section>

      <section className="section section-tinted">
        <div className="section-inner">
          <div className="section-heading"><div><span className="eyebrow">SUPPORTED FORMATS</span><h2>Common file types.</h2></div></div>
          <div className="format-strip">{["PDF", "JPG", "PNG", "WebP"].map((format) => <span className="format-chip" key={format}>{format}</span>)}</div>
        </div>
      </section>

      <section className="section">
        <div className="section-heading"><div><span className="eyebrow">HELP</span><h2>Frequently asked questions.</h2></div></div>
        <div className="faq-list">{questions.map(([question, answer]) => <div className="faq-item" key={question}><h3>{question}</h3><p>{answer}</p></div>)}</div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="cta-banner"><div><h2>Get started</h2></div><Link className="button" href="/tools">Browse tools <ArrowRight size={16} /></Link></div>
      </section>
    </main>
  );
}
