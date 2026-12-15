# Changelog

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/).
Perubahan yang membutuhkan SQL tambahan akan ditandai **[SQL]** beserta skripnya.

## [1.0.0] - 2026-11-08

### Ditambahkan
- Pencatatan transaksi (income, spending, bills, saving/invest, goals, transfer antar account)
- Pengaturan account, kategori, dan cashflow
- Budgeting bulanan dengan realisasi
- Tabungan dan goals: nilai awal, update nilai, setor, cairkan, grafik pertumbuhan
- Jurnal saham: posisi aktif, jual, dividen, riwayat deposit, harga otomatis (Yahoo Finance)
- Dashboard ringkasan, import dari CSV, cadangan dan pemulihan data
- PWA yang bisa dipasang di HP dan laptop

## [1.1.0] - 2026-11-08

### Ditambahkan
- Mode gelap (ikuti perangkat, terang, gelap) dengan pilihan yang diingat di browser

## [1.2.0] - 2026-11-08

### Ditambahkan
- Mode demo di browser (tanpa server) dengan data contoh, diaktifkan lewat `VITE_ENABLE_DEMO`

## [1.3.0] - 2026-11-08

### Ditambahkan
- Halaman Akun: ubah password dan catatan tentang pengelolaan data
- Cache harga saham 5 menit di fungsi server

## [1.3.1] - 2026-12-15

### Diperbaiki
- Urutan update nilai dan pencairan/setoran pada tanggal yang sama kini mengikuti waktu pencatatan

### Ditambahkan
- Tombol "Cairkan semua" pada pencairan tabungan dan goal