import { Container, Paper, Stack, Text, Title } from "@mantine/core";

export default function ModulesPage() {
	return (
		<Container size="md" py="xl">
			<title>Modul Aktivitas | GezyKBM</title>
			<meta name="description" content="Kelola modul aktivitas Anda" />
			<meta property="og:title" content="Modul Aktivitas | GezyKBM" />
			<meta property="og:description" content="Kelola modul aktivitas Anda" />

			<Paper withBorder shadow="md" p="xl" radius="md">
				<Stack gap="md" align="center" py="xl">
					<Title order={2}>Modul Aktivitas</Title>
					<Text size="lg" c="dimmed" ta="center">
						Pilih modul dari daftar di kiri untuk melihat atau mengubahnya.
					</Text>
					<Text size="sm" c="dimmed" ta="center">
						Anda juga dapat membuat modul baru dengan mengklik tombol +.
					</Text>
				</Stack>
			</Paper>
		</Container>
	);
}
