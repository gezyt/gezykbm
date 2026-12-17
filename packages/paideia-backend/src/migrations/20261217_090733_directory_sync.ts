import { type MigrateDownArgs, type MigrateUpArgs, sql } from 'payload-db-mysql'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`CREATE TABLE \`directory_classes\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`directory_class_id\` varchar(255) NOT NULL,
  	\`code\` varchar(255) NOT NULL,
  	\`name\` longtext NOT NULL,
  	\`period_label\` longtext,
  	\`status\` longtext DEFAULT ('ACTIVE'),
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`directory_classes_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`directory_classes_directory_class_id_idx\` UNIQUE(\`directory_class_id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`directory_teacher_assignments\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`directory_assignment_id\` varchar(255) NOT NULL,
  	\`teacher_id\` int NOT NULL,
  	\`subject_code\` varchar(255),
  	\`class_code\` varchar(255),
  	\`period_label\` varchar(255),
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`directory_teacher_assignments_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`directory_teacher_assignments_directory_assignment_id_idx\` UNIQUE(\`directory_assignment_id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`directory_sync_runs\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`trigger\` longtext NOT NULL,
  	\`mode\` enum('simulasi','penuh') NOT NULL DEFAULT 'penuh',
  	\`status\` longtext NOT NULL,
  	\`counts\` json,
  	\`errors\` json,
  	\`message\` longtext,
  	\`started_at\` datetime(3),
  	\`finished_at\` datetime(3),
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`directory_sync_runs_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`directory_sync_state\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`last_version\` double,
  	\`central_version\` double,
  	\`last_checked_at\` datetime(3),
  	\`last_synced_at\` datetime(3),
  	\`status\` longtext,
  	\`failed_rows\` double DEFAULT 0,
  	\`auto_enabled\` boolean DEFAULT true,
  	\`message\` longtext,
  	\`last_trigger\` longtext,
  	\`initial_manual_sync_at\` datetime(3),
  	\`waiting_reported_version\` double,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`directory_sync_state_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`ALTER TABLE \`users\` ADD \`directory_status\` enum('aktif','nonaktif') DEFAULT 'aktif';`)
  await db.execute(sql`ALTER TABLE \`users\` ADD \`directory_class_code\` varchar(255);`)
  await db.execute(sql`ALTER TABLE \`course_categories\` ADD \`directory_code\` varchar(255);`)
  await db.execute(sql`ALTER TABLE \`course_categories\` ADD \`directory_subject_id\` varchar(255);`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`directory_classes_id\` int;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`directory_teacher_assignments_id\` int;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`directory_sync_runs_id\` int;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`directory_sync_state_id\` int;`)
  await db.execute(sql`ALTER TABLE \`course_categories\` ADD CONSTRAINT \`course_categories_directory_code_idx\` UNIQUE(\`directory_code\`);`)
  await db.execute(sql`ALTER TABLE \`directory_teacher_assignments\` ADD CONSTRAINT \`directory_teacher_assignments_teacher_id_users_id_fk\` FOREIGN KEY (\`teacher_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`CREATE INDEX \`directory_classes_code_idx\` ON \`directory_classes\` (\`code\`);`)
  await db.execute(sql`CREATE INDEX \`directory_classes_updated_at_idx\` ON \`directory_classes\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`directory_classes_created_at_idx\` ON \`directory_classes\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`directory_teacher_assignments_teacher_idx\` ON \`directory_teacher_assignments\` (\`teacher_id\`);`)
  await db.execute(sql`CREATE INDEX \`directory_teacher_assignments_subject_code_idx\` ON \`directory_teacher_assignments\` (\`subject_code\`);`)
  await db.execute(sql`CREATE INDEX \`directory_teacher_assignments_class_code_idx\` ON \`directory_teacher_assignments\` (\`class_code\`);`)
  await db.execute(sql`CREATE INDEX \`directory_teacher_assignments_period_label_idx\` ON \`directory_teacher_assignments\` (\`period_label\`);`)
  await db.execute(sql`CREATE INDEX \`directory_teacher_assignments_updated_at_idx\` ON \`directory_teacher_assignments\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`directory_teacher_assignments_created_at_idx\` ON \`directory_teacher_assignments\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`directory_sync_runs_updated_at_idx\` ON \`directory_sync_runs\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`directory_sync_runs_created_at_idx\` ON \`directory_sync_runs\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`directory_sync_state_updated_at_idx\` ON \`directory_sync_state\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`directory_sync_state_created_at_idx\` ON \`directory_sync_state\` (\`created_at\`);`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_directory_classes_fk\` FOREIGN KEY (\`directory_classes_id\`) REFERENCES \`directory_classes\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_directory_teacher_assignmen_fk\` FOREIGN KEY (\`directory_teacher_assignments_id\`) REFERENCES \`directory_teacher_assignments\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_directory_sync_runs_fk\` FOREIGN KEY (\`directory_sync_runs_id\`) REFERENCES \`directory_sync_runs\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_directory_sync_state_fk\` FOREIGN KEY (\`directory_sync_state_id\`) REFERENCES \`directory_sync_state\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`CREATE INDEX \`users_directory_class_code_idx\` ON \`users\` (\`directory_class_code\`);`)
  await db.execute(sql`CREATE INDEX \`course_categories_directory_subject_id_idx\` ON \`course_categories\` (\`directory_subject_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_directory_classes_id_idx\` ON \`payload_locked_documents_rels\` (\`directory_classes_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_directory_teacher_assignme_idx\` ON \`payload_locked_documents_rels\` (\`directory_teacher_assignments_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_directory_sync_runs_id_idx\` ON \`payload_locked_documents_rels\` (\`directory_sync_runs_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_directory_sync_state_id_idx\` ON \`payload_locked_documents_rels\` (\`directory_sync_state_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`SET FOREIGN_KEY_CHECKS = 0;`)
  await db.execute(sql`DROP TABLE \`directory_classes\`;`)
  await db.execute(sql`DROP TABLE \`directory_teacher_assignments\`;`)
  await db.execute(sql`DROP TABLE \`directory_sync_runs\`;`)
  await db.execute(sql`DROP TABLE \`directory_sync_state\`;`)
  await db.execute(sql`ALTER TABLE \`course_categories\` DROP INDEX \`course_categories_directory_code_idx\`;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` DROP FOREIGN KEY \`payload_locked_documents_rels_directory_classes_fk\`;
  `)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` DROP FOREIGN KEY \`payload_locked_documents_rels_directory_teacher_assignmen_fk\`;
  `)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` DROP FOREIGN KEY \`payload_locked_documents_rels_directory_sync_runs_fk\`;
  `)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` DROP FOREIGN KEY \`payload_locked_documents_rels_directory_sync_state_fk\`;
  `)
  await db.execute(sql`DROP INDEX \`users_directory_class_code_idx\` ON \`users\`;`)
  await db.execute(sql`DROP INDEX \`course_categories_directory_subject_id_idx\` ON \`course_categories\`;`)
  await db.execute(sql`DROP INDEX \`payload_locked_documents_rels_directory_classes_id_idx\` ON \`payload_locked_documents_rels\`;`)
  await db.execute(sql`DROP INDEX \`payload_locked_documents_rels_directory_teacher_assignme_idx\` ON \`payload_locked_documents_rels\`;`)
  await db.execute(sql`DROP INDEX \`payload_locked_documents_rels_directory_sync_runs_id_idx\` ON \`payload_locked_documents_rels\`;`)
  await db.execute(sql`DROP INDEX \`payload_locked_documents_rels_directory_sync_state_id_idx\` ON \`payload_locked_documents_rels\`;`)
  await db.execute(sql`ALTER TABLE \`users\` DROP COLUMN \`directory_status\`;`)
  await db.execute(sql`ALTER TABLE \`users\` DROP COLUMN \`directory_class_code\`;`)
  await db.execute(sql`ALTER TABLE \`course_categories\` DROP COLUMN \`directory_code\`;`)
  await db.execute(sql`ALTER TABLE \`course_categories\` DROP COLUMN \`directory_subject_id\`;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` DROP COLUMN \`directory_classes_id\`;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` DROP COLUMN \`directory_teacher_assignments_id\`;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` DROP COLUMN \`directory_sync_runs_id\`;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` DROP COLUMN \`directory_sync_state_id\`;`)
  await db.execute(sql`SET FOREIGN_KEY_CHECKS = 1;`)
}
