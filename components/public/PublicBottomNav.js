"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import PublicIcon from "./PublicIcon";
import "./PublicBottomNav.css";

const links = [
  { path: "/", label: "Beranda", icon: "home" },
  { path: "/kas", label: "Kas", icon: "wallet" },
];
const services = [
  { path: "/pengajuan", label: "Pengajuan", icon: "file" },
  { path: "/pengaduan", label: "Pengaduan", icon: "message" },
];
const enabled = new Set([...links, ...services].map(item => item.path));

export default function PublicBottomNav({ global = false } = {}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const trigger = useRef(null);
  const serviceActive = services.some(item => pathname === item.path);

  function close(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  }

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const outside = event => {
      if (!ref.current?.contains(event.target) && !event.target.closest("[data-public-menu-toggle]")) setOpen(false);
    };
    const key = event => {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  if (!global || !enabled.has(pathname)) return null;

  function toggle(event) {
    trigger.current = event.currentTarget;
    setOpen(value => !value);
  }
  function theme() {
    close(true);
    document.querySelector(".public-theme-button")?.click();
  }
  function navLink(item, mobile = false) {
    return <Link key={item.path} href={item.path} aria-current={pathname === item.path ? "page" : undefined}
      className={`public-nav-link ${pathname === item.path ? "is-active" : ""}`}
      onClick={event => { close(); if (item.path === "/" && pathname === "/") { event.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); } }}>
      {mobile && <PublicIcon name={item.icon}/>}<span>{item.label}</span>
    </Link>;
  }
  function moreButton(mobile = false) {
    return <button type="button" className={`public-nav-link public-more-toggle ${open || serviceActive ? "is-active" : ""}`}
      aria-expanded={open} aria-controls={open ? "public-more-menu" : undefined} data-public-menu-toggle onClick={toggle}>
      {mobile && <PublicIcon name="menu"/>}<span>Lainnya</span>{!mobile && <PublicIcon name="down" size={14}/>}
    </button>;
  }

  return <>
    <header className="public-site-header">
      <div className="public-header-inner">
        <div className="public-brand">
          <img className="public-brand-logo" src="/logo.png" alt="" width={44} height={44} />
          <div className="public-brand-copy">
            <strong>Amarta Residence</strong>
            <small>Blok E <span aria-hidden="true">·</span> Portal Warga</small>
          </div>
        </div>
        <nav className="public-desktop-nav" aria-label="Navigasi desktop">
          {links.map(item => navLink(item))}{moreButton()}
        </nav>
      </div>
    </header>
    <nav className="public-bottom-nav" aria-label="Navigasi utama">
      {links.map(item => navLink(item, true))}{moreButton(true)}
    </nav>
    {open && <div ref={ref} id="public-more-menu" className="public-more-menu" role="group" aria-label="Lainnya">
      <div className="public-more-heading"><strong>Lainnya</strong><button type="button" className="public-menu-toggle" aria-label="Tutup" onClick={() => close(true)}><PublicIcon name="close"/></button></div>
      <section className="public-more-section" aria-labelledby="public-services-heading">
        <h2 id="public-services-heading">Layanan warga</h2>
        {services.map(item => <Link key={item.path} href={item.path} aria-current={pathname === item.path ? "page" : undefined} onClick={() => close(true)}><PublicIcon name={item.icon}/><span>{item.label}</span><PublicIcon name="right" size={16}/></Link>)}
      </section>
      <section className="public-more-section" aria-labelledby="public-settings-heading">
        <h2 id="public-settings-heading">Pengaturan</h2>
        <button type="button" onClick={theme}><PublicIcon name="palette"/><span>Tema</span><PublicIcon name="right" size={16}/></button>
      </section>
      <section className="public-more-section">
        <Link href="/login" onClick={() => close()}><PublicIcon name="shield"/><span>Login Pengurus</span><PublicIcon name="right" size={16}/></Link>
      </section>
    </div>}
  </>;
}
