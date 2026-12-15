"use client";
import { formatPeriod } from "@/lib/public/publicFormatters";
import PublicIcon from "@/components/public/PublicIcon";
export default function PaymentStatusTab({ active, periods, selectedPeriod, setSelectedPeriod, paymentList, totalPagePay, perPagePay, paySlideIndex, setPaySlideIndex, setSelectedResident }) {
  const page = Math.min(paySlideIndex, totalPagePay - 1);
  const items = paymentList.slice(page * perPagePay, (page + 1) * perPagePay);
  return <section className={active ? "public-payment-panel" : "hidden"}>
    <label htmlFor="public-payment-period">Pilih Periode</label>
    <select id="public-payment-period" value={selectedPeriod} onChange={event=>{setPaySlideIndex(0);setSelectedPeriod(event.target.value);}}>
      {periods.map(period=><option key={period} value={period}>{formatPeriod(period)}</option>)}
    </select>
    <h2>Status Pembayaran</h2>
    {items.length ? <div className="pay-grid public-payment-grid">
      {items.map((person,index)=>{ const status=person.paymentStatus||{}; return <button key={person.id || person.house || index} type="button" className="public-payment-item" onClick={()=>setSelectedResident(person)}>
        <span className="public-payment-house"><strong>{person.house}</strong><PublicIcon name="right" size={16}/></span>
        <span className="public-payment-status" style={{color:status.color||"var(--muted)",background:status.color ? `color-mix(in srgb, ${status.color} 11%, var(--surface))` : "var(--surface-soft)"}}>{status.label||"—"}</span>
      </button>;})}
    </div> : <p className="public-empty">Belum ada data pembayaran pada periode ini.</p>}
    {totalPagePay>1 && <div className="public-pagination"><button type="button" disabled={page===0} onClick={()=>setPaySlideIndex(page-1)}>Sebelumnya</button><span>{page+1} / {totalPagePay}</span><button type="button" disabled={page+1>=totalPagePay} onClick={()=>setPaySlideIndex(page+1)}>Berikutnya</button></div>}
  </section>;
}
