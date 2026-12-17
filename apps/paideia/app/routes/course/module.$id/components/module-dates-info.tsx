import { Group, Paper, Stack, Text, Title } from "@mantine/core";
import { IconCalendar, IconClock, IconInfoCircle } from "@tabler/icons-react";
import { formatDateTimeForDisplay } from "app/utils/date-utils";
import type { Route } from "../route";

interface ModuleDatesInfoProps {
	settings: Route.ComponentProps["loaderData"]["settings"];
}

// Helper to format module settings with date strings
// Only assignment, quiz, and discussion have dates to display
const formatModuleSettingsForDisplay = (
	settings: Route.ComponentProps["loaderData"]["settings"],
) => {
	if (!settings) return null;

	const now = new Date();

	if (settings.type === "assignment") {
		return {
			type: "assignment" as const,
			name: settings.name,
			dates: [
				settings.allowSubmissionsFrom && {
					label: "Tersedia mulai",
					value: formatDateTimeForDisplay(settings.allowSubmissionsFrom, {
						includeWeekday: true,
						style: "dayjs",
					}),
					isOverdue: false,
				},
				settings.dueDate && {
					label: "Tenggat",
					value: formatDateTimeForDisplay(settings.dueDate, {
						includeWeekday: true,
						style: "dayjs",
					}),
					isOverdue: new Date(settings.dueDate) < now,
				},
				settings.cutoffDate && {
					label: "Tenggat akhir",
					value: formatDateTimeForDisplay(settings.cutoffDate, {
						includeWeekday: true,
						style: "dayjs",
					}),
					isOverdue: new Date(settings.cutoffDate) < now,
				},
			].filter(Boolean),
		};
	}

	if (settings.type === "quiz") {
		return {
			type: "quiz" as const,
			name: settings.name,
			dates: [
				settings.openingTime && {
					label: "Dibuka",
					value: formatDateTimeForDisplay(settings.openingTime, {
						includeWeekday: true,
						style: "dayjs",
					}),
					isOverdue: false,
				},
				settings.closingTime && {
					label: "Ditutup",
					value: formatDateTimeForDisplay(settings.closingTime, {
						includeWeekday: true,
						style: "dayjs",
					}),
					isOverdue: new Date(settings.closingTime) < now,
				},
			].filter(Boolean),
		};
	}

	if (settings.type === "discussion") {
		return {
			type: "discussion" as const,
			name: settings.name,
			dates: [
				settings.dueDate && {
					label: "Tenggat",
					value: formatDateTimeForDisplay(settings.dueDate, {
						includeWeekday: true,
						style: "dayjs",
					}),
					isOverdue: new Date(settings.dueDate) < now,
				},
				settings.cutoffDate && {
					label: "Tenggat akhir",
					value: formatDateTimeForDisplay(settings.cutoffDate, {
						includeWeekday: true,
						style: "dayjs",
					}),
					isOverdue: new Date(settings.cutoffDate) < now,
				},
			].filter(Boolean),
		};
	}

	return null;
};

export function ModuleDatesInfo({ settings }: ModuleDatesInfoProps) {
	const moduleSettings = formatModuleSettingsForDisplay(settings);
	if (!moduleSettings || moduleSettings.dates.length === 0) return null;

	return (
		<Paper withBorder p="md" radius="md">
			<Stack gap="sm">
				<Group gap="xs">
					<IconInfoCircle size={20} />
					<Title order={5}>Tanggal Penting</Title>
				</Group>

				<Stack gap="xs">
					{moduleSettings.dates.map((dateInfo) => (
						<Group gap="xs" key={dateInfo.label}>
							{dateInfo.label.includes("Dibuka") ||
							dateInfo.label.includes("Tersedia") ? (
								<IconCalendar size={16} />
							) : (
								<IconClock size={16} />
							)}
							<Text
								size="sm"
								fw={500}
								c={dateInfo.isOverdue ? "red" : undefined}
							>
								{dateInfo.label}:
							</Text>
							<Text size="sm" c={dateInfo.isOverdue ? "red" : undefined}>
								{dateInfo.value}
								{dateInfo.isOverdue &&
									(dateInfo.label.includes("Ditutup") ||
									dateInfo.label.includes("akhir")
										? " (Ditutup)"
										: " (Terlambat)")}
							</Text>
						</Group>
					))}
				</Stack>
			</Stack>
		</Paper>
	);
}
