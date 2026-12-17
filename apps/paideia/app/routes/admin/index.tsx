import { Badge, Box, Stack, Title } from "@mantine/core";
import { DefaultErrorBoundary } from "app/components/default-error-boundary";
import { parseAsStringEnum } from "nuqs/server";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { href, Link } from "react-router";
import type { Route } from "./+types/index";

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	return <DefaultErrorBoundary error={error} />;
}

interface AdminItem {
	title: string;
	href?: string;
}

interface AdminSection {
	title: string;
	items: AdminItem[];
}

interface AdminTab {
	title: string;
	sections: { [key: string]: AdminSection };
}

const adminTabs = {
	general: {
		title: "Umum",
		sections: {
			general: {
				title: "Umum",
				items: [
					{ title: "Notifikasi" },
					{ title: "Pendaftaran", href: href("/admin/registration") },
					{ title: "Pengaturan umpan balik" },
					{ title: "Fitur lanjutan" },
					{ title: "Preset admin situs" },
				],
			},
			ai: {
				title: "AI",
				items: [{ title: "Penyedia AI" }, { title: "Penempatan AI" }],
			},
			analytics: {
				title: "Analitik",
				items: [
					{ title: "Informasi situs" },
					{ title: "Pengaturan analitik", href: href("/admin/analytics") },
					{ title: "Model analitik" },
				],
			},
			hsp: {
				title: "HSP",
				items: [
					{ title: "Ringkasan HSP" },
					{ title: "Kelola jenis konten HSP" },
					{ title: "Pengaturan HSP" },
				],
			},
			licence: {
				title: "Lisensi",
				items: [
					{ title: "Pengaturan lisensi" },
					{ title: "Pengelola lisensi" },
				],
			},
			location: {
				title: "Lokasi",
				items: [{ title: "Pengaturan lokasi" }],
			},
			language: {
				title: "Bahasa",
				items: [
					{ title: "Pengaturan bahasa" },
					{ title: "Kustomisasi bahasa" },
					{ title: "Paket bahasa" },
				],
			},
			messaging: {
				title: "Perpesanan",
				items: [
					{ title: "Pengaturan perpesanan" },
					{ title: "Pengaturan notifikasi" },
				],
			},
			payments: {
				title: "Pembayaran",
				items: [{ title: "Akun pembayaran" }],
			},
			security: {
				title: "Keamanan",
				items: [
					{ title: "Pemblokir IP" },
					{
						title: "Pengaturan keamanan situs",
						href: href("/admin/sitepolicies"),
					},
					{ title: "Keamanan HTTP" },
					{ title: "Notifikasi" },
				],
			},
			site_home: {
				title: "Beranda situs",
				items: [{ title: "Pengaturan beranda situs" }],
			},
			mobile_app: {
				title: "Aplikasi seluler",
				items: [
					{ title: "Pengaturan seluler" },
					{ title: "Langganan aplikasi seluler" },
					{ title: "Autentikasi seluler" },
					{ title: "Tampilan seluler" },
					{ title: "Fitur seluler" },
				],
			},
		},
	},
	users: {
		title: "Pengguna",
		sections: {
			users: {
				title: "Pengguna",
				items: [
					{ title: "Lihat daftar pengguna", href: href("/admin/users") },
					{ title: "Tindakan pengguna massal" },
					{ title: "Tambah pengguna baru" },
					{ title: "Pengelolaan pengguna" },
					{ title: "Preferensi bawaan pengguna" },
					{ title: "Bidang profil pengguna" },
				],
			},
			accounts: {
				title: "Akun",
				items: [
					{ title: "Kohort" },
					{ title: "Bidang khusus kohort" },
					{ title: "Gabungkan akun pengguna" },
					{ title: "Log penggabungan akun pengguna" },
					{ title: "Unggah pengguna" },
					{ title: "Unggah foto pengguna" },
				],
			},
			permissions: {
				title: "Izin",
				items: [
					{ title: "Kebijakan pengguna" },
					{ title: "Administrator situs" },
					{ title: "Tentukan peran" },
					{ title: "Tetapkan peran sistem" },
					{ title: "Periksa izin sistem" },
					{ title: "Ringkasan kemampuan" },
					{ title: "Tetapkan peran pengguna ke kohort" },
					{ title: "Penetapan peran yang tidak didukung" },
				],
			},
			privacy: {
				title: "Privasi dan kebijakan",
				items: [
					{ title: "Pengaturan privasi" },
					{ title: "Pengaturan kebijakan" },
					{ title: "Permintaan data" },
					{ title: "Registri data" },
					{ title: "Penghapusan data" },
					{ title: "Registri privasi plugin" },
				],
			},
		},
	},
	courses: {
		title: "Kursus",
		sections: {
			courses: {
				title: "Kursus",
				items: [
					{
						title: "Kelola kursus",
						href: href("/admin/courses"),
					},
					{
						title: "Kelola kategori",
						href: href("/admin/categories"),
					},
					{ title: "Tambah kategori", href: href("/admin/category/new") },
					{ title: "Tambah kursus baru", href: href("/admin/course/new") },
					{ title: "Pulihkan kursus" },
					{ title: "Unduh konten kursus" },
					{ title: "Permintaan kursus" },
					{ title: "Unggah kursus" },
				],
			},
			default_settings: {
				title: "Pengaturan bawaan",
				items: [
					{ title: "Pengaturan bawaan kursus" },
					{ title: "Penyelesaian aktivitas bawaan" },
					{ title: "Bidang khusus kursus" },
				],
			},
			groups: {
				title: "Kelompok",
				items: [
					{ title: "Bidang khusus kelompok" },
					{ title: "Bidang khusus pengelompokan" },
				],
			},
			activity_chooser: {
				title: "Pemilih aktivitas",
				items: [
					{ title: "Pengaturan pemilih aktivitas" },
					{ title: "Aktivitas yang direkomendasikan" },
				],
			},
			backups: {
				title: "Cadangan",
				items: [
					{ title: "Bawaan cadangan umum" },
					{ title: "Bawaan impor umum" },
					{ title: "Pengaturan cadangan otomatis" },
					{ title: "Bawaan pemulihan umum" },
					{ title: "Cadangan/pemulihan asinkron" },
				],
			},
		},
	},
	grades: {
		title: "Nilai",
		sections: {
			grades: {
				title: "Nilai",
				items: [
					{ title: "Pengaturan umum" },
					{ title: "Pengaturan kategori nilai" },
					{ title: "Pengaturan item nilai" },
					{ title: "Skala" },
					{ title: "Hasil belajar" },
					{ title: "Huruf" },
				],
			},
			report_settings: {
				title: "Pengaturan laporan",
				items: [
					{ title: "Laporan penilai" },
					{ title: "Riwayat nilai" },
					{ title: "Laporan ringkasan" },
					{ title: "Laporan pengguna" },
				],
			},
		},
	},
	plugins: {
		title: "Plugin",
		sections: {
			activity_modules: {
				title: "Modul aktivitas",
				items: [
					{ title: "Kelola aktivitas" },
					{ title: "Pengaturan pemilih aktivitas" },
					{ title: "Penyelesaian aktivitas" },
					{ title: "Blok hasil aktivitas" },
				],
			},
			admin_tools: {
				title: "Alat admin",
				items: [
					{ title: "Kelola alat admin" },
					{ title: "Administrasi situs" },
					{ title: "Kontak dukungan" },
					{ title: "Skrip CLI" },
				],
			},
			antivirus: {
				title: "Antivirus",
				items: [
					{ title: "Kelola plugin antivirus" },
					{ title: "ClamAV" },
					{ title: "Pemindaian virus" },
				],
			},
			authentication: {
				title: "Autentikasi",
				items: [
					{ title: "Kelola autentikasi" },
					{ title: "Akun manual" },
					{ title: "Layanan OAuth 2" },
					{ title: "Server CAS (SSO)" },
				],
			},
			availability: {
				title: "Pembatasan ketersediaan",
				items: [
					{ title: "Kelola pembatasan" },
					{ title: "Tanggal" },
					{ title: "Nilai" },
					{ title: "Kelompok" },
				],
			},
			blocks: {
				title: "Blok",
				items: [
					{ title: "Kelola blok" },
					{ title: "Hasil aktivitas" },
					{ title: "Komentar" },
					{ title: "Ringkasan kursus" },
				],
			},
			caching: {
				title: "Cache",
				items: [
					{ title: "Penyimpanan cache" },
					{ title: "Penggunaan cache" },
					{ title: "Cache permintaan" },
					{ title: "Cache sesi" },
				],
			},
			content_bank: {
				title: "Bank konten",
				items: [
					{ title: "Kelola bank konten" },
					{ title: "Jenis konten" },
					{ title: "H5P" },
				],
			},
			course_formats: {
				title: "Format kursus",
				items: [
					{ title: "Format topik" },
					{ title: "Format mingguan" },
					{ title: "Format aktivitas tunggal" },
				],
			},
			custom_fields: {
				title: "Bidang khusus",
				items: [
					{ title: "Kelola bidang khusus" },
					{ title: "Bidang khusus kursus" },
					{ title: "Bidang khusus pengguna" },
				],
			},
			data_formats: {
				title: "Format data",
				items: [
					{ title: "Kelola format data" },
					{ title: "Lembar kerja Excel" },
					{ title: "CSV" },
				],
			},
			document_converters: {
				title: "Pengonversi dokumen",
				items: [
					{ title: "Kelola pengonversi" },
					{ title: "LibreOffice" },
					{ title: "Google Drive" },
				],
			},
			enrolment: {
				title: "Pendaftaran",
				items: [
					{ title: "Kelola plugin pendaftaran" },
					{ title: "Pendaftaran mandiri" },
					{ title: "Pendaftaran manual" },
					{ title: "Sinkronisasi kohort" },
				],
			},
			filters: {
				title: "Filter",
				items: [
					{ title: "Kelola filter" },
					{ title: "Pembersihan konten" },
					{ title: "Perlindungan email" },
					{ title: "URL ke tautan" },
				],
			},
			local_plugins: {
				title: "Plugin lokal",
				items: [
					{ title: "Kelola plugin lokal" },
					{ title: "Plugin lokal khusus" },
				],
			},
			logging: {
				title: "Pencatatan log",
				items: [
					{ title: "Kelola penyimpanan log" },
					{ title: "Log standar" },
					{ title: "Log basis data eksternal" },
				],
			},
			ml: {
				title: "Pengaturan backend pembelajaran mesin",
				items: [{ title: "Backend ML Python" }],
			},
			media: {
				title: "Pemutar media",
				items: [{ title: "Pemutar VideoJS" }, { title: "Pemutar audio" }],
			},
			payment: {
				title: "Gerbang pembayaran",
				items: [
					{ title: "Kelola gerbang pembayaran" },
					{ title: "PayPal" },
					{ title: "Stripe" },
				],
			},
			qbank: {
				title: "Plugin bank soal",
				items: [{ title: "Kelola bank soal" }, { title: "Pratinjau soal" }],
			},
			qbehaviour: {
				title: "Perilaku soal",
				items: [
					{ title: "Umpan balik tertunda" },
					{ title: "Interaktif dengan beberapa percobaan" },
					{ title: "Umpan balik langsung" },
				],
			},
			qtype: {
				title: "Jenis soal",
				items: [
					{ title: "Kelola jenis soal" },
					{ title: "Terhitung" },
					{ title: "Esai" },
					{ title: "Pilihan ganda" },
				],
			},
			reports: {
				title: "Laporan",
				items: [
					{ title: "Kelola laporan" },
					{ title: "Laporan kursus" },
					{ title: "Laporan pengguna" },
				],
			},
			repositories: {
				title: "Repositori",
				items: [
					{ title: "Kelola repositori" },
					{ title: "Bank konten" },
					{ title: "Sistem berkas" },
					{ title: "Berkas terbaru" },
				],
			},
			search: {
				title: "Cari",
				items: [{ title: "Kelola pencarian global" }, { title: "Solr" }],
			},
			sms: {
				title: "SMS",
				items: [{ title: "Manage SMS gateways" }],
			},
			editors: {
				title: "Editor teks",
				items: [
					{ title: "Kelola editor" },
					{ title: "Editor Atto" },
					{ title: "Editor TinyMCE" },
					{ title: "Area teks biasa" },
				],
			},
		},
	},
	appearance: {
		title: "Tampilan",
		sections: {
			appearance: {
				title: "Tampilan",
				items: [
					{ title: "Logo", href: href("/admin/appearance/logo") },
					{ title: "Warna kartu kursus" },
					{ title: "Kalender" },
					{ title: "Blog" },
					{ title: "Navigasi" },
					{ title: "Pengaturan HTML" },
					{ title: "Dokumentasi Paideia" },
					{ title: "Halaman Dasbor bawaan" },
					{ title: "Halaman profil bawaan" },
					{ title: "Kursus" },
					{ title: "Kelola tag" },
					{ title: "HTML tambahan" },
					{ title: "CSS tambahan", href: href("/admin/appearance") },
					{ title: "Pengaturan tema", href: href("/admin/appearance/theme") },
					{ title: "Templat" },
					{ title: "Pengaturan tema lanjutan" },
					{ title: "Tema" },
					{ title: "Panduan pengguna" },
				],
			},
		},
	},
	server: {
		title: "Server",
		sections: {
			server: {
				title: "Server",
				items: [
					{ title: "Informasi sistem", href: href("/admin/system") },
					{ title: "Jalur sistem" },
					{ title: "Kontak dukungan" },
					{ title: "Penanganan sesi" },
					{ title: "Statistik" },
					{ title: "HTTP" },
					{ title: "Mode pemeliharaan" },
					{ title: "Pembersihan" },
					{ title: "Lingkungan" },
					{ title: "Kinerja" },
					{ title: "Notifikasi pembaruan" },
					{ title: "Email uji", href: href("/admin/test-email") },
					{ title: "Dependensi CLI", href: href("/admin/dependencies") },
					{ title: "Pekerjaan cron", href: href("/admin/cron-jobs") },
					{
						title: "Mode pemeliharaan",
						href: href("/admin/maintenance"),
					},
					{ title: "Pengelolaan media", href: href("/admin/media") },
					{
						title: "Sinkronisasi Directory GezyLogin",
						href: href("/admin/sinkronisasi"),
					},
				],
			},
			file_redaction: {
				title: "Redaksi berkas",
				items: [{ title: "Penghapus EXIF" }],
			},
			tasks: {
				title: "Tugas",
				items: [
					{ title: "Pemrosesan tugas" },
					{ title: "Konfigurasi log tugas" },
					{ title: "Log tugas" },
					{ title: "Tugas terjadwal", href: href("/admin/scheduled-tasks") },
					{ title: "Tugas ad hoc" },
					{ title: "Tugas yang sedang berjalan" },
				],
			},
			email: {
				title: "Email",
				items: [
					{ title: "Konfigurasi email keluar" },
					{ title: "Konfigurasi email masuk" },
					{ title: "Penangan pesan" },
				],
			},
			web_services: {
				title: "Layanan web",
				items: [
					{ title: "Ringkasan" },
					{ title: "Dokumentasi API" },
					{ title: "Layanan eksternal" },
					{ title: "Kelola protokol" },
					{ title: "Kelola token" },
				],
			},
		},
	},
	reports: {
		title: "Laporan",
		sections: {
			reports: {
				title: "Laporan",
				items: [
					{ title: "Komentar" },
					{ title: "Cadangan" },
					{ title: "Tolok ukur" },
					{ title: "Perubahan konfigurasi" },
					{ title: "Ringkasan kursus" },
					{ title: "Ukuran kursus" },
					{ title: "Daftar peristiwa" },
					{ title: "Kegagalan antivirus" },
					{ title: "Wawasan" },
					{ title: "Log" },
					{ title: "Log langsung" },
					{ title: "Ringkasan kinerja" },
					{ title: "Instans soal" },
					{ title: "Pemeriksaan keamanan" },
					{ title: "Statistik" },
					{ title: "Status sistem" },
					{ title: "Penggunaan tema" },
					{ title: "Perangkat aksesibilitas" },
					{ title: "Aturan pemantauan peristiwa" },
					{ title: "Pembersih spam" },
				],
			},
			report_builder: {
				title: "Pembuat laporan",
				items: [
					{ title: "Laporan khusus" },
					{ title: "Pengaturan laporan khusus" },
				],
			},
			mfa: {
				title: "Laporan MFA",
				items: [{ title: "Laporan semua faktor" }],
			},
		},
	},
	development: {
		title: "Pengembangan",
		sections: {
			development: {
				title: "Pengembangan",
				items: [
					{ title: "Penelusuran kesalahan" },
					{ title: "UI API REST Paideia (SwaggerUI)" },
					{ title: "Bersihkan cache" },
					{ title: "Pustaka pihak ketiga" },
					{ title: "Ringkasan hook" },
					{ title: "Pengujian penerimaan" },
					{ title: "Buat kursus uji" },
					{ title: "Pustaka templat" },
				],
			},
			experimental: {
				title: "Eksperimental",
				items: [
					{ title: "Pengaturan eksperimental" },
					{ title: "Migrasi basis data", href: href("/admin/migrations") },
				],
			},
		},
	},
} as const satisfies { [key: string]: AdminTab };

// Define search params
export const loaderSearchParams = {
	tab: parseAsStringEnum(
		Object.keys(adminTabs) as (keyof typeof adminTabs)[],
	).withDefault("general"),
};

export const loader = createRouteLoader({
	searchParams: loaderSearchParams,
})(async ({ searchParams }) => {
	return {
		tabParam: searchParams.tab,
		searchParams,
	};
});

export default function AdminPage({ loaderData }: Route.ComponentProps) {
	const { searchParams } = loaderData;

	const activeTab = searchParams.tab;
	const tabData = adminTabs[activeTab];

	return (
		<Box pt="xl">
			<title>Administrasi Situs | GezyKBM</title>
			<meta
				name="description"
				content="Kelola dan atur instalasi GezyKBM Anda"
			/>
			<meta property="og:title" content="Administrasi Situs | GezyKBM" />
			<meta
				property="og:description"
				content="Kelola dan atur instalasi GezyKBM Anda"
			/>

			{tabData && (
				<Stack gap="lg">
					{Object.entries(tabData.sections).map(
						([sectionKey, section]: [string, AdminSection]) => (
							<Box key={sectionKey}>
								<Title order={2} mb="md">
									{section.title}
								</Title>
								<Stack gap="sm">
									{section.items.map((item) => (
										<Box
											key={item.title}
											p="md"
											style={{
												textDecoration: "none",
												color: "inherit",
												border: "1px solid var(--mantine-color-gray-3)",
												borderRadius: "var(--mantine-radius-sm)",
												cursor: "pointer",
											}}
											component={Link}
											to={item.href ?? "#"}
										>
											<Title order={4} mb="xs">
												{item.title}{" "}
												{!item.href && (
													<Badge color="gray" variant="light">
														Segera hadir
													</Badge>
												)}
											</Title>
										</Box>
									))}
								</Stack>
							</Box>
						),
					)}
				</Stack>
			)}
		</Box>
	);
}
