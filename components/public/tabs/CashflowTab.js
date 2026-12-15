"use client";

import { formatCashflowNote, formatDate, formatMoney } from "@/lib/public/publicFormatters";
import PublicIcon from "@/components/public/PublicIcon";

export default function CashflowTab({
  active,
  searchTerm,
  setSearchTerm,
  setLoadedCashflow,
  animatedIncome,
  animatedExpense,
  animatedNet,
  filteredCashflow,
  loadedCashflow,
  chunk,
  onOpenReceipt,
}) {
  function renderCashflowNote(note, receiptUrl) {
    const formattedNote = formatCashflowNote(note);

    if (!receiptUrl) return formattedNote;

    return (
      <span>
        {formattedNote}{" "}
        <button
          type="button"
          onClick={() => onOpenReceipt(receiptUrl, note)}
          style={{
            border: 0,
            background: "transparent",
            padding: 0,
            color: "inherit",
            fontWeight: 700,
            textDecoration: "underline",
            cursor: "pointer",
          }}
        >
          Nota
        </button>
      </span>
    );
  }

  return <section className={active?"public-cashflow-panel":"hidden"}>
    <div className="public-cash-summary">
      <div className="public-balance"><span>Sisa Saldo</span><strong>{formatMoney(animatedNet)}</strong></div>
      <div><span>Total Pemasukan</span><strong className="public-income">{formatMoney(animatedIncome)}</strong></div>
      <div><span>Total Pengeluaran</span><strong className="public-expense">{formatMoney(animatedExpense)}</strong></div>
    </div>
    <label className="public-search"><PublicIcon name="search"/><input type="search" aria-label="Cari catatan" placeholder="Cari catatan..." value={searchTerm} onChange={event=>{setSearchTerm(event.target.value);setLoadedCashflow(20);}}/></label>
    <h2>Transaksi</h2>
    <div className="public-transactions">
      {filteredCashflow.slice(0,loadedCashflow).map((item,index)=><article className="public-transaction" key={item.id||index}>
        <span className="public-transaction-icon"><PublicIcon name={item.type==="income"?"income":"expense"}/></span>
        <div className="public-transaction-copy"><strong>{renderCashflowNote(item.note,item.receipt_url)}</strong><small>{formatDate(item.date)} · {{income:"Pemasukan",expense:"Pengeluaran"}[item.type]||item.type}</small></div>
        <strong className={item.type==="income"?"public-income":"public-expense"}>{item.type==="income"?"+":item.type==="expense"?"−":""}{formatMoney(item.amount)}</strong>
      </article>)}
    </div>
    {!filteredCashflow.length && <p className="public-empty">Tidak ada transaksi.</p>}
    {loadedCashflow<filteredCashflow.length && <button className="public-secondary-button" type="button" onClick={()=>setLoadedCashflow(prev=>prev+chunk)}>Muat lebih banyak</button>}
  </section>;
}
