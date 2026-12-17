import {
	Badge,
	Box,
	Button,
	Code,
	Container,
	Grid,
	Group,
	NumberInput,
	Paper,
	Stack,
	Text,
	Title,
} from "@mantine/core";
import { getSubmissionStatusLabel } from "app/utils/course-view-utils";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { useEffectEvent } from "react";
import { href, Link } from "react-router";
import { useGradeSubmission, useReleaseGrade } from "../../route";

// ============================================================================
// Types
// ============================================================================

interface GradingFormValues {
	score: number | string;
	feedback: string;
}

export interface QuizGradingViewProps {
	submission: {
		id: number;
		attemptNumber: number;
		status: "in_progress" | "completed" | "graded" | "returned";
		submittedAt?: string | null;
		startedAt?: string | null;
		timeSpent?: number | null;
		totalScore?: number | null;
		maxScore?: number | null;
		percentage?: number | null;
		answers?: Array<{
			questionId: string;
			questionText?: string | null;
			questionType:
				| "multiple_choice"
				| "true_false"
				| "short_answer"
				| "essay"
				| "fill_blank";
			selectedAnswer?: string | null;
			multipleChoiceAnswers?: Array<{
				option: string;
				isSelected?: boolean | null;
			}> | null;
			isCorrect?: boolean | null;
			pointsEarned?: number | null;
			maxPoints?: number | null;
			feedback?: string | null;
		}> | null;
		student:
			| {
					id: number;
					firstName?: string | null;
					lastName?: string | null;
					email?: string | null;
			  }
			| number;
	};
	module: {
		id: number;
		title: string;
		type: string;
	};
	moduleSettings?: {
		settings: {
			name?: string;
		};
	} | null;
	course: {
		id: number;
		title: string;
	};
	moduleLinkId: number;
	grade?: {
		baseGrade: number | null;
		maxGrade: number | null;
		feedback: string | null;
	} | null;
	enrollment?:
		| {
				id: number;
		  }
		| number
		| null;
	courseModuleLink?:
		| {
				id: number;
		  }
		| number
		| null;
}

// ============================================================================
// Component
// ============================================================================

export function QuizGradingView({
	submission,
	module,
	moduleSettings,
	course,
	moduleLinkId,
	grade,
	enrollment,
	courseModuleLink,
}: QuizGradingViewProps) {
	const { submit: releaseGrade, isLoading: isReleasing } = useReleaseGrade();
	const form = useForm<GradingFormValues>({
		mode: "uncontrolled",
		initialValues: {
			score: grade?.baseGrade ?? submission.totalScore ?? "",
			feedback: grade?.feedback ?? "",
		},
	});

	const { submit: gradeSubmission, isLoading: isGrading } =
		useGradeSubmission();

	const handleSubmit = useEffectEvent((values: GradingFormValues) => {
		const scoreValue =
			typeof values.score === "number"
				? values.score
				: Number.parseFloat(String(values.score));
		if (Number.isNaN(scoreValue)) {
			notifications.show({
				title: "Kesalahan",
				message: "Nilai skor tidak valid",
				color: "red",
			});
			return;
		}

		gradeSubmission({
			params: { moduleLinkId },
			values: {
				submissionId: submission.id,
				score: scoreValue,
				feedback: values.feedback || undefined,
			},
		});
	});

	// Get student information
	const student = submission.student;
	const studentName =
		typeof student === "object"
			? `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim() ||
				student.email
			: "Siswa Tidak Dikenal";
	const studentEmail = typeof student === "object" ? student.email : "";

	const title = `Beri Nilai Pengumpulan Kuis - ${moduleSettings?.settings.name ?? module.title} | ${course.title} | GezyKBM`;

	return (
		<Box>
			<title>{title}</title>
			<meta name="description" content="Beri nilai pengumpulan kuis siswa" />
			<meta property="og:title" content={title} />

			{/* Back Button */}
			<Container size="xl">
				<Button
					component={Link}
					to={href("/course/module/:moduleLinkId/submissions", {
						moduleLinkId: moduleLinkId.toString(),
					})}
					variant="subtle"
				>
					← Kembali ke Pengumpulan
				</Button>
			</Container>

			{/* Two-column layout */}
			<Grid columns={12}>
				<Grid.Col span={6}>
					<Stack gap="sm">
						{/* Header Section */}
						<Paper withBorder shadow="sm" p="md" radius="md">
							<Stack gap="xs">
								<Group justify="space-between">
									<div>
										<Title order={3}>Pengumpulan Kuis Siswa</Title>
										<Text size="sm" c="dimmed">
											{studentName} {studentEmail && `(${studentEmail})`}
										</Text>
									</div>
									<Group gap="xs">
										<Badge color="blue" variant="light">
											Percobaan {submission.attemptNumber}
										</Badge>
										<Badge
											color={
												submission.status === "graded"
													? "green"
													: submission.status === "completed"
														? "blue"
														: "gray"
											}
											variant="light"
										>
											{getSubmissionStatusLabel(submission.status)}
										</Badge>
									</Group>
								</Group>
								<Text size="sm" c="dimmed">
									Dikirim:{" "}
									{submission.submittedAt
										? new Date(submission.submittedAt).toLocaleString("id-ID")
										: "N/A"}
								</Text>
								{submission.timeSpent && (
									<Text size="sm" c="dimmed">
										Durasi: {Math.round(submission.timeSpent)} menit
									</Text>
								)}
								{submission.totalScore !== null &&
									submission.totalScore !== undefined &&
									submission.maxScore !== null &&
									submission.maxScore !== undefined && (
										<Text size="sm" c="dimmed">
											Skor Otomatis: {submission.totalScore} /{" "}
											{submission.maxScore}
											{submission.percentage !== null &&
												submission.percentage !== undefined &&
												` (${submission.percentage}%)`}
										</Text>
									)}
							</Stack>
						</Paper>

						{/* Quiz Content Section */}
						<Paper withBorder shadow="sm" p="md" radius="md">
							<Stack gap="md">
								<Title order={4}>Jawaban Kuis</Title>

								<Code block style={{ whiteSpace: "pre-wrap" }}>
									{JSON.stringify(submission.answers, null, 2)}
								</Code>
							</Stack>
						</Paper>
					</Stack>
				</Grid.Col>

				<Grid.Col span={6}>
					{/* Right column - Fixed grading form */}
					<Paper withBorder shadow="sm" p="md" radius="md">
						<form onSubmit={form.onSubmit(handleSubmit)}>
							<Stack gap="md">
								<Title order={4}>Beri Nilai Pengumpulan</Title>

								<NumberInput
									label="Skor"
									placeholder="Masukkan skor"
									min={0}
									max={grade?.maxGrade ?? submission.maxScore ?? 100}
									key={form.key("score")}
									{...form.getInputProps("score")}
								/>

								<div>
									<Text size="sm" fw={500} mb="xs">
										Umpan Balik
									</Text>
									<textarea
										style={{
											width: "100%",
											minHeight: "200px",
											padding: "8px",
											border: "1px solid #ced4da",
											borderRadius: "4px",
										}}
										placeholder="Berikan umpan balik untuk siswa..."
										value={form.values.feedback}
										onChange={(e) => {
											form.setFieldValue("feedback", e.target.value);
										}}
									/>
								</div>

								<Group justify="flex-end">
									<Button type="submit" variant="filled" loading={isGrading}>
										Kirim Nilai
									</Button>
									{grade?.baseGrade !== null &&
										grade?.baseGrade !== undefined &&
										submission.status === "graded" &&
										enrollment &&
										courseModuleLink && (
											<Button
												variant="outline"
												loading={isReleasing}
												onClick={() => {
													const enrollmentId =
														typeof enrollment === "number"
															? enrollment
															: enrollment.id;
													const courseModuleLinkId =
														typeof courseModuleLink === "number"
															? courseModuleLink
															: courseModuleLink.id;
													releaseGrade({
														params: {
															moduleLinkId: moduleLinkId,
														},
														values: {
															courseModuleLinkId: courseModuleLinkId,
															enrollmentId: enrollmentId,
														},
													});
												}}
											>
												Rilis Nilai
											</Button>
										)}
								</Group>
							</Stack>
						</form>
					</Paper>
				</Grid.Col>
			</Grid>
		</Box>
	);
}
