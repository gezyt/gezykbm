/**
 * Pilihan tema gelap/terang dari ikon pengalih di header.
 * Disimpan di cookie agar pengunjung belum login pun pilihannya
 * bertahan antar kunjungan. Field theme akun di database tidak
 * diubah; cookie ini hanya menang di tampilan peramban ini.
 */
export const THEME_COOKIE = "gezykbm-theme";

export type ThemeChoice = "light" | "dark";

/** Baca pilihan tema dari header Cookie; null bila belum memilih. */
export function readThemeCookie(headers: Headers): ThemeChoice | null {
	const cookie = headers.get("cookie");
	if (!cookie) return null;
	for (const part of cookie.split(";")) {
		const [name, ...rest] = part.trim().split("=");
		if (name === THEME_COOKIE) {
			const value = rest.join("=");
			return value === "dark" || value === "light" ? value : null;
		}
	}
	return null;
}

/** Simpan pilihan tema di cookie peramban selama 1 tahun. */
export function writeThemeCookie(theme: ThemeChoice) {
	document.cookie = `${THEME_COOKIE}=${theme}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}
