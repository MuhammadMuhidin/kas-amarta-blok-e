"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import PublicIcon from "./PublicIcon";
import "./PublicBottomNav.css";

const links = [
  { path: "/", label: "Beranda", icon: "home" },
  { path: "/kas", label: "Kas Warga", short: "Kas", icon: "wallet" },
  { path: "/pengajuan", label: "Pengajuan", icon: "file" },
  { path: "/pengaduan", label: "Pengaduan", short: "Aduan", icon: "message" },
];
const enabled = new Set(links.map(item => item.path));

export default function PublicBottomNav({ global = false } = {}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = event => { if (!ref.current?.contains(event.target) && !event.target.closest("[data-public-menu-toggle]")) setOpen(false); };
    const key = event => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", key); };
  }, [open]);
  if (!global || !enabled.has(pathname)) return null;
  function toggle() { setOpen(value => !value); }
  function theme() { setOpen(false); document.querySelector(".public-theme-button")?.click(); }
  function navLink(item, mobile = false) {
    return <Link key={item.path} href={item.path} aria-current={pathname === item.path ? "page" : undefined} aria-label={item.label}
      className={`public-nav-link ${pathname === item.path ? "is-active" : ""}`}
      onClick={event => { setOpen(false); if (item.path === "/" && pathname === "/") { event.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); } }}>
      {mobile && <PublicIcon name={item.icon}/>}<span>{mobile ? item.short || item.label : item.label}</span>
    </Link>;
  }
  return <>
    <header className="public-site-header">
      <div className="public-header-inner">
        <Link href="/" className="public-brand"><strong>Amarta Residence</strong><small>Blok E</small></Link>
        <nav className="public-desktop-nav" aria-label="Navigasi desktop">{links.map(item => navLink(item))}</nav>
        <button type="button" className="public-menu-toggle" aria-label="Lainnya" aria-expanded={open} aria-controls="public-more-menu" data-public-menu-toggle onClick={toggle}><PublicIcon name="menu"/></button>
      </div>
    </header>
    <nav className="public-bottom-nav" aria-label="Navigasi utama">
      {links.map(item => navLink(item, true))}
      <button type="button" className={`public-nav-link ${open ? "is-active" : ""}`} aria-expanded={open} aria-controls="public-more-menu" data-public-menu-toggle onClick={toggle}><PublicIcon name="menu"/><span>Lainnya</span></button>
    </nav>
    {open && <div ref={ref} id="public-more-menu" className="public-more-menu" role="group" aria-label="Lainnya">
      <div className="public-more-heading"><strong>Lainnya</strong><button type="button" className="public-menu-toggle" aria-label="Tutup" onClick={() => setOpen(false)}><PublicIcon name="close"/></button></div>
      <Link href="/pengajuan" onClick={() => setOpen(false)}><PublicIcon name="file"/><span>Pengajuan</span><PublicIcon name="right" size={16}/></Link>
      <Link href="/pengaduan" onClick={() => setOpen(false)}><PublicIcon name="message"/><span>Pengaduan</span><PublicIcon name="right" size={16}/></Link>
      <button type="button" onClick={theme}><PublicIcon name="palette"/><span>Tema</span><PublicIcon name="right" size={16}/></button>
      <Link href="/login" onClick={() => setOpen(false)}><PublicIcon name="shield"/><span>Login Pengurus</span><PublicIcon name="right" size={16}/></Link>
    </div>}
  </>;
}
