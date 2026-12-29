# Kas Amarta Blok E

Aplikasi web pencatatan kas, iuran warga, dan pelaporan keuangan untuk lingkungan **Amarta Residence (Blok E)**, dilengkapi ekspor laporan PDF.

## Fitur Utama

- **Pencatatan Kas Masuk & Keluar**: Rekap transaksi iuran warga, operasional, dan pengeluaran fasilitas.
- **Status Pembayaran Warga**: Pemantauan iuran per unit/rumah serta rekap tunggakan.
- **Laporan & Ekspor PDF**: Pembuatan laporan periodik (bulanan/tahunan) siap cetak atau dibagikan ke pengurus/warga.
- **Alur Persetujuan (Opsional)**: Dukungan pencatatan pengajuan/persetujuan penggunaan dana atau fasilitas.

## Tech Stack

Sesuaikan bagian ini dengan konfigurasi aktual di repositori:

- **Frontend**: Next.js / React / Tailwind CSS
- **Backend / Database**: Supabase (PostgreSQL, Auth, Storage)
- **Ekspor Dokumen**: jsPDF / PDF Generator

## Struktur Proyek (Contoh)

```text
kas-amarta-blok-e/
├── src/
│   ├── app/            # Halaman & route aplikasi
│   ├── components/     # Komponen UI & tabel rekap
│   ├── lib/            # Klien Supabase, helper format, generator PDF
│   └── types/          # Definisi tipe data
├── public/             # Aset statis & logo
├── .env.example        # Contoh variabel lingkungan
└── package.json
```

## Instalasi & Menjalankan Lokal

1. Clone repositori:
   ```bash
   git clone https://github.com/MuhammadMuhidin/kas-amarta-blok-e.git
   cd kas-amarta-blok-e
   ```

2. Install dependensi:
   ```bash
   npm install
   ```

3. Konfigurasi variabel lingkungan (salin dari `.env.example` jika tersedia):
   ```bash
   cp .env.example .env.local
   ```
   Isi nilai yang diperlukan:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   ```

4. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```

## Deployment

- Dapat di-deploy ke Vercel, Netlify, atau self-hosted container (Docker + reverse proxy).
- Pastikan seluruh variabel lingkungan produksi dan kebijakan RLS (Row Level Security) database sudah terkonfigurasi.

## Kontribusi

1. Buat branch fitur (`git checkout -b feat/nama-fitur`).
2. Commit perubahan dengan pesan yang jelas.
3. Ajukan Pull Request untuk direview pengurus/pengelola.

## Lisensi

Internal / sesuai kebutuhan pengelola Amarta Residence Blok E.