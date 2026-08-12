'use client';

import { RefObject, useCallback, useEffect, useState } from 'react';

export interface TextSelectionBounds {
  top: number;
  right: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
}

export interface TextSelection {
  text: string;
  range: Range;
  bounds: TextSelectionBounds;
}

const EMPTY_RECTS = (rect: DOMRect) =>
  rect.width === 0 && rect.height === 0 && rect.top === 0 && rect.left === 0;

function selectionBounds(range: Range): TextSelectionBounds | null {
  const rects = Array.from(range.getClientRects()).filter(
    (rect) => rect.width > 0 || rect.height > 0,
  );
  const fallback = range.getBoundingClientRect();
  if (!rects.length && EMPTY_RECTS(fallback)) return null;

  const source = rects.length ? rects : [fallback];
  const top = Math.min(...source.map((rect) => rect.top));
  const right = Math.max(...source.map((rect) => rect.right));
  const bottom = Math.max(...source.map((rect) => rect.bottom));
  const left = Math.min(...source.map((rect) => rect.left));
  return { top, right, bottom, left, width: right - left, height: bottom - top };
}

function isInside(container: HTMLElement, node: Node | null) {
  return Boolean(node && (node === container || container.contains(node)));
}

/** Tracks non-empty selections wholly contained by `containerRef`. */
export function useTextSelection(containerRef: RefObject<HTMLElement | null>) {
  const [selection, setSelection] = useState<TextSelection | null>(null);

  const clearSelection = useCallback(() => {
    window.getSelection()?.removeAllRanges();
    setSelection(null);
  }, []);

  const measure = useCallback(() => {
    const nativeSelection = window.getSelection();
    const container = containerRef.current;
    if (
      !container ||
      !nativeSelection ||
      nativeSelection.isCollapsed ||
      nativeSelection.rangeCount === 0 ||
      !isInside(container, nativeSelection.anchorNode) ||
      !isInside(container, nativeSelection.focusNode)
    ) {
      setSelection(null);
      return;
    }

    const range = nativeSelection.getRangeAt(0);
    // `contains()` alone is insufficient for ranges crossing the container edge.
    if (!isInside(container, range.startContainer) || !isInside(container, range.endContainer)) {
      setSelection(null);
      return;
    }

    const text = nativeSelection.toString().replace(/\s+/g, ' ').trim();
    const bounds = text ? selectionBounds(range) : null;
    setSelection(bounds ? { text, range: range.cloneRange(), bounds } : null);
  }, [containerRef]);

  useEffect(() => {
    document.addEventListener('selectionchange', measure);
    window.addEventListener('resize', measure);
    // Capture scroll events from nested sheet/chat scrollers as well as window.
    document.addEventListener('scroll', measure, true);
    return () => {
      document.removeEventListener('selectionchange', measure);
      window.removeEventListener('resize', measure);
      document.removeEventListener('scroll', measure, true);
    };
  }, [measure]);

  return { selection, clearSelection, refreshSelection: measure };
}
