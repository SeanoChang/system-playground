import Link from "next/link";

export function Header() {
  return (
    <header className="h-10 bg-[var(--bg-surface)] border-b border-[var(--border-default)] flex items-center px-6">
      <Link href="/" className="flex items-center gap-2">
        <span className="text-[12px] font-semibold tracking-tight text-[var(--text-secondary)]">
          System Design Playground
        </span>
      </Link>
    </header>
  );
}
