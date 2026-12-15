import PublicHero from "@/components/public/PublicHero";
import "@/app/public-theme-state.css";
import "@/app/timeline.css";
import "@/app/timeline-overrides.css";
import "@/app/home-timeline.css";
import "@/components/public/PublicThemePicker.css";
import "@/components/public/PublicBottomNav.css";
import "./pengaduan.css";

export default function PengaduanLayout({ children }) {
  return (
    <>
      <div className="page-wrap public-home-hero-wrap">
        <PublicHero title="Pengaduan Warga" description="Sampaikan kritik dan saran kepada pengurus." showManagerLink={false} />
      </div>
      {children}
    </>
  );
}
