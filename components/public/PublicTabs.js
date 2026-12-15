"use client";
import PublicIcon from "./PublicIcon";
const tabs = [["payment","Pembayaran","card"],["cashflow","Arus Kas","flow"],["arrears","Tunggakan","clock"],["insight","Laporan","chart"]];
export default function PublicTabs({activeTab,setActiveTab}) {
  return <div className="tab public-kas-tabs" aria-label="Menu kas warga">
    {tabs.map(([id,label,icon]) => <button type="button" key={id} className={activeTab===id?"active":""} aria-pressed={activeTab===id} onClick={()=>setActiveTab(id)}><PublicIcon name={icon}/><span>{label}</span></button>)}
  </div>;
}
