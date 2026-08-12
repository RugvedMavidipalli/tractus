'use client';

import { GitBranch } from 'lucide-react';
import type { TextSelection } from '@/hooks/useTextSelection';

interface FloatingBranchButtonProps {
  selection: TextSelection | null;
  onBranch: (text: string) => void;
}

const EDGE_GAP = 12;

export function FloatingBranchButton({ selection, onBranch }: FloatingBranchButtonProps) {
  if (!selection) return null;

  const x = Math.min(
    Math.max(selection.bounds.left + selection.bounds.width / 2, EDGE_GAP + 44),
    window.innerWidth - EDGE_GAP - 44,
  );
  const placeBelow = selection.bounds.top < 56;
  const y = placeBelow ? selection.bounds.bottom + 10 : selection.bounds.top - 10;

  return (
    <button
      type="button"
      aria-label={`Branch from “${selection.text.slice(0, 60)}”`}
      className="fixed z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-zinc-950 px-3 py-2 text-xs font-medium text-white shadow-xl transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      style={{ left: x, top: y, transform: `translate(-50%, ${placeBelow ? '0' : '-100%'})` }}
      // Prevent the button press from replacing the browser selection first.
      onPointerDown={(event) => event.preventDefault()}
      onClick={() => onBranch(selection.text)}
    >
      <GitBranch aria-hidden className="size-3.5" />
      Branch
    </button>
  );
}
