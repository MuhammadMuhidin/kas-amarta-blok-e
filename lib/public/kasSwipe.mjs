export function getKasSwipeDirection(dx, dy) {
  if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

export function getKasSwipePage(page, totalPages, direction) {
  return Math.max(0, Math.min(totalPages - 1, page + direction));
}
