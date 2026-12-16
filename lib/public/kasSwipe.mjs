export function getKasSwipeDirection(dx, dy) {
  if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

export function getKasSwipePage(page, totalPages, direction) {
  return Math.max(0, Math.min(totalPages - 1, page + direction));
}

// Keep small finger movements and vertical scrolling from shifting the list.
export function getKasSwipeOffset(dx, dy, page, totalPages) {
  if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy) * 1.5) return 0;
  const atEdge = (dx > 0 && page === 0) || (dx < 0 && page === totalPages - 1);
  return Math.sign(dx) * Math.min(atEdge ? 20 : 96, Math.abs(dx) * (atEdge ? 0.18 : 0.65));
}
