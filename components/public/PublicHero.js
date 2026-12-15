import Link from "next/link";
import PublicIcon from "./PublicIcon";
import styles from "./PublicHero.module.css";

export default function PublicHero({ title = "Amarta Residence • Blok E", description, showManagerLink = true, className = "" }) {
  return <header className={`${styles.hero} public-page-intro ${className}`.trim()} data-enter>
    <h1>{title}</h1>
    <p>{description}</p>
    {showManagerLink && <Link href="/login" className={styles.managerLink}><PublicIcon name="shield" size={16}/>Area Pengurus</Link>}
  </header>;
}
