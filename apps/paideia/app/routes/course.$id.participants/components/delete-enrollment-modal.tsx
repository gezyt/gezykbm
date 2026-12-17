import { ActionIcon } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { useDeleteEnrollment } from "../route";

interface DeleteEnrollmentButtonProps {
	enrollmentId: number;
	courseId: number;
}

export function DeleteEnrollmentButton({
	enrollmentId,
	courseId,
}: DeleteEnrollmentButtonProps) {
	const { submit: deleteEnrollment, isLoading: isDeleting } =
		useDeleteEnrollment();

	const handleDelete = async () => {
		const confirmed = window.confirm(
			"Apakah Anda yakin ingin menghapus pendaftaran ini? Tindakan ini tidak dapat dibatalkan.",
		);
		if (!confirmed) return;

		await deleteEnrollment({
			values: {
				enrollmentId: enrollmentId,
			},
			params: { courseId: courseId },
		});
	};

	return (
		<ActionIcon
			variant="light"
			color="red"
			size="md"
			aria-label="Hapus pendaftaran"
			onClick={handleDelete}
			loading={isDeleting}
		>
			<IconTrash size={16} />
		</ActionIcon>
	);
}
