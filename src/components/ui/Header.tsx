import Link from "next/link";

export function Header() {
  return (
    <header className="h-12 bg-[var(--bg-primary)] border-b border-[var(--border-subtle)] flex items-center px-6">
      <Link href="/" className="flex items-center gap-2">
        <span className="text-sm font-semibold text-[var(--text-primary)]">
          System Design Playground
        </span>
      </Link>
    </header>
  );
}
