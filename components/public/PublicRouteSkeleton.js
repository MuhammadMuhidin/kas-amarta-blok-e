import styles from "./PublicRouteSkeleton.module.css";

function HeroSkeleton() {
  return (
    <div className={styles.hero} aria-hidden="true">
      <span className={`${styles.line} ${styles.heroTitle}`} />
      <span className={`${styles.line} ${styles.heroText}`} />
      <span className={`${styles.line} ${styles.heroTextShort}`} />
      <span className={`${styles.block} ${styles.heroButton}`} />
    </div>
  );
}

function TimelineCardSkeleton() {
  return (
    <article className={styles.card} aria-hidden="true">
      <div className={styles.cardHeader}>
        <span className={`${styles.block} ${styles.avatar}`} />
        <div className={styles.stack}>
          <span className={`${styles.line} ${styles.textMid}`} />
          <span className={`${styles.line} ${styles.textShort}`} />
        </div>
      </div>
      <div className={styles.cardBody}>
        <span className={`${styles.line} ${styles.cardTitle}`} />
        <span className={`${styles.line} ${styles.textLong}`} />
        <span className={`${styles.line} ${styles.textMid}`} />
      </div>
      <span className={`${styles.block} ${styles.media}`} />
    </article>
  );
}

function HomeSkeleton() {
  return (
    <main className={styles.page} role="status" aria-label="Memuat halaman beranda">
      <HeroSkeleton />
      <div className={styles.storyRail} aria-hidden="true">
        {Array.from({ length: 6 }).map((_, index) => (
          <div className={styles.story} key={index}>
            <span className={styles.circle} />
            <span className={`${styles.line} ${styles.storyText}`} />
          </div>
        ))}
      </div>
      <div className={styles.feed}>
        <TimelineCardSkeleton />
        <TimelineCardSkeleton />
      </div>
    </main>
  );
}

function KasSkeleton({ includeHero = true }) {
  const className = includeHero ? styles.page : styles.kasContent;

  return (
    <main className={className} role="status" aria-label="Memuat data kas warga">
      {includeHero ? <HeroSkeleton /> : null}
      <div className="tab public-kas-tabs" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <span className={`${styles.block} ${styles.tab}`} key={index} />
        ))}
      </div>
      <div className="public-payment-period" aria-hidden="true">
        <span className={`${styles.line} ${styles.periodLabel}`} />
        <span className={`${styles.block} ${styles.periodSelect}`} />
      </div>
      <div className={styles.kasHeading} aria-hidden="true">
        <span className={`${styles.line} ${styles.heading}`} />
      </div>
      <div className="pay-grid public-payment-grid public-kas-skeleton-grid" aria-hidden="true">
        {Array.from({ length: 40 }).map((_, index) => (
          <span className={`${styles.block} ${styles.gridItem}`} key={index} />
        ))}
      </div>
    </main>
  );
}

function RequestCardSkeleton({ withPrice = false, fieldCount = 2 }) {
  return (
    <section className={styles.requestCard} aria-hidden="true">
      <div className={styles.requestHeader}>
        <div className={styles.requestCopy}>
          <span className={`${styles.line} ${styles.kicker}`} />
          <span className={`${styles.line} ${styles.heading}`} />
        </div>
        {withPrice ? <span className={`${styles.block} ${styles.pill}`} /> : null}
      </div>
      {Array.from({ length: fieldCount }).map((_, index) => (
        <div className={styles.fieldGroup} key={index}>
          <span className={`${styles.line} ${styles.fieldLabel}`} />
          <span className={`${styles.block} ${index === fieldCount - 1 && fieldCount > 2 ? styles.textarea : styles.field}`} />
        </div>
      ))}
      <span className={`${styles.block} ${styles.requestButton}`} />
    </section>
  );
}

function PengajuanSkeleton() {
  return (
    <main className={`${styles.page} ${styles.requestList}`} role="status" aria-label="Memuat halaman pengajuan">
      <RequestCardSkeleton fieldCount={1} />
      <RequestCardSkeleton withPrice fieldCount={3} />
    </main>
  );
}

export default function PublicRouteSkeleton({ variant = "home", includeHero = true }) {
  if (variant === "kas") return <KasSkeleton includeHero={includeHero} />;
  if (variant === "pengajuan") return <PengajuanSkeleton />;
  return <HomeSkeleton />;
}
