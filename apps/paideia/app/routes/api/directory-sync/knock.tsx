import {
	checkAndAutoSync,
	verifyKnockSignature,
} from "@paideia/paideia-backend";
import { globalContextKey } from "server/contexts/global-context";
import type { Route } from "./+types/knock";

/**
 * Ketukan (webhook) Directory dari GezyLogin: pusat memberi tahu ada
 * perubahan data master, GezyKBM mengecek versi lalu menyinkronkan
 * bila perlu. Route API di luar layout — tidak ada user context,
 * payload dan env diambil dari global context.
 *
 * Hanya POST. Badan mentah diverifikasi dengan HMAC-SHA256
 * (header x-gezy-signature, secret GEZYLOGIN_WEBHOOK_SECRET);
 * secret kosong berarti ketukan tidak diautentikasi. Pengecekan
 * berjalan di latar agar pusat tidak menunggu sinkronisasi selesai.
 */
export async function action({ request, context }: Route.ActionArgs) {
	if (request.method !== "POST") {
		return Response.json(
			{ ok: false, error: "Method not allowed" },
			{ status: 405 },
		);
	}

	const { payload, envVars } = context.get(globalContextKey);
	const rawBody = await request.text();

	const sah = await verifyKnockSignature(
		rawBody,
		request.headers.get("x-gezy-signature"),
		envVars.GEZYLOGIN_WEBHOOK_SECRET.value ?? "",
	);
	if (!sah) {
		return Response.json(
			{ ok: false, error: "Tanda tangan ketukan tidak sah" },
			{ status: 401 },
		);
	}

	// Jangan ditunggu: sinkronisasi bisa lama, pusat cukup tahu
	// ketukannya diterima. Kegagalan dicatat di log + keadaan
	// sinkronisasi oleh checkAndAutoSync sendiri.
	checkAndAutoSync({ payload, trigger: "ketukan" }).catch((error) => {
		console.error(
			"[GezyKBM] Sinkronisasi otomatis Directory (ketukan) gagal:",
			error,
		);
	});

	return Response.json({ ok: true }, { status: 202 });
}
