# Sinkronisasi Directory GezyLogin untuk GezyKBM

Data master sekolah disalin **satu arah** dari Directory GezyLogin ke
GezyKBM, mengikuti pola GezyTeach/GezyCBT yang sudah terbukti: pusat
menang, GezyKBM tidak pernah menulis balik ke Directory. Halaman
pengelolaannya ada di **Admin → Server → Sinkronisasi Directory
GezyLogin** (`/admin/sinkronisasi`, hanya admin).

Login SSO sendiri didokumentasikan di
[docs/sso-gezylogin.md](sso-gezylogin.md); dokumen ini khusus
sinkronisasi data masternya.

## Pemetaan data

Periode yang disinkronkan adalah periode aktif di GezyLogin.

| Data pusat (Directory) | Di GezyKBM | Kunci pencocokan |
| --- | --- | --- |
| Mata pelajaran | `course-categories` dengan `directoryCode` = kode mapel pusat | `directoryCode` |
| Kelas | Koleksi benih `directory-classes` (kode, nama, periode, status) | ID kelas Directory |
| Guru | `users` berperan `instructor` (admin/superadmin pusat menjadi `admin`) | `sub` → `directoryUserId`, lalu NIP → `gezyUsername` |
| Murid | `users` berperan `student` | `sub` → `directoryUserId`, lalu NIS/NISN → `gezyUsername` |
| Enrolmen kelas murid | `directoryClassCode` pada murid yang bersangkutan | `sub` murid |
| Penugasan guru | Koleksi benih `directory-teacher-assignments` (guru, kode mapel, kode kelas, periode) | ID penugasan Directory |

Catatan pemetaan:

- Kelas dan penugasan disimpan sebagai **benih pengelompokan**, bukan
  kursus. Kursus tetap dibuat dan dikelola guru/admin di GezyKBM;
  benih ini yang nanti dipakai mengaitkan kursus ke kelas/mapel pusat.
- Akun guru/murid yang belum ada dibuat otomatis dengan kata sandi
  acak tak tertebak dan email penanda `<username>@sso.gezykbm.invalid`
  bila pusat tidak memberi email — masuknya lewat GezyLogin sampai
  admin menetapkan kata sandi lokal.
- Pengguna lama: peran mengikuti pusat dan penanda
  `gezyUsername`/`directoryUserId` yang masih kosong diisi, tetapi
  **nama dan email lokal tidak ditimpa** (kecuali email penanda diganti
  email asli dari pusat).
- Pengguna yang nonaktif di pusat tidak dibuat baru; yang sudah ada
  hanya ditandai `directoryStatus: nonaktif`. Peran pusat yang tidak
  dikenal GezyKBM (mis. `ortu`) dilewati.
- Penugasan periode aktif yang hilang dari pusat dihapus dari benih
  GezyKBM; enrolmen yang hilang mengosongkan `directoryClassCode`
  muridnya. Tidak ada pengguna yang dihapus oleh sinkronisasi.

## Yang tidak disentuh

Kursus dan isinya, enrollment kursus, nilai, pengumpulan tugas,
media, kata sandi pengguna lama, dan sesi login. Sinkronisasi hanya
mengurus data master pada tabel di atas, ditambah riwayat
(`directory-sync-runs`) dan keadaan otomatis
(`directory-sync-state`) untuk halaman admin.

## Cara kerja: simulasi dulu

1. Buka halaman Sinkronisasi Directory dan periksa status
   **Kredensial Directory** — harus "Terkonfigurasi" (lihat
   provisioning di bawah bila belum).
2. Klik **Simulasi**. Data pusat diambil dan dihitung persis seperti
   sinkronisasi sungguhan, tetapi **tidak ada tulisan apa pun**
   (termasuk riwayat dan keadaan). Hasilnya laporan hitungan per
   entitas (dibuat/diperbarui/dilewati/gagal) beserta daftar error.
3. Bila hitungannya masuk akal, klik **Sinkronisasi Sekarang**.
   Laporan yang sama ditampilkan, dan jalannya dicatat di riwayat
   halaman itu (pemicu, mode, status, waktu, pesan).

Batas v1 yang perlu diketahui: sinkronisasi penuh berjalan **sinkron
di dalam request** tombol itu — halaman menunggu sampai selesai.
Profil guru diambil satu per satu dari pusat (paralel terbatas), jadi
dengan ratusan guru prosesnya bisa memakan waktu cukup lama. Jalankan
di luar jam sibuk dan jangan tutup halaman sebelum laporan muncul.
Maksimal satu sinkronisasi berjalan pada satu waktu; percobaan kedua
ditolak dengan pesan "Sinkronisasi sedang berjalan".

## Provisioning: menjadikan klien confidential

Directory API memakai token `client_credentials`, jadi klien
`gezykbmlms` harus bertipe **confidential** dan GezyKBM harus memegang
secret-nya. Panel Admin GezyLogin tidak bisa membuat secret untuk
klien yang masih public, jadi urutannya tidak bisa dibalik dan ada
jendela singkat login SSO gagal di tengahnya — kerjakan di luar jam
sibuk dengan env sudah disiapkan:

1. Di Panel Admin GezyLogin, ubah klien `gezykbmlms` menjadi
   **confidential**. Sejak detik ini penukaran code SSO wajib
   menyertakan `client_secret`; selama env GezyKBM belum terisi,
   login SSO gagal `invalid_client` (login email + kata sandi lokal
   tetap jalan).
2. **Rotasi/buat secret** klien itu di Panel Admin dan salin nilainya.
3. Isi `GEZYLOGIN_CLIENT_SECRET` di env server GezyKBM dengan nilai
   itu. Kode SSO GezyKBM sudah mengirim secret ini pada penukaran
   code bila terkonfigurasi, jadi tidak ada perubahan kode yang
   dibutuhkan — dampak SSO-nya sudah ditangani.
4. **Restart** aplikasi GezyKBM agar env baru terbaca.
5. Uji login SSO satu akun guru sampai dasbor, lalu buka halaman
   Sinkronisasi Directory: status kredensial harus "Terkonfigurasi",
   dan jalankan Simulasi sebagai bukti token Directory diterima.

Izin **`directory_write` tetap dimatikan** untuk klien ini:
GezyKBM hanya membaca Directory (`directory:read`) dan melaporkan
status sinkronisasi; ia tidak menulis data master ke pusat.

## Sinkronisasi otomatis

Sesudah sinkronisasi manual awal berhasil, data master bisa mengikuti
pusat sendiri lewat tiga pemicu:

- **Ketukan pusat (webhook):** GezyLogin mengirim `POST
  /api/directory-sync/knock` setiap data master berubah. Badan
  mentahnya diverifikasi HMAC-SHA256 dengan
  `GEZYLOGIN_WEBHOOK_SECRET` (header `x-gezy-signature`, awalan
  `sha256=` diterima); tanda tangan salah dibalas `401`. Ketukan sah
  dibalas `202` segera dan pengecekan berjalan di latar.
- **Cek berkala:** penjadwal di server mengecek versi Directory tiap
  **15 menit** (cek pertama 45 detik sesudah server mulai).
- **Paksa harian:** pukul **01.00 WIB** sinkronisasi dijalankan penuh
  walaupun versi pusat tidak berubah, sebagai jaring pengaman.

Aturan mainnya:

- **Gerbang manual awal:** otomatis tidak berjalan sebelum ada satu
  sinkronisasi manual penuh yang tidak gagal dari halaman admin.
  Sampai gerbang itu lewat, keadaannya "menunggu" di halaman admin.
- **Saklar Otomatis/Manual** di halaman admin mematikan/menyalakan
  penerapan otomatis tanpa mengubah env. Bawaannya menyala.
- Versi lokal hanya maju bila sinkronisasi berhasil penuh; kegagalan
  sebagian dicoba lagi pada cek berikut. Ada jeda minimum 30 detik
  antar sinkronisasi otomatis agar ketukan beruntun tidak membebani
  pusat.
- Hasil tiap cek/sinkronisasi otomatis **dilaporkan ke pusat**
  (`POST /api/directory/sync-status`: versi, status, baris gagal,
  pesan, durasi, pemicu) secara best-effort — kegagalan melapor tidak
  menggagalkan sinkronisasi.
- `GEZYLOGIN_AUTO_SYNC=0` di env mematikan seluruh otomatis
  (penjadwal dan ketukan) dari sisi server, apa pun saklar di halaman
  admin. Sinkronisasi manual tetap bisa. Halaman admin menampilkan
  peringatan bila env ini mati.

Keadaan otomatis (status, versi terakhir/pusat, cek/sinkron terakhir,
baris gagal, pesan, pemicu terakhir) dan riwayat sinkronisasi
terakhir selalu bisa dilihat di halaman Sinkronisasi Directory.

## Env baru

```env
# Secret klien confidential GezyKBM dari Panel Admin GezyLogin.
# Kosong = Directory belum terkonfigurasi dan SSO berjalan PKCE saja
# (hanya sah selama klien masih public).
GEZYLOGIN_CLIENT_SECRET=

# Secret HMAC ketukan Directory dari GezyLogin. Kosong = ketukan
# tidak diautentikasi (siapa pun yang tahu URL bisa memicu cek versi;
# sinkronisasinya sendiri tetap butuh token Directory yang sah).
GEZYLOGIN_WEBHOOK_SECRET=

# 1 = sinkronisasi otomatis menyala (bawaan), 0 = mati total.
GEZYLOGIN_AUTO_SYNC=1

# Batas waktu tiap request ke GezyLogin, milidetik (bawaan 15000).
GEZYLOGIN_FETCH_TIMEOUT_MS=15000
```

Env SSO yang sudah ada (`GEZYLOGIN_BASE_URL`, `GEZYLOGIN_CLIENT_ID`,
`GEZYKBM_PUBLIC_URL`) tidak berubah; lihat
[docs/sso-gezylogin.md](sso-gezylogin.md).

## File terkait

- `packages/paideia-backend/src/internal/directory-sync.ts` — mesin
  sinkronisasi, cek versi/otomatis, verifikasi ketukan, penjadwal
- `packages/paideia-backend/src/collections/directory.ts` — koleksi
  benih kelas/penugasan, riwayat, dan keadaan sinkronisasi
- `apps/paideia/app/routes/admin/sinkronisasi.tsx` — halaman admin
- `apps/paideia/app/routes/api/directory-sync/knock.tsx` — endpoint
  ketukan pusat
- `apps/paideia/server/index.ts` — penjadwal otomatis dimulai sesudah
  migrasi dan server siap
