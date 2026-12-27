import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found">
      <div><span className="code">404 / LOST IN THE FILES</span><h1>That page is missing.</h1><p>The link may be old, or the page may have moved.</p><Link className="button" href="/">Back to FileForge</Link></div>
    </main>
  );
}
