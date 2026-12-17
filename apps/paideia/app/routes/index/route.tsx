import {
	Badge,
	Button,
	Card,
	Container,
	Grid,
	Group,
	Paper,
	Progress,
	SimpleGrid,
	Stack,
	Text,
	ThemeIcon,
	Title,
	useMantineColorScheme,
} from "@mantine/core";
import { getEnrollmentStatusLabel } from "app/utils/course-view-utils";
import { Clock } from "@gfazioli/mantine-clock";
import { MiniCalendar } from "@mantine/dates";
import {
	IconBook,
	IconBooks,
	IconCalendar,
	IconChartBar,
	IconClock,
	IconFileText,
	IconLogin,
	IconMessageCircle,
	IconNotes,
	IconSchool,
	IconUserPlus,
	IconUsers,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { href, Link } from "react-router";
import { formatDateTimeForDisplay } from "app/utils/date-utils";
import { parseAsString } from "nuqs";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import { tryGetRegistrationSettings } from "@paideia/paideia-backend";
import {
	ForbiddenResponse,
	InternalServerErrorResponse,
} from "app/utils/router/responses";
import type { Route } from "./+types/route";
import classes from "../clock-neon-theme.module.css";
import { tryFindNotesByUser } from "@paideia/paideia-backend";
import {
	getTextContentFromHtmlServer,
	getTextContentFromHtmlServerFirstParagraph,
} from "app/utils/html-utils";
import { CalendarWidget } from "./components/calendar-widget";
import { RecentNotesSection } from "./components/recent-notes";
import { GreetingHeader } from "./components/greeting-header";

// Jadwal kursus sudah diformat Bahasa Indonesia di loader
// (mis. "Sen • Rab, 10:00 - 12:00"), tampilkan apa adanya.
export function formatSchedule(schedule: string): string {
	return schedule;
}

export type { Route };

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

export const loaderSearchParams = {
	calendarDate: parseAsString.withDefault(""),
};

const createRouteLoaderWithParams = createRouteLoader({
	searchParams: loaderSearchParams,
});

export const loader = createRouteLoaderWithParams(
	async ({ context, searchParams }) => {
		const { payload, hints, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);
		const timeZone = hints.timeZone;

		if (!userSession?.isAuthenticated) {
			// Pengunjung publik: kursus unggulan adalah kursus asli
			// berstatus terbit, terbaru dulu, maksimal enam. Query
			// overrideAccess dengan field tampilan saja; kegagalan
			// query tidak boleh menjatuhkan halaman depan.
			const featuredCourses = await payload
				.find({
					collection: "courses",
					where: { status: { equals: "published" } },
					sort: "-createdAt",
					limit: 6,
					depth: 1,
					overrideAccess: true,
					req: payloadRequest,
					select: {
						title: true,
						slug: true,
						description: true,
						category: true,
					},
				})
				.then((result) =>
					result.docs.map((course) => ({
						id: course.id,
						title: course.title,
						description:
							typeof course.description === "string"
								? getTextContentFromHtmlServer(course.description)
								: "",
						slug: course.slug,
						category:
							course.category && typeof course.category === "object"
								? course.category.name
								: null,
						thumbnailUrl: null,
					})),
				)
				.catch(() => []);

			// Registration button visibility
			let showRegistrationButton = true;
			const reg = await tryGetRegistrationSettings({
				payload,
				overrideAccess: true,
				req: payloadRequest,
			}).getOrElse(() => {
				throw new ForbiddenResponse("Gagal mengambil pengaturan pendaftaran");
			});
			showRegistrationButton = reg.showRegistrationButton;

			return {
				isAuthenticated: false as const,
				featuredCourses,
				showRegistrationButton,
				timeZone,
				searchParams,
			};
		}

		// ! user has been login in now

		// Authenticated user
		const currentUser =
			userSession.effectiveUser || userSession.authenticatedUser;

		// Kursus Terbaru dari data asli: admin melihat kursus terbit
		// terbaru; guru/siswa melihat kursus yang diikuti/diajar
		// (enrolmen), dan bila belum ada enrolmen, kursus terbit.
		const isAdmin = currentUser.role === "admin";
		const enrollments = userSession.enrollments ?? [];
		const enrollmentByCourseId = new Map(
			enrollments.map((enrollment) => [enrollment.course.id, enrollment]),
		);
		const useEnrollments = !isAdmin && enrollments.length > 0;
		const courseDocs = await payload
			.find({
				collection: "courses",
				where: useEnrollments
					? { id: { in: enrollments.map((e) => e.course.id) } }
					: { status: { equals: "published" } },
				sort: "-updatedAt",
				limit: 6,
				depth: 1,
				overrideAccess: true,
				req: payloadRequest,
				select: {
					title: true,
					slug: true,
					status: true,
					category: true,
					recurringSchedules: true,
					specificDates: true,
					updatedAt: true,
				},
			})
			.then((result) => result.docs)
			.catch(() => []);

		const NAMA_HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
		const recentCourses = courseDocs.map((course) => {
			const enrollment = enrollmentByCourseId.get(course.id);
			const jadwal = course.recurringSchedules?.[0];
			const hari = (jadwal?.daysOfWeek ?? [])
				.map((d) => NAMA_HARI[d.day ?? -1])
				.filter(Boolean)
				.join(" • ");
			return {
				id: course.id,
				title: course.title,
				shortcode: course.slug,
				slug: course.slug,
				category:
					course.category && typeof course.category === "object"
						? course.category.name
						: null,
				status: enrollment?.status ?? "active",
				role: enrollment?.role ?? "student",
				completionPercentage:
					enrollment?.status === "completed" ? 100 : 0,
				thumbnailUrl: null as string | null,
				schedule:
					hari && jadwal
						? `${hari}, ${jadwal.startTime} - ${jadwal.endTime}`
						: null,
				startDate: jadwal?.startDate ?? null,
				endDate: jadwal?.endDate ?? null,
			};
		});

		const recentNotes = await tryFindNotesByUser({
			payload,
			userId: currentUser.id,
			limit: 3,
			req: payloadRequest,
		})
			.getOrElse((_error) => {
				throw new InternalServerErrorResponse("Gagal mengambil catatan terbaru");
			})
			.then((notes) => {
				return notes.map((note) => {
					return {
						id: note.id,
						title: getTextContentFromHtmlServerFirstParagraph(note.content),
						createdAt: note.createdAt,
					};
				});
			});

		// Jadwal hari ini dari jadwal kursus asli yang diikuti/diajar
		// (atau kursus terbit untuk admin): jadwal berulang yang
		// harinya cocok hari ini + tanggal khusus hari ini.
		const hariIni = new Date().getDay();
		const tanggalHariIni = dayjs().format("YYYY-MM-DD");
		const todaysCourseMeetings = courseDocs.flatMap((course) => {
			const pertemuan: Array<{
				id: string;
				shortcode: string;
				title: string;
				startTime: string;
				endTime: string;
				courseId: number;
			}> = [];
			for (const jadwal of course.recurringSchedules ?? []) {
				const cocok = (jadwal.daysOfWeek ?? []).some(
					(d) => d.day === hariIni,
				);
				const dalamRentang =
					(!jadwal.startDate ||
						dayjs(jadwal.startDate).format("YYYY-MM-DD") <= tanggalHariIni) &&
					(!jadwal.endDate ||
						dayjs(jadwal.endDate).format("YYYY-MM-DD") >= tanggalHariIni);
				if (cocok && dalamRentang) {
					pertemuan.push({
						id: `${course.id}-berulang-${jadwal.startTime}`,
						shortcode: course.slug,
						title: course.title,
						startTime: jadwal.startTime,
						endTime: jadwal.endTime,
						courseId: course.id,
					});
				}
			}
			for (const tanggal of course.specificDates ?? []) {
				if (
					tanggal.date &&
					dayjs(tanggal.date).format("YYYY-MM-DD") === tanggalHariIni
				) {
					pertemuan.push({
						id: `${course.id}-khusus-${tanggal.startTime}`,
						shortcode: course.slug,
						title: course.title,
						startTime: tanggal.startTime,
						endTime: tanggal.endTime,
						courseId: course.id,
					});
				}
			}
			return pertemuan;
		});

		// Tenggat tugas/kuis/diskusi tidak punya sumber tanggal yang
		// jelas di skema saat ini, jadi tidak ditampilkan daripada
		// menampilkan data karangan.
		const todaysDueItems: Array<{
			id: number;
			title: string;
			type: "assignment" | "quiz" | "discussion";
			dueDate: string;
			courseTitle: string;
			courseId: number;
		}> = [];

		return {
			isAuthenticated: true as const,
			user: {
				firstName: currentUser.firstName ?? "",
				lastName: currentUser.lastName ?? "",
			},
			recentCourses,
			recentNotes,
			todaysCourseMeetings,
			todaysDueItems,
			timeZone,
			searchParams,
		};
	},
);

// Authenticated Dashboard Component
function AuthenticatedDashboard({
	loaderData,
}: {
	loaderData: Exclude<
		Awaited<ReturnType<typeof loader>>,
		{ isAuthenticated: false }
	>;
}) {
	const { colorScheme } = useMantineColorScheme();

	const {
		user,
		recentCourses,
		recentNotes,
		todaysCourseMeetings,
		todaysDueItems,
		timeZone,
		searchParams,
	} = loaderData;

	const hour = new Date().getHours();
	const greeting =
		hour < 12 ? "Selamat pagi" : hour < 18 ? "Selamat siang" : "Selamat malam";
	const userName = user.firstName || "di sana";

	// Neon theme classNames for dark mode
	const neonClassNames =
		colorScheme === "dark"
			? {
					glassWrapper: classes.glassWrapper,
					clockFace: classes.clockFace,
					hourTick: classes.hourTick,
					minuteTick: classes.minuteTick,
					primaryNumber: classes.primaryNumber,
					secondaryNumber: classes.secondaryNumber,
					hourHand: classes.hourHand,
					minuteHand: classes.minuteHand,
					secondHand: classes.secondHand,
					secondHandCounterweight: classes.secondHandCounterweight,
					centerDot: classes.centerDot,
					centerBlur: classes.centerBlur,
				}
			: undefined;

	// Sort today's schedule by start time, then end time
	const sortedScheduleItems = [
		...todaysCourseMeetings.map((meeting) => ({
			type: "meeting" as const,
			data: meeting,
			startTime: dayjs(
				`${dayjs().format("YYYY-MM-DD")} ${meeting.startTime}`,
				"YYYY-MM-DD HH:mm",
			),
			endTime: dayjs(
				`${dayjs().format("YYYY-MM-DD")} ${meeting.endTime}`,
				"YYYY-MM-DD HH:mm",
			),
		})),
		...todaysDueItems.map((item) => ({
			type: "due" as const,
			data: item,
			startTime: undefined,
			endTime: dayjs(item.dueDate),
		})),
	].sort((a, b) => {
		// Sort by start time first, if either one has no start time, sort to the end
		if (!a.startTime || !b.startTime)
			return a.endTime.valueOf() - b.endTime.valueOf();
		const startCompare = a.startTime.valueOf() - b.startTime.valueOf();
		if (startCompare !== 0) return startCompare;
		// Then by end time
		return a.endTime.valueOf() - b.endTime.valueOf();
	});

	return (
		<Container size="xl" py="xl">
			<Stack gap="xl">
				<GreetingHeader
					greeting={greeting}
					userName={userName}
					timeZone={timeZone}
					neonClassNames={neonClassNames}
				/>

				<Grid>
					{/* Recent Courses */}
					<Grid.Col span={{ base: 12, lg: 8 }}>
						<Stack gap="md">
							<Group justify="space-between">
								<Title order={3}>Kursus Terbaru</Title>
								<Button
									component={Link}
									to={href("/course")}
									variant="subtle"
									size="sm"
								>
									Lihat Semua
								</Button>
							</Group>
							<SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
								{recentCourses.map((course) => (
									<Card
										key={course.id}
										component={Link}
										to={href("/course/:courseId", {
											courseId: course.id.toString(),
										})}
										shadow="sm"
										padding="lg"
										radius="md"
										withBorder
										style={{ cursor: "pointer", textDecoration: "none" }}
									>
										<Stack gap="sm">
											<Paper
												withBorder
												shadow="xs"
												style={{
													height: 100,
													// borderColor: "var(--mantine-color-gray-2)",
													borderRadius: 8,
													display: "flex",
													alignItems: "center",
													justifyContent: "center",
												}}
											>
												<IconBook
													size={32}
													color="var(--mantine-color-dimmed)"
												/>
											</Paper>
											<Text size="xs" c="dimmed" fw={600}>
												{course.shortcode}
											</Text>
											<Text fw={500} lineClamp={2}>
												{course.title}
											</Text>
											{(course.startDate || course.endDate) && (
												<Stack gap={4}>
													{course.startDate && (
														<Group gap={4}>
															<IconCalendar
																size={14}
																color="var(--mantine-color-dimmed)"
															/>
															<Text size="xs" c="dimmed" lineClamp={1}>
																Mulai:{" "}
																{formatDateTimeForDisplay(course.startDate, {
																	style: "dayjs",
																})}
															</Text>
														</Group>
													)}
													{course.endDate && (
														<Group gap={4}>
															<IconCalendar
																size={14}
																color="var(--mantine-color-dimmed)"
															/>
															<Text size="xs" c="dimmed" lineClamp={1}>
																Selesai:{" "}
																{formatDateTimeForDisplay(course.endDate, {
																	style: "dayjs",
																})}
															</Text>
														</Group>
													)}
												</Stack>
											)}
											{course.schedule && (
												<Group gap={4}>
													<IconClock
														size={14}
														color="var(--mantine-color-dimmed)"
													/>
													<Text size="xs" c="dimmed" lineClamp={1}>
														{formatSchedule(course.schedule)}
													</Text>
												</Group>
											)}
											{course.category && (
												<Badge size="sm" variant="light">
													{course.category}
												</Badge>
											)}
											<Badge
												size="sm"
												color={
													course.status === "active"
														? "green"
														: course.status === "completed"
															? "blue"
															: "gray"
												}
											>
												{getEnrollmentStatusLabel(course.status)}
											</Badge>
											{course.completionPercentage > 0 && (
												<Stack gap="xs">
													<Text size="sm" c="dimmed">
														{course.completionPercentage}% selesai
													</Text>
													<Progress
														value={course.completionPercentage}
														size="sm"
														radius="xl"
													/>
												</Stack>
											)}
										</Stack>
									</Card>
								))}
							</SimpleGrid>
							{recentCourses.length === 0 && (
								<Paper withBorder p="xl" radius="md">
									<Stack align="center" gap="md">
										<IconBooks size={48} color="var(--mantine-color-dimmed)" />
										<Text c="dimmed">Belum ada kursus yang bisa ditampilkan. Jelajahi katalog kursus atau buat kursus baru.</Text>
										<Button component={Link} to={href("/course")}>
											Jelajahi Kursus
										</Button>
									</Stack>
								</Paper>
							)}
						</Stack>
					</Grid.Col>

					{/* Sidebar */}
					<Grid.Col span={{ base: 12, lg: 4 }}>
						<Stack gap="md">
							{/* Calendar Widget */}
							<CalendarWidget
								sortedScheduleItems={sortedScheduleItems}
								calendarDate={searchParams.calendarDate}
							/>

							{/* Recent Notes */}
							<RecentNotesSection recentNotes={recentNotes} />
						</Stack>
					</Grid.Col>
				</Grid>
			</Stack>
		</Container>
	);
}

// Public Dashboard Component
function PublicDashboard({
	loaderData,
}: {
	loaderData: Extract<
		Awaited<ReturnType<typeof loader>>,
		{ isAuthenticated: false }
	>;
}) {
	if (loaderData.isAuthenticated) return null;

	const { featuredCourses, showRegistrationButton, searchParams } = loaderData;

	return (
		<Container size="xl" py="xl">
			<Stack gap="xl">
				{/* Hero Section */}
				<Paper withBorder shadow="md" p="xl" radius="md">
					<Stack gap="lg" align="center" ta="center">
						<ThemeIcon size={80} radius="md" variant="gradient">
							<IconSchool size={48} />
						</ThemeIcon>
						<Stack gap="xs">
							<Title order={1} size="h1">
								Selamat datang di GezyKBM
							</Title>
							<Text size="lg" c="dimmed" maw={600}>
								Sistem Manajemen Pembelajaran yang modern, fleksibel, dan canggih
								yang dirancang untuk masa depan pendidikan
							</Text>
						</Stack>
						<Group>
							<Button
								component={Link}
								to={href("/login")}
								size="lg"
								leftSection={<IconLogin size={20} />}
							>
								Masuk
							</Button>
							{showRegistrationButton && (
								<Button
									component={Link}
									to={href("/registration")}
									size="lg"
									variant="outline"
									leftSection={<IconUserPlus size={20} />}
								>
									Daftar
								</Button>
							)}
						</Group>
					</Stack>
				</Paper>

				{/* Featured Courses */}
				{featuredCourses.length > 0 && (
					<Stack gap="md">
						<Title order={2}>Kursus Unggulan</Title>
						<SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
							{featuredCourses.map((course) => (
								<Card
									key={course.id}
									component={Link}
									to={href("/course/:courseId", {
										courseId: course.id.toString(),
									})}
									shadow="sm"
									padding="lg"
									radius="md"
									withBorder
									style={{ cursor: "pointer", textDecoration: "none" }}
								>
									<Stack gap="sm">
										<div
											style={{
												height: 140,
												borderRadius: 8,
												display: "flex",
												alignItems: "center",
												justifyContent: "center",
											}}
										>
											<IconBook size={48} color="var(--mantine-color-dimmed)" />
										</div>
										<Text fw={500} lineClamp={2}>
											{course.title}
										</Text>
										<Text size="sm" c="dimmed" lineClamp={3}>
											{course.description}
										</Text>
										{course.category && (
											<Badge size="sm" variant="light">
												{course.category}
											</Badge>
										)}
									</Stack>
								</Card>
							))}
						</SimpleGrid>
					</Stack>
				)}

				{/* Features Showcase */}
				<Stack gap="md">
					<Title order={2}>Fitur Platform</Title>
					<SimpleGrid cols={{ base: 1, sm: 2, md: 4 }}>
						<Card shadow="sm" padding="lg" radius="md" withBorder>
							<Stack align="center" gap="sm" ta="center">
								<ThemeIcon size="xl" radius="md" variant="light" color="blue">
									<IconBooks size={28} />
								</ThemeIcon>
								<Text fw={500}>Pengelolaan Kursus</Text>
								<Text size="sm" c="dimmed">
									Susun dan sampaikan materi dengan struktur kursus
									berjenjang
								</Text>
							</Stack>
						</Card>

						<Card shadow="sm" padding="lg" radius="md" withBorder>
							<Stack align="center" gap="sm" ta="center">
								<ThemeIcon size="xl" radius="md" variant="light" color="green">
									<IconChartBar size={28} />
								</ThemeIcon>
								<Text fw={500}>Pemantauan Nilai</Text>
								<Text size="sm" c="dimmed">
									Buku nilai lengkap dengan kategori penilaian yang fleksibel
								</Text>
							</Stack>
						</Card>

						<Card shadow="sm" padding="lg" radius="md" withBorder>
							<Stack align="center" gap="sm" ta="center">
								<ThemeIcon size="xl" radius="md" variant="light" color="orange">
									<IconMessageCircle size={28} />
								</ThemeIcon>
								<Text fw={500}>Diskusi</Text>
								<Text size="sm" c="dimmed">
									Libatkan siswa dengan forum diskusi interaktif
								</Text>
							</Stack>
						</Card>

						<Card shadow="sm" padding="lg" radius="md" withBorder>
							<Stack align="center" gap="sm" ta="center">
								<ThemeIcon size="xl" radius="md" variant="light" color="violet">
									<IconFileText size={28} />
								</ThemeIcon>
								<Text fw={500}>Konten Kaya</Text>
								<Text size="sm" c="dimmed">
									Buat tugas, kuis, dan catatan dengan editor yang canggih
								</Text>
							</Stack>
						</Card>

						<Card shadow="sm" padding="lg" radius="md" withBorder>
							<Stack align="center" gap="sm" ta="center">
								<ThemeIcon size="xl" radius="md" variant="light" color="red">
									<IconUsers size={28} />
								</ThemeIcon>
								<Text fw={500}>Pengelolaan Pengguna</Text>
								<Text size="sm" c="dimmed">
									Kontrol akses berbasis peran dengan izin yang fleksibel
								</Text>
							</Stack>
						</Card>

						<Card shadow="sm" padding="lg" radius="md" withBorder>
							<Stack align="center" gap="sm" ta="center">
								<ThemeIcon size="xl" radius="md" variant="light" color="cyan">
									<IconNotes size={28} />
								</ThemeIcon>
								<Text fw={500}>Catatan Pribadi</Text>
								<Text size="sm" c="dimmed">
									Catat pembelajaran dengan catatan pribadi
								</Text>
							</Stack>
						</Card>

						<Card shadow="sm" padding="lg" radius="md" withBorder>
							<Stack align="center" gap="sm" ta="center">
								<ThemeIcon size="xl" radius="md" variant="light" color="pink">
									<IconSchool size={28} />
								</ThemeIcon>
								<Text fw={500}>Pemantauan Program</Text>
								<Text size="sm" c="dimmed">
									Visualisasikan kurikulum dengan pemetaan prasyarat
								</Text>
							</Stack>
						</Card>

						<Card shadow="sm" padding="lg" radius="md" withBorder>
							<Stack align="center" gap="sm" ta="center">
								<ThemeIcon size="xl" radius="md" variant="light" color="yellow">
									<IconCalendar size={28} />
								</ThemeIcon>
								<Text fw={500}>Kalender & Penjadwalan</Text>
								<Text size="sm" c="dimmed">
									Tetap teratur dengan kalender terpadu dan tanggal tenggat
								</Text>
							</Stack>
						</Card>
					</SimpleGrid>
				</Stack>
			</Stack>
		</Container>
	);
}

export default function Index({ loaderData }: Route.ComponentProps) {
	const title = loaderData.isAuthenticated
		? "Dasbor | GezyKBM"
		: "GezyKBM | Sistem Manajemen Pembelajaran";
	return (
		<>
			<title>{title}</title>
			<meta
				name="description"
				content="Paideia, Sistem Manajemen Pembelajaran - LMS modern, fleksibel, dan canggih untuk pendidikan"
			/>
			<meta property="og:title" content={title} />
			<meta
				property="og:description"
				content="Paideia, Sistem Manajemen Pembelajaran - LMS modern, fleksibel, dan canggih untuk pendidikan"
			/>

			{loaderData.isAuthenticated ? (
				<AuthenticatedDashboard loaderData={loaderData} />
			) : (
				<PublicDashboard loaderData={loaderData} />
			)}
		</>
	);
}
