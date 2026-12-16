"use client";
import { useRef, useState } from "react";
import { getKasSwipeDirection, getKasSwipePage, getKasSwipeOffset } from "@/lib/public/kasSwipe.mjs";

export default function PublicKasPagination({ enabled, page, totalPages, onPageChange, children }) {
  const start = useRef(null);
  const suppressClickUntil = useRef(0);
  const [offset, setOffset] = useState(0);
  const [direction, setDirection] = useState(0);

  if (!enabled || totalPages <= 1) return children;

  function changePage(direction) {
    const next = getKasSwipePage(page, totalPages, direction);
    if (next !== page) {
      setDirection(direction);
      onPageChange(next);
    }
  }

  function onTouchStart(event) {
    suppressClickUntil.current = 0;
    setOffset(0);
    const touch = event.touches[0];
    start.current = event.touches.length === 1
      ? { id: touch.identifier, x: touch.clientX, y: touch.clientY }
      : null;
  }

  function onTouchMove(event) {
    const origin = start.current;
    if (!origin || event.touches.length !== 1) {
      start.current = null;
      setOffset(0);
      return;
    }
    const touch = event.touches[0];
    if (touch.identifier !== origin.id) return;
    setOffset(getKasSwipeOffset(touch.clientX - origin.x, touch.clientY - origin.y, page, totalPages));
  }

  function onTouchEnd(event) {
    setOffset(0);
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
    onTouchMove={onTouchMove}
    onTouchEnd={onTouchEnd}
    onTouchCancel={() => { start.current = null; setOffset(0); }}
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
    <div className="public-kas-swipe-viewport">
      <div className="public-kas-swipe-drag" data-dragging={offset !== 0} style={{ "--kas-swipe-offset": offset + "px" }}>
        <div key={page} className="public-kas-swipe-page" data-direction={direction}>{children}</div>
      </div>
    </div>
    <div className="public-kas-swipe-indicator" aria-live="polite">
      <span>Halaman {page + 1} / {totalPages}</span>
    </div>
  </div>;
}
