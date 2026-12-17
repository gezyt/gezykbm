import type {
	ActivityModule,
	Course,
	Enrollment,
	User,
} from "@paideia/paideia-backend";

export const getStatusBadgeColor = (status: Course["status"]) => {
	switch (status) {
		case "published":
			return "green";
		case "draft":
			return "yellow";
		case "archived":
			return "gray";
		default:
			return "gray";
	}
};

export const getStatusLabel = (status: Course["status"]) => {
	switch (status) {
		case "published":
			return "Diterbitkan";
		case "draft":
			return "Draf";
		case "archived":
			return "Diarsipkan";
		default:
			return status;
	}
};

export const getTypeLabel = (type: ActivityModule["type"] | string) => {
	switch (type) {
		case "page":
			return "Halaman";
		case "whiteboard":
			return "Whiteboard";
		case "assignment":
			return "Tugas";
		case "quiz":
			return "Kuis";
		case "discussion":
			return "Diskusi";
		case "file":
			return "Berkas";
		case "category":
			return "Kategori";
		default:
			return type;
	}
};

export const getEnrolmentRoleBadgeColor = (role: Enrollment["role"]) => {
	switch (role) {
		case "student":
			return "blue";
		case "teacher":
			return "green";
		case "ta":
			return "yellow";
		case "manager":
			return "purple";
		default:
			return "gray";
	}
};

export const getRoleLabel = (role: Enrollment["role"]) => {
	switch (role) {
		case "student":
			return "Siswa";
		case "teacher":
			return "Guru";
		case "ta":
			return "Asisten Pengajar";
		case "manager":
			return "Pengelola";
		default:
			return role;
	}
};

export const getEnrollmentStatusBadgeColor = (status: Enrollment["status"]) => {
	switch (status) {
		case "active":
			return "green";
		case "inactive":
			return "gray";
		case "completed":
			return "blue";
		case "dropped":
			return "red";
		default:
			return "gray";
	}
};

export const getEnrollmentStatusLabel = (status: Enrollment["status"]) => {
	switch (status) {
		case "active":
			return "Aktif";
		case "inactive":
			return "Tidak Aktif";
		case "completed":
			return "Selesai";
		case "dropped":
			return "Berhenti";
		default:
			return status;
	}
};

export const getUserRoleBadgeColor = (role: User["role"]) => {
	switch (role) {
		case "admin":
			return "red";
		case "content-manager":
			return "blue";
		case "analytics-viewer":
			return "green";
		default:
			return "gray";
	}
};

export const getUserRoleLabel = (role: User["role"]) => {
	switch (role) {
		case "admin":
			return "Admin";
		case "content-manager":
			return "Pengelola Konten";
		case "analytics-viewer":
			return "Pelihat Analitik";
		case "instructor":
			return "Guru";
		case "student":
			return "Siswa";
		default:
			return "Pengguna";
	}
};

// Label Bahasa Indonesia untuk nilai enum yang ditampilkan langsung.
// Nilai enum yang disimpan/dibandingkan logika tidak berubah.
export const getSubmissionStatusLabel = (status: string) => {
	switch (status) {
		case "draft":
			return "Draf";
		case "submitted":
			return "Terkumpul";
		case "in_progress":
			return "Sedang Dikerjakan";
		case "completed":
			return "Selesai";
		case "graded":
			return "Sudah Dinilai";
		case "returned":
			return "Dikembalikan";
		default:
			return status;
	}
};

export const getPostStatusLabel = (status: string) => {
	switch (status) {
		case "draft":
			return "DRAF";
		case "published":
			return "DITERBITKAN";
		case "hidden":
			return "DISEMBUNYIKAN";
		case "deleted":
			return "DIHAPUS";
		default:
			return status.toUpperCase();
	}
};

export const getSectionStatusLabel = (status: string) => {
	switch (status) {
		case "open":
			return "Terbuka";
		case "in progress":
		case "in_progress":
			return "Berlangsung";
		case "completed":
			return "Selesai";
		case "closed":
			return "Tertutup";
		case "future":
			return "Mendatang";
		default:
			return status;
	}
};

export const getDueItemTypeLabel = (type: string) => {
	switch (type) {
		case "assignment":
			return "Tugas";
		case "quiz":
			return "Kuis";
		case "discussion":
			return "Diskusi";
		case "file":
			return "Berkas";
		case "category":
			return "Kategori";
		default:
			return type;
	}
};

import dayjs from "dayjs";

export const formatSchedule = (course: {
	recurringSchedules?: Array<{
		daysOfWeek?: Array<{ day?: number }>;
		startTime?: string;
		endTime?: string;
	}> | null;
	specificDates?: Array<{
		date?: string | Date;
		startTime?: string;
		endTime?: string;
	}> | null;
}) => {
	const parts: string[] = [];
	const DAY_ABBREVS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

	if (course.recurringSchedules && course.recurringSchedules.length > 0) {
		for (const schedule of course.recurringSchedules) {
			if (schedule.daysOfWeek && schedule.daysOfWeek.length > 0) {
				const days = schedule.daysOfWeek
					.map((d) => (d.day !== undefined ? DAY_ABBREVS[d.day] : ""))
					.filter(Boolean)
					.join(", ");
				parts.push(`${days} ${schedule.startTime}-${schedule.endTime}`);
			}
		}
	}

	if (course.specificDates && course.specificDates.length > 0) {
		for (const date of course.specificDates) {
			if (date.date) {
				const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
			const d = dayjs(date.date);
			const dateStr = `${d.date()} ${BULAN[d.month()]}`;
				parts.push(`${dateStr} ${date.startTime}-${date.endTime}`);
			}
		}
	}

	if (parts.length === 0) return "Tidak ada jadwal";
	return parts.join("; ");
};
