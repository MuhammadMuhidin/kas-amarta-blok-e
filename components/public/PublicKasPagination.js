"use client";
import PublicIcon from "@/components/public/PublicIcon";

export default function PublicKasPagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return <div className="public-pagination public-kas-pagination">
    <button type="button" aria-label="Sebelumnya" title="Sebelumnya" disabled={page===0} onClick={()=>onPageChange(page-1)}><PublicIcon name="right" size={18}/></button>
    <span aria-live="polite">{page+1} / {totalPages}</span>
    <button type="button" aria-label="Berikutnya" title="Berikutnya" disabled={page+1>=totalPages} onClick={()=>onPageChange(page+1)}><PublicIcon name="right" size={18}/></button>
  </div>;
}
