# UangKu

Aplikasi web (PWA) untuk mencatat keuangan pribadi: transaksi, budget, tabungan,
dan jurnal saham. Bisa dipasang di HP seperti aplikasi biasa dan tampil rapi di
layar HP maupun laptop.

> **Data milikmu sendiri.** Aplikasi ini dirancang untuk *self-host*: setiap
> orang memasang salinannya sendiri dengan database Supabase pribadi. Tidak ada
> server pusat, jadi tidak ada orang lain (termasuk pembuat aplikasi ini) yang
> bisa melihat datamu.

## Fitur

- **Transaksi**: income, spending, bills, saving/invest, financial goals, dan transfer antar account
- **Account** dengan saldo otomatis, **kategori** dan **cashflow** yang bisa diatur
- **Budgeting** bulanan dengan realisasi dan peringatan saat mendekati batas
- **Tabungan dan goals**: nilai awal, update nilai berkala (untuk mencatat keuntungan,
  misalnya reksa dana), setor, cairkan, grafik pertumbuhan, dan progress target
- **Jurnal saham**: posisi aktif, jual, dividen, riwayat deposit, floating P/L,
  alokasi, dan harga otomatis
- **Dashboard**: saldo, arus kas bulanan, grafik, budget, tabungan, saham, dan total aset
- **Import** dari CSV (mis. dari spreadsheet lama) dan **cadangan/pemulihan** data

## Teknologi

React · Vite · TypeScript · Tailwind CSS · shadcn/ui · Recharts · Supabase
(PostgreSQL + Auth) · Vercel · vite-plugin-pwa

## Yang kamu butuhkan

- Akun [GitHub](https://github.com), [Supabase](https://supabase.com), dan [Vercel](https://vercel.com) (paket gratis cukup)
- (Opsional) [Node.js](https://nodejs.org) 20 atau lebih baru, bila ingin menjalankan di komputer sendiri

## Cara memasang (±20 menit)

### 1. Salin repository

Klik **Use this template** di halaman repository ini (atau **Fork**). Kamu akan
mendapat salinan di akun GitHub-mu sendiri.

### 2. Buat proyek Supabase

1. Di [supabase.com](https://supabase.com), buat **New project**. Catat password database-nya.
2. Tunggu hingga proyek selesai disiapkan.

### 3. Siapkan database

1. Di Supabase buka **SQL Editor** → **New query**.
2. Buka file [`supabase/schema.sql`](supabase/schema.sql) di repository ini, salin seluruh isinya, tempel, lalu tekan **Run**.
3. Muncul "Success" berarti tabel, kebijakan keamanan, dan data awal sudah siap.

### 4. Buat akun login dan kunci pendaftaran

Aplikasi tidak punya halaman pendaftaran, jadi akunmu dibuat dari dashboard:

1. **Authentication → Users → Add user → Create new user**
2. Isi email dan password, lalu centang **Auto Confirm User**.
3. **Authentication → Sign In / Providers**: matikan **Allow new users to sign up**
   agar tidak ada orang lain yang bisa membuat akun di proyekmu.

> Buat akun **setelah** langkah 3, supaya kategori dan account awal terisi otomatis.
> Jika akun sudah terlanjur dibuat sebelum itu, jalankan sekali:
> `select public.seed_user_defaults(id) from auth.users;` di SQL Editor.

### 5. Ambil kunci Supabase

Di **Project Settings → API**, salin dua nilai ini:

- **Project URL**
- **anon public key**

(Jangan pernah memakai atau membagikan `service_role` key.)

### 6. Deploy ke Vercel

1. Di Vercel: **Add New → Project**, pilih repository salinanmu.
2. Pastikan **Framework Preset = Vite**.
3. Di **Environment Variables**, tambahkan:

   | Nama | Nilai |
   |---|---|
   | `VITE_SUPABASE_URL` | Project URL dari langkah 5 |
   | `VITE_SUPABASE_ANON_KEY` | anon public key dari langkah 5 |

4. Klik **Deploy**. Hasilnya alamat seperti `https://nama-proyek.vercel.app`.

Atau pakai tombol ini (langkah 1 dan 6 sekaligus):

[![Deploy dengan Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fakuridho220%2Fuangku&env=VITE_SUPABASE_URL,VITE_SUPABASE_ANON_KEY&envDescription=Ambil%20dari%20Supabase%3A%20Project%20Settings%20%E2%86%92%20API&project-name=uangku)

### 7. Daftarkan alamat di Supabase

**Authentication → URL Configuration**: isi **Site URL** dengan alamat Vercel-mu.

### 8. Pasang di HP

- **Android (Chrome)**: buka alamatnya → menu ⋮ → **Install app**
- **iPhone (Safari)**: buka alamatnya → **Share** → **Add to Home Screen**

## Menjalankan di komputer sendiri

```bash
npm install
cp .env.example .env.local      # Windows (PowerShell): Copy-Item .env.example .env.local
# isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env.local
npm run dev
```

Buka `http://localhost:5173`. Server pengembangan Vite tidak menjalankan folder
`api/`, sehingga tombol **Perbarui harga** (saham) baru berfungsi bila kamu mengisi
`VITE_API_PROXY_TARGET` di `.env.local` dengan alamat Vercel-mu.

Perintah lain: `npm run build` (build produksi), `npm run preview` (uji hasil build).

## Mode demo (opsional)

Isi `VITE_ENABLE_DEMO=true` (di `.env.local` atau di Environment Variables Vercel) agar
halaman login menampilkan tombol **Coba demo**. Pengunjung bisa mencoba seluruh fitur dengan
data contoh yang dibuat dan disimpan **hanya di browser mereka**; tidak ada permintaan ke
Supabase dan tidak ada data yang tersimpan di server. Harga saham di demo disimulasikan.
Isi juga `VITE_REPO_URL` bila ingin menampilkan tautan "Pasang sendiri".

## Variabel lingkungan

| Nama | Wajib | Fungsi |
|---|---|---|
| `VITE_SUPABASE_URL` | Ya | Alamat proyek Supabase |
| `VITE_SUPABASE_ANON_KEY` | Ya | Kunci publik (anon) Supabase |
| `VITE_API_PROXY_TARGET` | Tidak | Hanya untuk pengembangan lokal: arahkan `/api` ke deployment Vercel |

Variabel yang sama dibaca juga oleh fungsi server `api/prices.ts` di Vercel,
jadi tidak perlu variabel tambahan.

## Alur memakai aplikasi

1. **Set Up → Account**: buat account (bank, e-wallet, tunai) dan isi saldo awalnya.
2. **Set Up → Kategori**: sesuaikan kategori. Untuk Financial Goals, isi target nominal.
3. **Transaksi**: catat uang masuk, keluar, dan transfer.
4. **Budgeting**: isi budget per kategori; "Salin dari bulan lalu" menghemat waktu.
5. **Tabungan**: atur *nilai awal* tiap tabungan, lalu catat setoran dan sesekali
   *Update nilai* (angka dari aplikasi reksa dana-mu). Selisihnya dicatat sebagai keuntungan.
6. **Saham** (tab di halaman Tabungan): pilih account RDN di Pengaturan, catat transfer ke RDN
   di menu Transaksi sebagai deposit, lalu catat Beli, Jual, dan Dividen.
7. **Set Up → Data**: import dari CSV dan unduh cadangan.

### Format CSV untuk Import

Kolom (nama kolom tidak peka huruf besar/kecil): `Date`, `Cashflow`, `Category`,
`Transactions`, `Amount`, `Transfer In`, `Transfer Out`. Tanggal bisa berformat
`2026-07-01`, `01/07/2026`, atau `1 Juli 2026`. Account dan kategori yang belum ada
dapat dibuat otomatis. Import aman diulang: transaksi yang sudah ada dilewati.

## Cadangan data

Pada paket gratis Supabase **tidak ada cadangan otomatis**, dan proyek akan dijeda
bila lama tidak dibuka (data tidak hilang; tekan *Restore project* di dashboard).
Karena itu, unduh cadangan secara berkala di **Set Up → Data → Unduh cadangan lengkap**
dan simpan di tempat lain. Aplikasi mengingatkan di Dashboard bila sudah lebih dari 30 hari.
File cadangan bisa dipulihkan lewat bagian **Pulihkan dari cadangan** di halaman yang sama.

## Harga saham otomatis

Harga diambil dari Yahoo Finance lewat fungsi server `api/prices.ts` (kode IDX
memakai akhiran `.JK`). Ini sumber **tidak resmi**: harga tertunda beberapa menit,
bisa gagal sewaktu-waktu, dan tidak ada jaminan ketersediaan. Bila gagal, isi harga
manual lewat tombol **Isi harga manual**. Fungsi ini hanya melayani pengguna yang sudah login.

## Memperbarui aplikasi

Jika repository asli menambahkan fitur:

```bash
git remote add upstream https://github.com/akuridho220/uangku.git
git fetch upstream
git merge upstream/main
git push
```

Vercel akan membangun ulang otomatis. Baca [`CHANGELOG.md`](CHANGELOG.md): bila ada
perubahan bertanda **[SQL]**, jalankan skrip yang tercantum di SQL Editor Supabase.

## Pemecahan masalah

| Masalah | Penyebab dan solusi |
|---|---|
| Daftar kategori dan account kosong setelah login | Akun dibuat sebelum `schema.sql` dijalankan. Jalankan `select public.seed_user_defaults(id) from auth.users;` |
| Tidak bisa login | Pastikan akun dibuat dengan **Auto Confirm User** dicentang, dan email serta password benar |
| `npm run build` gagal | Pastikan Node.js 20+ dan jalankan `npm install` ulang; baca pesan error TypeScript-nya |
| Layar putih saat membuka `/api/...` | Itu normal untuk PWA (service worker menyajikan aplikasi); uji dari browser anonim |
| "Perbarui harga" gagal | Cek log fungsi `/api/prices` di Vercel; bila sumber data menolak, isi harga manual |
| Data tidak termuat setelah lama tidak dipakai | Proyek Supabase gratis dijeda; buka dashboard Supabase dan lanjutkan proyek |
| Aplikasi tidak memperbarui di HP | Tutup aplikasi sepenuhnya lalu buka lagi (service worker memperbarui di latar belakang) |

## Keamanan dan privasi

- Kunci `anon` memang publik; keamanan data dijaga oleh **Row Level Security** di database
  (lihat `supabase/schema.sql`). Jangan pernah memasukkan kunci `service_role` ke aplikasi atau repository.
- Matikan pendaftaran publik (langkah 4) bila proyekmu hanya untuk dirimu sendiri.
- Berkas `.env.local` tidak boleh di-commit (sudah diabaikan oleh `.gitignore`).

## Batasan

Aplikasi ini adalah alat pencatatan, **bukan nasihat keuangan**. Nilai portofolio dan
keuntungan dihitung dari data yang kamu masukkan dan harga yang tertunda, jadi
bandingkan dengan laporan resmi bank, manajer investasi, atau sekuritasmu.
Fitur belum mendukung banyak mata uang.

## Lisensi

[MIT](LICENSE)