"use client";
import { useLayoutEffect, useRef } from "react";
import { getKasScrollPage, getKasSwipePage } from "@/lib/public/kasSwipe.mjs";

export default function PublicKasPagination({ enabled, active, page, totalPages, onPageChange, items, pageSize, renderPage }) {
  const viewportRef = useRef(null);
  const position = useRef({ page: -1, width: 0 });
  const scrollEnabled = enabled && totalPages > 1;

  // Sync external resets, tab visibility and breakpoint changes without
  // interrupting the native scroll when the indicator itself changes.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!scrollEnabled || !active || !viewport) return;
    function sync() {
      const width = viewport.clientWidth;
      if (!width) return;
      if (position.current.page !== page || position.current.width !== width) {
        position.current = { page, width };
        viewport.scrollLeft = page * width;
      }
    }
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [active, scrollEnabled, page, totalPages]);

  function handleScroll(event) {
    const viewport = event.currentTarget;
    if (!active || !viewport.clientWidth) return;
    const next = getKasScrollPage(viewport.scrollLeft, viewport.clientWidth, totalPages);
    if (next !== position.current.page) {
      position.current = { page: next, width: viewport.clientWidth };
      onPageChange(next);
    }
  }

  function handleKeyDown(event) {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const viewport = event.currentTarget;
    const current = getKasScrollPage(viewport.scrollLeft, viewport.clientWidth, totalPages);
    const next = getKasSwipePage(current, totalPages, event.key === "ArrowRight" ? 1 : -1);
    if (next === current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    viewport.scrollTo({ left: next * viewport.clientWidth, behavior: reduced ? "instant" : "smooth" });
  }

  if (!scrollEnabled) return renderPage(items);

  return <div className="public-kas-swipe">
    <div
      ref={viewportRef}
      className="public-kas-swipe-viewport"
      role="region"
      aria-label="Halaman data kas"
      tabIndex={0}
      onScroll={handleScroll}
      onKeyDown={handleKeyDown}
    >
      {Array.from({ length: totalPages }, (_, index) => (
        <div key={index} className="public-kas-swipe-page" role="group" aria-label={`Halaman ${index + 1} dari ${totalPages}`}>
          {renderPage(items.slice(index * pageSize, (index + 1) * pageSize))}
        </div>
      ))}
    </div>
    <div className="public-kas-swipe-indicator" aria-live="polite">
      <span>Halaman {page + 1} / {totalPages}</span>
    </div>
  </div>;
}
