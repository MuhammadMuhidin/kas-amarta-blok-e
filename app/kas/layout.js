import PublicHero from "@/components/public/PublicHero";
import "@/app/timeline.css";
import "@/app/timeline-overrides.css";
import "@/app/home-timeline.css";

export default function KasLayout({ children }) {
  return (
    <>
      <div className="page-wrap public-home-hero-wrap">
        <PublicHero title="Kas Warga" description="Informasi pembayaran dan keuangan warga." showManagerLink={false} className="public-kas-hero" />
      </div>
      {children}
    </>
  );
}
