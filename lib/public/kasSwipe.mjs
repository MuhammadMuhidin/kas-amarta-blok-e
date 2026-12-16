export function getKasSwipePage(page, totalPages, direction = 0) {
  return Math.max(0, Math.min(totalPages - 1, page + direction));
}

export function getKasScrollPage(scrollLeft, pageWidth, totalPages) {
  if (pageWidth <= 0) return 0;
  return getKasSwipePage(Math.round(scrollLeft / pageWidth), totalPages);
}
