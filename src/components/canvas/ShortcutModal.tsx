"use client";

import { useEffect, useRef } from "react";

interface ShortcutModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ key: string; action: string }> = [
  { key: "1 - 0", action: "Add component (LB, GW, CDN, API, WK, PG, MG, RD, MQ, S3)" },
  { key: "C", action: "Chain-connect selected nodes" },
  { key: "Del / Bksp", action: "Delete selected" },
  { key: "Cmd/Ctrl + Z", action: "Undo" },
  { key: "Cmd/Ctrl + Shift + Z", action: "Redo" },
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
      style={{ backgroundColor: "rgba(0, 0, 0, 0.6)" }}
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose();
      }}
    >
      <div
        className="rounded-[4px] p-4 max-w-sm w-full mx-4"
        style={{
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--border-default)",
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[12px] font-semibold text-[var(--text-primary)]">
            Keyboard Shortcuts
          </h2>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded-[2px] hover:bg-[var(--bg-raised)] transition-colors text-[var(--text-disabled)] text-[11px]"
          >
            &times;
          </button>
        </div>

        <table className="w-full text-[11px]">
          <tbody>
            {SHORTCUTS.map((s) => (
              <tr key={s.key} className="border-b border-[var(--border-subtle)] last:border-0">
                <td className="py-1.5 pr-3 w-[140px]">
                  <kbd
                    className="px-1 py-0.5 rounded-[2px] text-[10px] font-mono"
                    style={{
                      backgroundColor: "var(--bg-overlay)",
                      border: "1px solid var(--border-default)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {s.key}
                  </kbd>
                </td>
                <td className="py-1.5 text-[var(--text-tertiary)]">
                  {s.action}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mt-3 text-[10px] text-center text-[var(--text-disabled)]">
          Esc or click outside to close
        </p>
      </div>
    </div>
  );
}
