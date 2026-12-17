# GezyKBM

GezyKBM adalah aplikasi kegiatan belajar mengajar (LMS) untuk sekolah,
bagian dari ekosistem Gezy bersama GezyLogin, GezyTeach, dan GezyCBT.
Guru dapat mengelola kursus, materi, tugas, kuis, diskusi, dan buku
nilai; siswa mengikuti pembelajaran dan mengumpulkan tugas dari
peramban, tanpa memasang aplikasi.

> [!IMPORTANT]
> GezyKBM masih dalam pengembangan aktif dan tahap pilot terbatas.
> Belum disarankan untuk pemakaian seluruh sekolah sebelum pilot
> selesai.

## Cara berjalan

GezyKBM berjalan native tanpa Docker sebagai satu binary:

- **Aplikasi**: binary Bun tunggal (frontend + backend, port 3000)
- **Database**: MariaDB 10.6+ (VPS tujuan 11.8.6)
- **Berkas**: penyimpanan kompatibel S3 (VaultS3/MinIO) sebagai
  binary native

Panduan pasang, backup, dan upgrade ada di
[`doc/runbook-native-mariadb.md`](doc/runbook-native-mariadb.md).

## Pengembangan

```sh
bun install
# siapkan MariaDB + VaultS3/MinIO, salin apps/paideia/.env.example
cd apps/paideia
bun run build   # menghasilkan dist/paideia-linux-x64
```

Tes backend (per file, melawan MariaDB):

```sh
cd apps/paideia
bun test --timeout 300000 ../../packages/paideia-backend/src/internal/course-category-management.test.ts
```

## Asal-usul dan lisensi

GezyKBM adalah fork dari [Paideia LMS](https://github.com/paideia-lms/paideia)
oleh tim Paideia LMS, dengan perubahan utama: database MariaDB
(menggantikan PostgreSQL, lewat adapter
[gezyt/gezykbm-payload](https://github.com/gezyt/gezykbm-payload)),
antarmuka Bahasa Indonesia, dan identitas GezyKBM.

Lisensi tetap **AGPL-3.0**, sama seperti proyek asalnya. Atribusi
kepada Paideia LMS dipertahankan; kode sumber versi yang dijalankan
sebagai layanan jaringan tersedia di repo ini.
