import {
	Alert,
	Button,
	Group,
	Paper,
	Stack,
	Text,
	Title,
	Typography,
} from "@mantine/core";
import {
	IconClock,
	IconEye,
	IconInfoCircle,
	IconPlayerPlay,
} from "@tabler/icons-react";
import {
	useStartQuizAttempt,
	usePreviewQuiz,
} from "app/routes/course/module.$id/route";
import { useLoaderData } from "react-router";
import type { Route } from "../../route";
// ============================================================================
// Types
// ============================================================================

interface QuizData {
	id: number;
	instructions: string | null;
	dueDate: string | null;
	maxAttempts: number | null;
	timeLimit: number | null;
	points: number | null;
}

interface QuizSubmissionData {
	id: number;
	status: "in_progress" | "completed" | "graded" | "returned";
	submittedAt?: string | null;
	attemptNumber: number;
}

interface StartQuizButtonProps {
	moduleLinkId: string | number;
	hasInProgressAttempt: boolean;
	attemptCount: number;
	completedCount: number;
	canStartMore: boolean;
}

function StartQuizButton({
	moduleLinkId,
	hasInProgressAttempt,
	attemptCount,
	completedCount,
	canStartMore,
}: StartQuizButtonProps) {
	const { submit: startQuizAttempt, isLoading } = useStartQuizAttempt();

	const handleStartQuiz = () => {
		startQuizAttempt({
			params: {
				moduleLinkId:
					typeof moduleLinkId === "number"
						? moduleLinkId
						: Number(moduleLinkId),
			},
		});
	};

	// Always show button if there's an in-progress attempt (to allow re-entering)
	// Otherwise, only show if canStartMore is true
	if (hasInProgressAttempt) {
		return (
			<Button
				leftSection={<IconPlayerPlay size={16} />}
				onClick={handleStartQuiz}
				loading={isLoading}
			>
				Lanjutkan Kuis (Percobaan {attemptCount})
			</Button>
		);
	}

	if (!canStartMore) {
		return null;
	}

	return (
		<Button
			leftSection={<IconPlayerPlay size={16} />}
			onClick={handleStartQuiz}
			loading={isLoading}
		>
			{completedCount > 0 ? "Mulai Percobaan Baru" : "Mulai Kuis"}
		</Button>
	);
}

interface QuizInstructionsViewProps {
	quiz: QuizData | null;
	allSubmissions: QuizSubmissionData[];
	canStartAttempt?: boolean; // Whether user can start/continue quiz attempt
	quizRemainingTime?: number; // Remaining time in seconds for in-progress attempts
	canPreview?: boolean; // Whether user can preview the quiz
	moduleLinkId?: string | number; // Module link ID for the start quiz button (required to use hook)
}

// ============================================================================
// Component
// ============================================================================

export function QuizInstructionsView({
	quiz,
	allSubmissions,
	canStartAttempt = true,
	quizRemainingTime,
	canPreview = false,
}: QuizInstructionsViewProps) {
	const loaderData = useLoaderData<Route.ComponentProps["loaderData"]>();
	const moduleLinkId = loaderData.params.moduleLinkId;
	const { submit: previewQuiz, isLoading: isPreviewing } = usePreviewQuiz();
	if (!quiz) {
		return (
			<Paper withBorder p="xl" radius="md">
				<Stack gap="md">
					<Title order={3}>Petunjuk Kuis</Title>
					<Text c="dimmed">Tidak ada data kuis tersedia.</Text>
				</Stack>
			</Paper>
		);
	}

	// Check if quiz has no content (no questions for regular quiz, no nested quizzes for container quiz)
	const quizConfig =
		loaderData.type === "quiz" ? loaderData.quiz.rawQuizConfig : null;
	const isRegularQuiz = quizConfig?.type === "regular";
	const isContainerQuiz = quizConfig?.type === "container";
	const hasNoQuestions =
		isRegularQuiz && quizConfig
			? quizConfig.pages.reduce(
					(total, page) => total + page.questions.length,
					0,
				) === 0
			: false;
	const hasNoNestedQuizzes =
		isContainerQuiz && quizConfig
			? (quizConfig.nestedQuizzes?.length ?? 0) === 0
			: false;
	const shouldShowAlert =
		(isRegularQuiz && hasNoQuestions) ||
		(isContainerQuiz && hasNoNestedQuizzes);

	// Count all attempts that have been started (including in_progress)
	// This gives a more accurate count of attempts used
	const attemptCount = allSubmissions.length;
	const completedCount = allSubmissions.filter(
		(s) =>
			s.status === "completed" ||
			s.status === "graded" ||
			s.status === "returned",
	).length;
	// Check if there's an in_progress attempt
	const hasInProgressAttempt = allSubmissions.some(
		(s) => s.status === "in_progress",
	);
	// Check if timer has expired for in-progress attempt
	const isTimerExpired =
		hasInProgressAttempt &&
		(quizRemainingTime === undefined || quizRemainingTime <= 0);
	const maxAttempts = quiz.maxAttempts || null;
	// Can start more if permission allows AND timer hasn't expired
	const canStartMore = canStartAttempt && !isTimerExpired;

	const formatTimeLimit = (minutes: number | null) => {
		if (!minutes) return null;
		const jam = Math.floor(minutes / 60);
		const menit = minutes % 60;
		if (jam > 0 && menit > 0) return `${jam} jam ${menit} menit`;
		if (jam > 0) return `${jam} jam`;
		return `${menit} menit`;
	};

	// timeLimit is now derived from globalTimer in course-module-context.ts
	// It's already in minutes, so we can use it directly
	const effectiveTimeLimit = quiz.timeLimit;

	return (
		<Paper withBorder p="xl" radius="md">
			<Stack gap="lg">
				<Group justify="space-between" align="flex-start">
					<Title order={3}>Petunjuk Kuis</Title>
					<Group gap="sm">
						{canPreview && (
							<Button
								leftSection={<IconEye size={16} />}
								variant="light"
								onClick={() => {
									previewQuiz({
										params: {
											moduleLinkId,
										},
									});
								}}
								loading={isPreviewing}
							>
								Pratinjau Kuis
							</Button>
						)}
						{moduleLinkId ? (
							<StartQuizButton
								moduleLinkId={moduleLinkId}
								hasInProgressAttempt={hasInProgressAttempt}
								attemptCount={attemptCount}
								completedCount={completedCount}
								canStartMore={canStartMore}
							/>
						) : (
							// Always show button if there's an in-progress attempt (to allow re-entering)
							// Otherwise, only show if canStartMore is true
							(hasInProgressAttempt || canStartMore) && (
								<Button
									leftSection={<IconPlayerPlay size={16} />}
									onClick={() => {
										console.log("start quiz");
									}}
								>
									{hasInProgressAttempt
										? `Lanjutkan Kuis (Percobaan ${attemptCount})`
										: completedCount > 0
											? "Mulai Percobaan Baru"
											: "Mulai Kuis"}
								</Button>
							)
						)}
					</Group>
				</Group>

				{Boolean(maxAttempts) && (
					<Alert
						color={canStartMore ? "blue" : "yellow"}
						icon={<IconInfoCircle size={16} />}
					>
						{attemptCount} dari {maxAttempts} percobaan
						{maxAttempts !== 1 ? "" : ""} terpakai
						{!canStartMore &&
							!canStartAttempt &&
							" - Percobaan maksimum tercapai"}
					</Alert>
				)}

				{effectiveTimeLimit ? (
					<Alert color="blue" icon={<IconClock size={16} />}>
						<Text size="sm" fw={500}>
							Batas Waktu: {formatTimeLimit(effectiveTimeLimit)}
						</Text>
						<Text size="xs" c="dimmed" mt={4}>
							Penghitung waktu akan mulai saat Anda memulai kuis dan tidak dapat
							dijeda.
						</Text>
					</Alert>
				) : (
					<Text c="dimmed">Batas waktu: N/A</Text>
				)}

				{Boolean(quiz.points) && (
					<Text size="sm" c="dimmed">
						Total Poin: {quiz.points}
					</Text>
				)}

				{quiz.instructions ? (
					<div>
						<Text size="sm" fw={500} mb="xs">
							Petunjuk:
						</Text>
						<Typography
							className="tiptap"
							// biome-ignore lint/security/noDangerouslySetInnerHtml: Content is from trusted CMS source
							dangerouslySetInnerHTML={{ __html: quiz.instructions }}
							style={{
								minHeight: "100px",
								lineHeight: "1.6",
							}}
						/>
					</div>
				) : (
					<Text c="dimmed">Tidak ada petunjuk.</Text>
				)}

				{shouldShowAlert && (
					<Alert color="yellow" icon={<IconInfoCircle size={16} />}>
						{isRegularQuiz
							? "Kuis ini belum memiliki soal. Silakan tambahkan soal ke kuis sebelum siswa dapat mengerjakannya."
							: "Kuis ini belum memiliki kuis bersarang. Silakan tambahkan kuis bersarang ke kuis sebelum siswa dapat mengerjakannya."}
					</Alert>
				)}
			</Stack>
		</Paper>
	);
}
