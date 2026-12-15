"use client";
import { useState } from "react";
import Link from "next/link";
import { Viewer, Worker, SpecialZoomLevel } from "@react-pdf-viewer/core";
import "@react-pdf-viewer/core/lib/styles/index.css";
import PublicIcon from "@/components/public/PublicIcon";
export default function Page() {
  const [ready,setReady]=useState(false);
  const [attempt,setAttempt]=useState(0);
  return <main className="public-report-page">
    <header className="public-report-heading"><Link href="/kas" aria-label="Kembali ke Kas Warga"><PublicIcon name="left"/></Link><h1>Laporan Keuangan</h1></header>
    <section className="public-report-card">
      <div className="public-report-toolbar"><PublicIcon name="file"/><strong>Pratinjau laporan PDF</strong><a className="public-primary-button" href="/api/report/pdf?download=1"><PublicIcon name="download"/>Download PDF</a></div>
      {!ready && <p role="status" className="public-report-loading">Memuat laporan keuangan...</p>}
      <div className="public-report-viewer">
        <Worker workerUrl="https://unpkg.com/pdfjs-dist@3.4.120/build/pdf.worker.min.js">
          <Viewer key={attempt} fileUrl={`/api/report/pdf?preview=1&retry=${attempt}`} defaultScale={SpecialZoomLevel.PageFit} onDocumentLoad={()=>setReady(true)}
            renderError={()=> <div className="public-report-error" role="alert"><p>Gagal memuat laporan PDF.</p><button type="button" className="public-secondary-button" onClick={()=>{setReady(false);setAttempt(value=>value+1);}}>Coba Lagi</button></div>}/>
        </Worker>
      </div>
    </section>
  </main>;
}
