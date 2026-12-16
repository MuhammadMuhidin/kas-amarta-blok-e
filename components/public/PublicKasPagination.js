"use client";
import { useRef } from "react";
import { getKasSwipeDirection, getKasSwipePage } from "@/lib/public/kasSwipe.mjs";

export default function PublicKasPagination({ enabled, page, totalPages, onPageChange, children }) {
  const start = useRef(null);
  const suppressClickUntil = useRef(0);

  if (!enabled || totalPages <= 1) return children;

  function changePage(direction) {
    const next = getKasSwipePage(page, totalPages, direction);
    if (next !== page) onPageChange(next);
  }

  function onTouchStart(event) {
    suppressClickUntil.current = 0;
    const touch = event.touches[0];
    start.current = event.touches.length === 1
      ? { id: touch.identifier, x: touch.clientX, y: touch.clientY }
      : null;
  }

  function onTouchEnd(event) {
    const origin = start.current;
    start.current = null;
    if (!origin || event.touches.length) return;
    const touch = Array.from(event.changedTouches).find(item => item.identifier === origin.id);
    if (!touch) return;
    const direction = getKasSwipeDirection(touch.clientX - origin.x, touch.clientY - origin.y);
    if (!direction) return;
    suppressClickUntil.current = Date.now() + 500;
    changePage(direction);
  }

  return <div
    className="public-kas-swipe"
    role="region"
    aria-label="Geser kiri atau kanan untuk berpindah halaman"
    tabIndex={0}
    onTouchStart={onTouchStart}
    onTouchEnd={onTouchEnd}
    onTouchCancel={() => { start.current = null; }}
    onClickCapture={event => {
      if (event.detail !== 0 && Date.now() < suppressClickUntil.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    }}
    onKeyDown={event => {
      if (event.target !== event.currentTarget) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      changePage(event.key === "ArrowRight" ? 1 : -1);
    }}
  >
    {children}
    <div className="public-kas-swipe-indicator" aria-live="polite">
      <span>Geser kiri / kanan</span>
      <span>Halaman {page + 1} / {totalPages}</span>
    </div>
  </div>;
}
