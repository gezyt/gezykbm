# Login SSO GezyLogin untuk GezyKBM

GezyKBM bisa dimasuki dengan satu akun GezyLogin yang sama dengan
GezyTeach dan GezyCBT (OAuth2 Authorization Code + PKCE S256). Login
lama lewat email + kata sandi **tetap jalan** sebagai cadangan — SSO
adalah tombol "Masuk dengan GezyLogin" di halaman masuk dan kartu
portal GezyLogin.

- **GezyLogin (IdP):** `https://sso.pakgun.web.id`
- **Klien di GezyLogin:** `client_id=gezykbmlms`
- **redirect_uri terdaftar:** `https://lms.smpn1punggur.web.id/auth/callback`
  (harus sama persis — beda satu huruf pun ditolak)
- **Peran yang diizinkan:** `admin`, `superadmin`, `guru`, `murid`.
  Peran lain (mis. `ortu`) ditolak dengan pesan di halaman masuk.

## Alur

```
Portal GezyLogin --klik kartu--> GET /api/v1/auth/sso/start
  (buat state + PKCE S256, simpan di cookie bertanda tangan 10 menit)
  --> GET https://sso.pakgun.web.id/oauth/authorize?...&code_challenge_method=S256
  --> login GezyLogin (bila belum) --> halaman persetujuan
  --> GET /auth/callback?code=...&state=...
  (verifikasi state sekali pakai, tukar code di POST /oauth/token,
   panggil GET /oauth/userinfo, cocokkan/buat pengguna,
   pasang cookie sesi gezykbm-sso 12 jam)
  --> redirect / (dasbor)
```

Sesi lokal GezyKBM adalah cookie `gezykbm-sso` berisi JWT HS256
bertanda tangan `PAYLOAD_SECRET`, dikenali strategi autentikasi
Payload `gezylogin-sso` di koleksi users. Keluar (logout) menghapus
cookie itu bersama cookie login Payload.

## Konfigurasi (env)

```env
GEZYLOGIN_BASE_URL=https://sso.pakgun.web.id
GEZYLOGIN_CLIENT_ID=gezykbmlms
GEZYLOGIN_CLIENT_SECRET=
GEZYKBM_PUBLIC_URL=https://lms.smpn1punggur.web.id
```

`GEZYKBM_PUBLIC_URL` dipakai membangun `redirect_uri`, jadi harus
sama dengan alamat publik GezyKBM dan yang didaftarkan di GezyLogin.
`GEZYLOGIN_CLIENT_SECRET` dikosongkan selama klien bertipe public
(PKCE saja). Bila nanti GezyKBM dijadikan klien **confidential**
untuk memakai Directory API (sinkronisasi data master), isi secret
dari Panel Admin GezyLogin di env ini — penukaran authorization code
akan ikut mengirimkannya, seperti pola GezyTeach/GezyCBT. Mengubah
jenis klien tanpa mengisi secret membuat login SSO gagal
`invalid_client`.

## Pemetaan pengguna & peran

- **Pengguna** dicocokkan lewat `gezyUsername` (username GezyLogin:
  NIP untuk guru, NISN untuk murid), lalu lewat `directoryUserId`
  (klaim `sub` GezyLogin).
- **Pembuatan akun otomatis (JIT provisioning):** bila belum ada,
  akun dibuat saat login SSO pertama — nama dari GezyLogin, peran
  hasil pemetaan, email penanda `<username>@sso.gezykbm.invalid`,
  kata sandi acak tak tertebak sehingga akun JIT tidak bisa masuk
  lewat form email sampai admin menetapkan kata sandi. Akun langsung
  terverifikasi (`_verified`).
- **Peran:** `superadmin`/`admin` → `admin`; `guru` → `instructor`;
  `murid` → `student`; peran lain ditolak. Peran diperbarui mengikuti
  GezyLogin setiap login SSO.
- **Nama/email lokal tidak ditimpa** dari userinfo; hanya peran dan
  pengisian `gezyUsername`/`directoryUserId` yang masih kosong.

## Pendaftaran klien di Panel Admin GezyLogin

Superadmin mendaftarkan klien baru di Panel Admin → Klien Aplikasi:

- `client_id`: `gezykbmlms`
- `redirect_uri`: `https://lms.smpn1punggur.web.id/auth/callback`
- `allowed_roles`: `admin`, `superadmin`, `guru`, `murid`
- `sso_start_url`: `https://lms.smpn1punggur.web.id/api/v1/auth/sso/start`
- `sso_ready`: biarkan `0` dulu; aktifkan (`1`) **hanya sesudah uji
  live lolos** (login guru, murid, dan admin sampai dasbor, termasuk
  akun yang belum ada di GezyKBM harus dibuat otomatis). Kartu yang
  menaut ke `sso_start_url` padahal endpoint belum jalan membuat
  pengguna mentok di halaman error.

## File terkait

- `packages/paideia-backend/src/internal/sso-gezylogin.ts` — PKCE,
  state cookie, tukar code, userinfo, pemetaan peran, JIT, token
  sesi, strategi autentikasi Payload
- `packages/paideia-backend/src/internal/sso-gezylogin.test.ts` —
  tes fungsi murni
- `apps/paideia/app/routes/api/v1/auth/sso/start.tsx` —
  `GET /api/v1/auth/sso/start`
- `apps/paideia/app/routes/auth/callback.tsx` — `GET /auth/callback`
- `apps/paideia/app/routes/login.tsx` — tombol Masuk dengan GezyLogin
- Migrasi `20261217_085538_sso_gezylogin` — kolom `gezy_username`
  (unik) dan `directory_user_id` di tabel users
