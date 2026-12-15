import PublicHero from "@/components/public/PublicHero";
import Link from "next/link";
import PublicIcon from "@/components/public/PublicIcon";
import TimelineClient from "@/components/timeline/TimelineClient";
import TimelineReactionCountPopover from "@/components/timeline/TimelineReactionCountPopover";
import "@/app/page.css";
import "@/app/public-theme.css";
import "@/app/public-theme-state.css";
import "@/app/timeline.css";
import "@/app/timeline-overrides.css";
import "@/app/home-timeline.css";
import "@/components/public/PublicThemePicker.css";
import "@/components/public/PublicBottomNav.css";

export default function ResidentTimelinePage() {
  return (
    <>
      <div className="page-wrap public-home-hero-wrap">
        <PublicHero title="Kegiatan warga." description="Ruang informasi kegiatan warga dan dokumentasi lingkungan." showManagerLink={false} />
        <nav className="public-quick-links" aria-label="Layanan warga">
          {[["/kas","Kas Warga","wallet"],["/pengajuan","Pengajuan","file"],["/pengaduan","Pengaduan","message"]].map(([href,label,icon]) => <Link href={href} key={href}><PublicIcon name={icon}/><span>{label}</span><PublicIcon name="arrow" size={16}/></Link>)}
        </nav>
        <h2 className="public-section-heading">Dokumentasi kegiatan</h2>
      </div>
      <TimelineClient />
      <TimelineReactionCountPopover />
    </>
  );
}
