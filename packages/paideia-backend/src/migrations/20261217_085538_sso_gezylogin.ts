import { type MigrateDownArgs, type MigrateUpArgs, sql } from 'payload-db-mysql'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE \`users\` ADD \`gezy_username\` varchar(255);`)
  await db.execute(sql`ALTER TABLE \`users\` ADD \`directory_user_id\` varchar(255);`)
  await db.execute(sql`ALTER TABLE \`users\` ADD CONSTRAINT \`users_gezy_username_idx\` UNIQUE(\`gezy_username\`);`)
  await db.execute(sql`CREATE INDEX \`users_directory_user_id_idx\` ON \`users\` (\`directory_user_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE \`users\` DROP INDEX \`users_gezy_username_idx\`;`)
  await db.execute(sql`DROP INDEX \`users_directory_user_id_idx\` ON \`users\`;`)
  await db.execute(sql`ALTER TABLE \`users\` DROP COLUMN \`gezy_username\`;`)
  await db.execute(sql`ALTER TABLE \`users\` DROP COLUMN \`directory_user_id\`;`)
}
