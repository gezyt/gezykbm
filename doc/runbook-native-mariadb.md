# Runbook: GezyKBM native + MariaDB (tanpa Docker)

GezyKBM berjalan sebagai satu binary Bun, dengan MariaDB untuk data
dan penyimpanan kompatibel S3 (VaultS3/MinIO) untuk berkas. Dokumen
ini untuk pemasangan di VPS Linux.

## Kebutuhan

- MariaDB 10.6+ (teruji 10.11; VPS tujuan 11.8.6, adapter teruji upstream 11.4),
  database `utf8mb4` / `utf8mb4_unicode_ci`, user dan database
  khusus GezyKBM (jangan berbagi dengan GezyLogin).
- VaultS3 atau MinIO sebagai binary native, satu bucket khusus.
- Reverse proxy (nginx/Caddy) dengan HTTPS di depan port 3000.

## Variabel lingkungan

Lihat `apps/paideia/.env.example`. Yang wajib:

- `DATABASE_URL=mysql://<user>:<password>@127.0.0.1:3306/<db>`
- `S3_URL`, `S3_ENDPOINT_URL`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`,
  `S3_BUCKET`, `S3_REGION`
- `PAYLOAD_SECRET` acak panjang, jangan diganti setelah produksi.

## Pasang

1. Buat database dan user MariaDB khusus.
2. Buat bucket di VaultS3/MinIO.
3. Salin binary `paideia-linux-x64` ke VPS, buat file env
   (izin 600), jalankan sebagai service systemd.
4. Migrasi berjalan otomatis saat server start. Periksa log
   sampai muncul `Paideia backend is running`.
5. Buka `/registration` untuk membuat admin pertama, lalu tutup
   pendaftaran publik bila perlu.

## Backup

Backup wajib dua bagian, database dan bucket, pada waktu yang sama:

```sh
mariadb-dump --single-transaction --routines gezykbm_db > gezykbm-$(date +%F).sql
tar -czf bucket-$(date +%F).tar.gz -C /path/vault/data gezykbm-bucket
```

Uji pulih secara berkala: buat database kosong, impor dump,
arahkan `DATABASE_URL` ke database hasil pulih, jalankan binary,
login admin, periksa kursus dan berkas media.

Catatan: DDL MariaDB melakukan implicit commit, migrasi yang gagal
tidak bisa rollback penuh. Selalu backup sebelum upgrade/migrasi.

## Upgrade

1. Backup database + bucket.
2. Ganti binary, restart service, pantau log migrasi.
3. Smoke test: login, dashboard, buka kursus, unduh media.
4. Bila gagal: kembalikan binary lama dan pulihkan backup.

Versi Payload (3.90.2) dan payload-db-mysql (0.1.0) di-pin persis.
Jangan naikkan salah satu tanpa menguji pasangan versinya; adapter
memuat patch lokal di `patches/payload-db-mysql@0.1.0.patch`
(antrean updateReturning per transaksi, perbaikan savepoint sp1).
