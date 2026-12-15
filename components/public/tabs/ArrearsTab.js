"use client";
import { formatPeriod } from "@/lib/public/publicFormatters";
export default function ArrearsTab({active,insightResult,totalPageInsight,perPageInsight,insightSlideIndex,setInsightSlideIndex}) {
  const page=Math.min(insightSlideIndex,Math.max(0,totalPageInsight-1));
  return <section className={active?"public-arrears-panel":"hidden"}>
    <h2>Laporan Tunggakan Saat ini</h2>
    {insightResult.length ? <div className="public-arrears-list">{insightResult.slice(page*perPageInsight,(page+1)*perPageInsight).map((result,index)=><article className="public-arrears-row" key={result.house||index}><div><strong>{result.house}</strong><span>{result.jumlah} periode</span></div><p>{result.unpaid.map(formatPeriod).join(", ")}</p></article>)}</div> : <p className="public-empty">Tidak ada tunggakan.</p>}
    {totalPageInsight>1 && <div className="public-pagination"><button type="button" disabled={page===0} onClick={()=>setInsightSlideIndex(page-1)}>Sebelumnya</button><span>{page+1} / {totalPageInsight}</span><button type="button" disabled={page+1>=totalPageInsight} onClick={()=>setInsightSlideIndex(page+1)}>Berikutnya</button></div>}
  </section>;
}
