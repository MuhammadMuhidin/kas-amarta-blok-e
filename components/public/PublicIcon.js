export default function PublicIcon({ name, size = 20, ...props }) {
  const paths = {
    home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9V6l14-3v2m4 7h-6v5h6"/><path d="M17 14.5h.01"/></>,
    file: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h8"/></>,
    message: <path d="M21 11a8 8 0 0 1-8 8H8l-5 3 1-6a8 8 0 1 1 17-5Z"/>,
    menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
    palette: <><path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-3.7 1.8 1.8 0 0 1 1-3.3h3a3 3 0 0 0 3-3c0-4.4-4-8-9-8Z"/><path d="M7 11h.01M10 7h.01M15 7h.01M18 10h.01" strokeWidth="3"/></>,
    shield: <><path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="m9 12 2 2 4-4"/></>,
    card: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/></>,
    flow: <path d="M7 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    chart: <path d="M4 3v17h17M8 16v-5m5 5V6m5 10V9"/>,
    arrow: <path d="M7 17 17 7M7 7h10v10"/>,
    left: <path d="m12 5-7 7 7 7M5 12h15"/>,
    right: <path d="m9 6 6 6-6 6"/>,
    down: <path d="m6 9 6 6 6-6"/>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    upload: <path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6"/>,
    download: <path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    income: <path d="M17 7 7 17M7 7v10h10"/>,
    expense: <path d="M7 17 17 7M7 7h10v10"/>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>{paths[name]}</svg>;
}
