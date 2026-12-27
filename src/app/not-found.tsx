import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found">
      <div><span className="code">404</span><h1>Page not found</h1><p>The page may have moved or no longer exists.</p><Link className="button" href="/">Back to FileForge</Link></div>
    </main>
  );
}
