import Link from "next/link";
import { ArrowRight, Check, FileImage, LockKeyhole, Sparkles, Zap } from "lucide-react";
import { ToolCard } from "@/components/tool-card";
import { categories, tools } from "@/lib/tools";

const steps = [
  ["01", "Choose your files", "Drop in a document or pick it from your device."],
  ["02", "Choose how to work", "Use a quick local tool or ask AI to help with your file."],
  ["03", "Let FileForge work", "Local tools stay on your device; AI sends only after you agree."],
  ["04", "Download and go", "Get your finished file, ready to share."],
];

const questions = [
  ["Does AI upload my file?", "Only if you choose the AI assistant, check the consent box, and submit. That sends your file and prompt to Google Gemini. Other file tools run locally in your browser."],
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
          <p className="hero-copy">Tell AI what to do with a document, then get a result you can use. For quick PDF tasks, your files can still stay right on your device.</p>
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
            <span className="eyebrow">MEET YOUR NEW FILE ASSISTANT</span>
            <h2>One file. Your words. A useful result.</h2>
            <p>Ask Google Gemini to summarize, rewrite, or find what matters in a document or image. Review the answer, then copy it or download a PDF.</p>
          </div>
          <Link className="button" href="/ai-assistant">Try it now <ArrowRight size={16} /></Link>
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
          <div><span className="eyebrow">YOUR FILES, YOUR CHOICE</span><h2>Privacy with you in control.</h2><p>Traditional PDF and image tools run locally. The AI assistant is opt-in: your file and prompt go to Google Gemini only after you agree. FileForge doesn’t retain AI inputs or results.</p></div>
          <div className="privacy-pill"><span><LockKeyhole size={27} /><br />You choose<br />what to send</span></div>
        </div>
      </section>

      <section className="section section-tinted">
        <div className="section-inner">
          <div className="section-heading"><div><span className="eyebrow">THE FORMAT SHOULDN’T BE THE HARD PART</span><h2>Made for your everyday files.</h2></div></div>
          <div className="format-strip">{["PDF", "JPG", "PNG", "WebP"].map((format) => <span className="format-chip" key={format}>{format}</span>)}</div>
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
