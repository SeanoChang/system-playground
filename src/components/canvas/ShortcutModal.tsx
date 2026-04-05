"use client";

import { useEffect, useRef } from "react";

interface ShortcutModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ key: string; action: string }> = [
  { key: "1 - 0", action: "Add component (LB, Gateway, CDN, API, Worker, PG, Mongo, Redis, MQ, Blob)" },
  { key: "C", action: "Chain-connect selected nodes" },
  { key: "Delete / Backspace", action: "Delete selected" },
  { key: "\u2318/Ctrl + Z", action: "Undo" },
  { key: "\u2318/Ctrl + Shift + Z", action: "Redo" },
  { key: "?", action: "Toggle this modal" },
];

export function ShortcutModal({ open, onClose }: ShortcutModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose();
      }}
    >
      <div
        className="rounded-lg p-6 shadow-xl max-w-md w-full mx-4"
        style={{
          backgroundColor: "var(--bg-secondary)",
          border: "1px solid var(--border-default)",
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2
            className="text-base font-semibold"
            style={{ color: "var(--text-primary)" }}
          >
            Keyboard Shortcuts
          </h2>
          <button
            onClick={onClose}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-[var(--bg-tertiary)] transition-colors"
            style={{ color: "var(--text-tertiary)" }}
          >
            &times;
          </button>
        </div>

        <table className="w-full text-[13px]">
          <tbody>
            {SHORTCUTS.map((s) => (
              <tr key={s.key} className="border-b border-[var(--border-subtle)] last:border-0">
                <td className="py-2 pr-4 w-[160px]">
                  <kbd
                    className="px-1.5 py-0.5 rounded text-[12px] font-mono"
                    style={{
                      backgroundColor: "var(--bg-tertiary)",
                      border: "1px solid var(--border-default)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {s.key}
                  </kbd>
                </td>
                <td className="py-2" style={{ color: "var(--text-secondary)" }}>
                  {s.action}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <p
          className="mt-4 text-[11px] text-center"
          style={{ color: "var(--text-tertiary)" }}
        >
          Press <kbd className="px-1 py-0.5 rounded text-[10px] font-mono bg-[var(--bg-tertiary)] border border-[var(--border-default)]">Esc</kbd> or click outside to close
        </p>
      </div>
    </div>
  );
}
