"use client";
import { formatPeriod } from "@/lib/public/publicFormatters";
import PublicIcon from "@/components/public/PublicIcon";
export default function PaymentStatusTab({ active, periods, selectedPeriod, setSelectedPeriod, paymentList, totalPagePay, perPagePay, paySlideIndex, setPaySlideIndex, setSelectedResident, isDesktop, loadedCount, onLoadMore }) {
  const page = Math.min(paySlideIndex, totalPagePay - 1);
  const items = isDesktop ? paymentList.slice(0, loadedCount) : paymentList.slice(page * perPagePay, (page + 1) * perPagePay);
  return <section className={active ? "public-payment-panel" : "hidden"}>
    <div className="public-payment-period">
    <label htmlFor="public-payment-period">Pilih Periode</label>
    <select id="public-payment-period" value={selectedPeriod} onChange={event=>{setPaySlideIndex(0);setSelectedPeriod(event.target.value);}}>
      {periods.map(period=><option key={period} value={period}>{formatPeriod(period)}</option>)}
    </select>
    </div>
    <h2>Status Pembayaran</h2>
    {items.length ? <div className="pay-grid public-payment-grid">
      {items.map((person,index)=>{ const status=person.paymentStatus||{}; return <button key={person.id || person.house || index} type="button" className="public-payment-item" onClick={()=>setSelectedResident(person)}>
        <span className="public-payment-house"><strong>{person.house}</strong></span>
        <span className="public-payment-status" data-status={status.value || "unknown"}>{status.label||"—"}</span>
      </button>;})}
    </div> : <p className="public-empty">Belum ada data pembayaran pada periode ini.</p>}
    {isDesktop && loadedCount < paymentList.length && <button type="button" className="public-secondary-button public-kas-load-more" onClick={onLoadMore}>Muat lebih banyak</button>}
    {!isDesktop && totalPagePay>1 && <div className="public-pagination public-payment-pagination"><button type="button" aria-label="Sebelumnya" title="Sebelumnya" disabled={page===0} onClick={()=>setPaySlideIndex(page-1)}><PublicIcon name="right" size={18}/></button><span aria-live="polite">{page+1} / {totalPagePay}</span><button type="button" aria-label="Berikutnya" title="Berikutnya" disabled={page+1>=totalPagePay} onClick={()=>setPaySlideIndex(page+1)}><PublicIcon name="right" size={18}/></button></div>}
  </section>;
}
