import { Container } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { DefaultErrorBoundary } from "app/components/default-error-boundary";
import { typeCreateLoader } from "app/utils/router/loader-utils";
import { courseContextKey } from "server/contexts/course-context";
import { courseModuleContextKey } from "server/contexts/course-module-context";
import { globalContextKey } from "server/contexts/global-context";
import { userContextKey } from "server/contexts/user-context";
import {
	tryDeleteAssignmentSubmission,
	tryGradeAssignmentSubmission,
	tryRemoveAssignmentSubmissionGrade,
} from "@paideia/paideia-backend";
import { tryGradeDiscussionSubmission } from "@paideia/paideia-backend";
import { tryFindGradebookItemByCourseModuleLink } from "@paideia/paideia-backend";
import {
	tryGetQuizSubmissionById,
	tryGradeQuizSubmission,
} from "@paideia/paideia-backend";
import {
	tryReleaseAssignmentGrade,
	tryReleaseDiscussionGrade,
	tryReleaseQuizGrade,
} from "@paideia/paideia-backend";
import { handleTransactionId } from "@paideia/paideia-backend";
import {
	typeCreateActionRpc,
	createActionMap,
} from "app/utils/router/action-utils";
import { AssignmentSubmissionTable } from "app/routes/course/module.$id.submissions/components/assignments/assignment-submission-table";
import { QuizSubmissionTable } from "app/routes/course/module.$id.submissions/components/quiz/quiz-submission-table";
import { DiscussionSubmissionTable } from "app/routes/course/module.$id.submissions/components/discussion/discussion-submission-table";
import {
	badRequest,
	BadRequestResponse,
	ForbiddenResponse,
	ok,
	StatusCode,
	unauthorized,
} from "app/utils/router/responses";
import type { Route } from "./+types/route";
import { isNotNil } from "es-toolkit";
import { z } from "zod";

export type { Route };

export enum Action {
	DeleteSubmission = "deleteSubmission",
	GradeSubmission = "gradeSubmission",
	ReleaseGrade = "releaseGrade",
	RemoveGrade = "removeGrade",
}

// Define search params
export const loaderSearchParams = {
	// action: parseAsStringEnum(Object.values(Action)),
};

const createRouteLoader = typeCreateLoader<Route.LoaderArgs>();

const createActionRpc = typeCreateActionRpc<Route.ActionArgs>({
	route: "/course/module/:moduleLinkId/submissions",
});

const deleteSubmissionRpc = createActionRpc({
	formDataSchema: z.object({
		submissionId: z.coerce.number(),
	}),
	method: "POST",
	action: Action.DeleteSubmission,
});

const gradeSubmissionRpc = createActionRpc({
	formDataSchema: z.object({
		submissionId: z.coerce.number(),
		score: z.coerce.number(),
		feedback: z.string().optional(),
	}),
	method: "POST",
	action: Action.GradeSubmission,
});

const releaseGradeRpc = createActionRpc({
	formDataSchema: z.object({
		courseModuleLinkId: z.coerce.number(),
		enrollmentId: z.coerce.number(),
	}),
	method: "POST",
	action: Action.ReleaseGrade,
});

const removeGradeRpc = createActionRpc({
	formDataSchema: z.object({
		submissionId: z.coerce.number(),
	}),
	method: "POST",
	action: Action.RemoveGrade,
});

export const loader = createRouteLoader({
	searchParams: loaderSearchParams,
})(async ({ context }) => {
	const { payloadRequest, payload } = context.get(globalContextKey);
	const userSession = context.get(userContextKey);
	const courseContext = context.get(courseContextKey);
	const courseModuleContext = context.get(courseModuleContextKey);

	if (!userSession?.isAuthenticated) {
		throw new ForbiddenResponse("Tidak Diizinkan");
	}

	if (!courseContext) {
		throw new ForbiddenResponse("Kursus tidak ditemukan atau akses ditolak");
	}

	if (!courseModuleContext) {
		throw new ForbiddenResponse("Modul tidak ditemukan atau akses ditolak");
	}

	// Check if user can see submissions
	const canSee = courseModuleContext.permissions.canSeeSubmissions.allowed;
	if (!canSee) {
		throw new ForbiddenResponse(
			"Anda tidak memiliki izin untuk melihat pengumpulan",
		);
	}
	const canDelete = courseModuleContext.permissions.canDelete.allowed;
	// Get all enrollments for this course to show all students, filter out students
	const enrollments = courseContext.course.enrollments.filter(
		(enrollment) => enrollment.role === "student",
	);

	// Fetch gradebook item to get maxGrade for all submissions
	const gradebookItemResult = await tryFindGradebookItemByCourseModuleLink({
		payload,
		req: payloadRequest,
		courseModuleLinkId: courseModuleContext.id,
	});

	const maxGrade = gradebookItemResult.ok
		? (gradebookItemResult.value.maxGrade ?? null)
		: null;

	// Return list view data
	if (courseModuleContext.type === "assignment") {
		const allSubmissions = courseModuleContext.submissions;

		// Map submissions with grades from submission.grade field
		const submissionsWithGrades = allSubmissions.map((submission) => {
			return {
				...submission,
				grade:
					submission.grade !== null && submission.grade !== undefined
						? {
								baseGrade: submission.grade,
								maxGrade,
								gradedAt: submission.gradedAt || null,
								feedback: submission.feedback || null,
							}
						: null,
			};
		});

		// Wrap settings back to match what grading views expect
		const moduleSettings = isNotNil(courseModuleContext.settings)
			? {
					version: "v2" as const,
					settings: courseModuleContext.settings,
				}
			: null;
		return {
			mode: "list" as const,
			moduleType: "assignment" as const,
			module: courseModuleContext.activityModule,
			moduleSettings,
			course: courseContext.course,
			enrollments,
			submissions: submissionsWithGrades,
			moduleLinkId: courseModuleContext.id,
			canDelete,
			maxGrade,
		};
	}

	if (courseModuleContext.type === "quiz") {
		const allSubmissions = courseModuleContext.submissions;

		// Map submissions with grades from submission.grade field
		const submissionsWithGrades = allSubmissions.map((submission) => {
			return {
				...submission,
				grade:
					submission.grade !== null && submission.grade !== undefined
						? {
								baseGrade: submission.grade,
								maxGrade,
								gradedAt: submission.gradedAt || null,
								feedback: submission.feedback || null,
							}
						: null,
			};
		});

		// Wrap settings back to match what grading views expect
		const moduleSettings = isNotNil(courseModuleContext.settings)
			? {
					version: "v2" as const,
					settings: courseModuleContext.settings,
				}
			: null;
		return {
			mode: "list" as const,
			moduleType: "quiz" as const,
			module: courseModuleContext.activityModule,
			moduleSettings,
			course: courseContext.course,
			enrollments,
			submissions: submissionsWithGrades,
			moduleLinkId: courseModuleContext.id,
			canDelete,
			maxGrade,
		};
	}

	if (courseModuleContext.type === "discussion") {
		const allSubmissions = courseModuleContext.submissions;

		// Map submissions with grades from submission.grade field
		const submissionsWithGrades = allSubmissions.map((submission) => {
			return {
				...submission,
				grade:
					submission.grade !== null && submission.grade !== undefined
						? {
								baseGrade: submission.grade,
								maxGrade,
								gradedAt: submission.gradedAt || null,
								feedback: submission.feedback || null,
							}
						: null,
			};
		});

		// Wrap settings back to match what grading views expect
		const moduleSettings = isNotNil(courseModuleContext.settings)
			? {
					version: "v2" as const,
					settings: courseModuleContext.settings,
				}
			: null;
		return {
			mode: "list" as const,
			moduleType: "discussion" as const,
			module: courseModuleContext.activityModule,
			moduleSettings,
			course: courseContext.course,
			enrollments,
			submissions: submissionsWithGrades,
			moduleLinkId: courseModuleContext.id,
			canDelete,
			maxGrade,
		};
	}

	throw new BadRequestResponse("Tipe modul tidak didukung");
});

const deleteSubmissionAction = deleteSubmissionRpc.createAction(
	async ({ context, formData }) => {
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);
		const courseModuleContext = context.get(courseModuleContextKey);

		if (!userSession?.isAuthenticated) {
			return unauthorized({ error: "Tidak Diizinkan" });
		}

		if (!courseModuleContext) {
			return badRequest({ error: "Modul tidak ditemukan" });
		}

		// Check if user can delete submissions
		if (!courseModuleContext.permissions.canDelete.allowed) {
			return unauthorized({
				error: "Anda tidak memiliki izin untuk menghapus pengumpulan",
			});
		}

		// Handle transaction ID
		const transactionInfo = await handleTransactionId(payload, payloadRequest);

		return transactionInfo.tx(async ({ reqWithTransaction }) => {
			const id = formData.submissionId;
			// Delete the submission
			const deleteResult = await tryDeleteAssignmentSubmission({
				payload,
				id,
				req: reqWithTransaction,
			});

			if (!deleteResult.ok) {
				return badRequest({ error: deleteResult.error.message });
			}

			return ok({
				success: true,
				message: "Pengumpulan berhasil dihapus",
			});
		});
	},
);

const useDeleteSubmission =
	deleteSubmissionRpc.createHook<typeof deleteSubmissionAction>();

const gradeSubmissionAction = gradeSubmissionRpc.createAction(
	async ({ context, formData, params }) => {
		// params is used in the action option for URL generation
		void params;
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);
		const courseModuleContext = context.get(courseModuleContextKey);

		if (!userSession?.isAuthenticated) {
			return unauthorized({ error: "Tidak Diizinkan" });
		}

		if (!courseModuleContext) {
			return badRequest({ error: "Modul tidak ditemukan" });
		}

		const currentUser =
			userSession.effectiveUser || userSession.authenticatedUser;

		// Check if user can grade submissions (same as viewing submissions)
		if (!courseModuleContext.permissions.canSeeSubmissions.allowed) {
			return unauthorized({
				error: "Anda tidak memiliki izin untuk memberi nilai pengumpulan",
			});
		}

		const moduleType = courseModuleContext.type;

		// Handle transaction ID
		const transactionInfo = await handleTransactionId(payload, payloadRequest);

		return transactionInfo.tx(
			async ({ reqWithTransaction }) => {
				const id = formData.submissionId;

				// Grade the submission based on module type
				if (moduleType === "assignment") {
					const gradeResult = await tryGradeAssignmentSubmission({
						payload,
						req: reqWithTransaction,
						id,
						grade: formData.score,
						feedback: formData.feedback,
						gradedBy: currentUser.id,
					});

					if (!gradeResult.ok) {
						const errorMessage = String(gradeResult.error);
						return badRequest({ error: errorMessage });
					}

					return ok({
						success: true,
						submission: gradeResult.value,
						message: "Pengumpulan berhasil dinilai",
					});
				} else if (moduleType === "quiz") {
					// For quiz, we need to get the submission first to get enrollment and gradebook item
					const submissionResult = await tryGetQuizSubmissionById({
						payload,
						id,
						req: reqWithTransaction,
					});

					if (!submissionResult.ok) {
						return badRequest({ error: submissionResult.error.message });
					}

					const submission = submissionResult.value;
					const enrollmentId = submission.enrollment?.id ?? null;

					// Get gradebook item
					const gradebookItemResult =
						await tryFindGradebookItemByCourseModuleLink({
							payload,
							req: reqWithTransaction,
							courseModuleLinkId: courseModuleContext.id,
						});

					if (!gradebookItemResult.ok) {
						return badRequest({ error: "Item buku nilai tidak ditemukan" });
					}

					const gradebookItemId = gradebookItemResult.value.id;

					// Grade the quiz submission
					const gradeResult = await tryGradeQuizSubmission({
						payload,
						req: reqWithTransaction,
						id,
						enrollmentId,
						gradebookItemId,
						gradedBy: currentUser.id,
					});

					if (!gradeResult.ok) {
						const errorMessage = String(gradeResult.error);
						return badRequest({ error: errorMessage });
					}

					return ok({
						success: true,
						submission: gradeResult.value,
						message: "Pengumpulan kuis berhasil dinilai",
					});
				} else if (moduleType === "discussion") {
					// Grade the discussion submission
					const gradeResult = await tryGradeDiscussionSubmission({
						payload,
						req: reqWithTransaction,
						id,
						grade: formData.score,
						feedback: formData.feedback,
						gradedBy: currentUser.id,
						overrideAccess: false,
					});

					if (!gradeResult.ok) {
						const errorMessage = String(gradeResult.error);
						return badRequest({ error: errorMessage });
					}

					return ok({
						success: true,
						submission: gradeResult.value,
						message: "Pengumpulan diskusi berhasil dinilai",
					});
				} else {
					return badRequest({
						error: "Tipe modul tidak didukung untuk penilaian",
					});
				}
			},
			(errorResponse) => errorResponse.data.status === StatusCode.BadRequest,
		);
	},
);

const useGradeSubmission =
	gradeSubmissionRpc.createHook<typeof gradeSubmissionAction>();

const releaseGradeAction = releaseGradeRpc.createAction(
	async ({ context, formData, params }) => {
		// params is used in the action option for URL generation
		void params;
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);
		const courseModuleContext = context.get(courseModuleContextKey);

		if (!userSession?.isAuthenticated) {
			return unauthorized({ error: "Tidak Diizinkan" });
		}

		if (!courseModuleContext) {
			return badRequest({ error: "Modul tidak ditemukan" });
		}

		// Check if user can grade submissions (same as viewing submissions)
		if (!courseModuleContext.permissions.canSeeSubmissions.allowed) {
			return unauthorized({
				error: "Anda tidak memiliki izin untuk merilis nilai",
			});
		}

		const moduleType = courseModuleContext.type;

		// Handle transaction ID
		const transactionInfo = await handleTransactionId(payload, payloadRequest);

		return transactionInfo.tx(async ({ reqWithTransaction }) => {
			const courseModuleLinkIdValue = formData.courseModuleLinkId;
			const enrollmentIdValue = formData.enrollmentId;

			// Release the grade based on module type using const instead of let for type inference
			const releaseResult =
				moduleType === "assignment"
					? await tryReleaseAssignmentGrade({
							payload,
							req: reqWithTransaction,
							courseActivityModuleLinkId: courseModuleLinkIdValue,
							enrollmentId: enrollmentIdValue,
						})
					: moduleType === "discussion"
						? await tryReleaseDiscussionGrade({
								payload,
								req: reqWithTransaction,
								courseActivityModuleLinkId: courseModuleLinkIdValue,
								enrollmentId: enrollmentIdValue,
							})
						: moduleType === "quiz"
							? await tryReleaseQuizGrade({
									payload,
									req: reqWithTransaction,
									courseActivityModuleLinkId: courseModuleLinkIdValue,
									enrollmentId: enrollmentIdValue,
								})
							: null;

			if (!releaseResult) {
				return badRequest({
					error: "Tipe modul tidak didukung untuk merilis nilai",
				});
			}

			if (!releaseResult.ok) {
				return badRequest({ error: releaseResult.error.message });
			}

			return ok({
				success: true,
				released: true,
				message: "Nilai berhasil dirilis",
			});
		});
	},
);

const useReleaseGrade = releaseGradeRpc.createHook<typeof releaseGradeAction>();

const removeGradeAction = removeGradeRpc.createAction(
	async ({ context, formData, params }) => {
		// params is used in the action option for URL generation
		void params;
		const { payload, payloadRequest } = context.get(globalContextKey);
		const userSession = context.get(userContextKey);
		const courseModuleContext = context.get(courseModuleContextKey);

		if (!userSession?.isAuthenticated) {
			return unauthorized({ error: "Tidak Diizinkan" });
		}

		if (!courseModuleContext) {
			return badRequest({ error: "Modul tidak ditemukan" });
		}

		// Check if user can grade submissions (same as viewing submissions)
		if (!courseModuleContext.permissions.canSeeSubmissions.allowed) {
			return unauthorized({
				error: "Anda tidak memiliki izin untuk menghapus nilai",
			});
		}

		const moduleType = courseModuleContext.type;

		// Handle transaction ID
		const transactionInfo = await handleTransactionId(payload, payloadRequest);

		return transactionInfo.tx(async ({ reqWithTransaction }) => {
			const id = formData.submissionId;

			// Remove grade based on module type
			if (moduleType === "assignment") {
				const removeGradeResult = await tryRemoveAssignmentSubmissionGrade({
					payload,
					req: reqWithTransaction,
					id,
				});

				if (!removeGradeResult.ok) {
					const errorMessage = String(removeGradeResult.error);
					return badRequest({ error: errorMessage });
				}

				return ok({
					success: true,
					submission: removeGradeResult.value,
					message: "Nilai berhasil dihapus",
				});
			} else if (moduleType === "quiz") {
				console.log("Remove grade for quiz not yet implemented", { id });
				return badRequest({
					error: "Penghapusan nilai kuis belum diterapkan",
				});
			} else if (moduleType === "discussion") {
				console.log("Remove grade for discussion not yet implemented", { id });
				return badRequest({
					error: "Penghapusan nilai diskusi belum diterapkan",
				});
			} else {
				return badRequest({
					error: "Tipe modul tidak didukung untuk menghapus nilai",
				});
			}
		});
	},
);

const useRemoveGrade = removeGradeRpc.createHook<typeof removeGradeAction>();

export {
	useDeleteSubmission,
	useGradeSubmission,
	useReleaseGrade,
	useRemoveGrade,
};

const [action] = createActionMap({
	[Action.DeleteSubmission]: deleteSubmissionAction,
	[Action.GradeSubmission]: gradeSubmissionAction,
	[Action.ReleaseGrade]: releaseGradeAction,
	[Action.RemoveGrade]: removeGradeAction,
});

export { action };

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
	const actionData = await serverAction();

	if (!actionData) return;

	if (
		actionData.status === StatusCode.BadRequest ||
		actionData.status === StatusCode.Unauthorized
	) {
		notifications.show({
			title: "Kesalahan",
			message: actionData.error,
			color: "red",
		});
	} else if (actionData.status === StatusCode.Ok) {
		// Determine which action succeeded based on the request method
		// This will be handled by the specific hooks
		notifications.show({
			title: "Berhasil",
			message: actionData.message,
			color: "green",
		});
	}

	return actionData;
}

export const ErrorBoundary = ({ error }: Route.ErrorBoundaryProps) => {
	return <DefaultErrorBoundary error={error} />;
};

// ============================================================================
// Main Component
// ============================================================================

export default function ModuleSubmissionsPage({
	loaderData,
}: Route.ComponentProps) {
	// Render submissions table
	const moduleName =
		loaderData.moduleSettings && "name" in loaderData.moduleSettings
			? loaderData.moduleSettings.name
			: null;
	const title = `${moduleName ?? loaderData.module.title} - ${loaderData.module.type === "quiz" ? "Hasil" : "Pengumpulan"} | ${loaderData.course.title} | GezyKBM`;

	return (
		<Container size="xl" py="xl">
			<title>{title}</title>
			<meta
				name="description"
				content={`${loaderData.module.title} pengumpulan`}
			/>
			<meta property="og:title" content={title} />
			<meta
				property="og:description"
				content={`${loaderData.module.title} pengumpulan`}
			/>

			{loaderData.moduleType === "assignment" ? (
				<AssignmentSubmissionTable
					courseId={loaderData.course.id}
					enrollments={loaderData.enrollments}
					canDelete={loaderData.canDelete}
					submissions={
						loaderData.submissions as Parameters<
							typeof AssignmentSubmissionTable
						>[0]["submissions"]
					}
					moduleLinkId={loaderData.moduleLinkId}
				/>
			) : loaderData.moduleType === "quiz" ? (
				<QuizSubmissionTable
					courseId={loaderData.course.id}
					enrollments={loaderData.enrollments}
					submissions={
						loaderData.submissions as Parameters<
							typeof QuizSubmissionTable
						>[0]["submissions"]
					}
					moduleLinkId={loaderData.moduleLinkId}
				/>
			) : loaderData.moduleType === "discussion" ? (
				<DiscussionSubmissionTable
					courseId={loaderData.course.id}
					enrollments={loaderData.enrollments}
					submissions={loaderData.submissions}
					moduleLinkId={loaderData.moduleLinkId}
				/>
			) : null}
		</Container>
	);
}
