import { type MigrateDownArgs, type MigrateUpArgs, sql } from 'payload-db-mysql'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`CREATE TABLE \`users_sessions\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`created_at\` datetime(3),
  	\`expires_at\` datetime(3) NOT NULL,
  	CONSTRAINT \`users_sessions_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`users\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`first_name\` longtext,
  	\`last_name\` longtext,
  	\`role\` enum('admin','content-manager','analytics-viewer','instructor','student') DEFAULT 'student',
  	\`bio\` longtext,
  	\`theme\` enum('light','dark') NOT NULL DEFAULT 'light',
  	\`direction\` enum('ltr','rtl') NOT NULL DEFAULT 'ltr',
  	\`avatar_id\` int,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`email\` varchar(255) NOT NULL,
  	\`reset_password_token\` longtext,
  	\`reset_password_expiration\` datetime(3),
  	\`salt\` longtext,
  	\`hash\` longtext,
  	\`reset_password_requested_at\` datetime(3),
  	\`_verified\` boolean,
  	\`_verificationtoken\` longtext,
  	\`login_attempts\` double DEFAULT 0,
  	\`lock_until\` datetime(3),
  	CONSTRAINT \`users_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`users_email_idx\` UNIQUE(\`email\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`courses_recurring_schedules_days_of_week\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` varchar(255) NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`day\` double NOT NULL,
  	CONSTRAINT \`courses_recurring_schedules_days_of_week_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`courses_recurring_schedules\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`start_time\` longtext NOT NULL,
  	\`end_time\` longtext NOT NULL,
  	\`start_date\` datetime(3),
  	\`end_date\` datetime(3),
  	CONSTRAINT \`courses_recurring_schedules_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`courses_specific_dates\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`date\` datetime(3) NOT NULL,
  	\`start_time\` longtext NOT NULL,
  	\`end_time\` longtext NOT NULL,
  	CONSTRAINT \`courses_specific_dates_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`courses_tags\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`tag\` longtext,
  	CONSTRAINT \`courses_tags_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`courses\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`title\` longtext NOT NULL,
  	\`slug\` varchar(255) NOT NULL,
  	\`description\` longtext NOT NULL,
  	\`status\` enum('draft','published','archived') NOT NULL DEFAULT 'draft',
  	\`thumbnail_id\` int,
  	\`created_by_id\` int NOT NULL,
  	\`category_id\` int,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`courses_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`courses_slug_idx\` UNIQUE(\`slug\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`courses_rels\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`order\` int,
  	\`parent_id\` int NOT NULL,
  	\`path\` varchar(255) NOT NULL,
  	\`media_id\` int,
  	CONSTRAINT \`courses_rels_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`course_sections\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`course_id\` int NOT NULL,
  	\`title\` longtext NOT NULL,
  	\`description\` longtext,
  	\`parent_section_id\` int,
  	\`content_order\` double NOT NULL DEFAULT 0,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`course_sections_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`course_categories\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`name\` longtext NOT NULL,
  	\`parent_id\` int,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`course_categories_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`category_role_assignments\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`user_id\` int NOT NULL,
  	\`category_id\` int NOT NULL,
  	\`role\` enum('category-admin','category-coordinator','category-reviewer') NOT NULL,
  	\`assigned_by_id\` int NOT NULL,
  	\`assigned_at\` datetime(3),
  	\`notes\` longtext,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`category_role_assignments_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`user_category_idx\` UNIQUE(\`user_id\`,\`category_id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`enrollments\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`user_id\` int NOT NULL,
  	\`course_id\` int NOT NULL,
  	\`role\` enum('student','teacher','ta','manager') NOT NULL,
  	\`status\` enum('active','inactive','completed','dropped') NOT NULL DEFAULT 'active',
  	\`enrolled_at\` datetime(3),
  	\`completed_at\` datetime(3),
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`enrollments_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`user_course_idx\` UNIQUE(\`user_id\`,\`course_id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`enrollments_rels\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`order\` int,
  	\`parent_id\` int NOT NULL,
  	\`path\` varchar(255) NOT NULL,
  	\`groups_id\` int,
  	CONSTRAINT \`enrollments_rels_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`activity_modules\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`owner_id\` int NOT NULL,
  	\`title\` longtext NOT NULL,
  	\`description\` longtext,
  	\`type\` enum('page','whiteboard','file','assignment','quiz','discussion') NOT NULL,
  	\`created_by_id\` int NOT NULL,
  	\`page_id\` int,
  	\`whiteboard_id\` int,
  	\`assignment_id\` int,
  	\`quiz_id\` int,
  	\`discussion_id\` int,
  	\`file_id\` int,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`activity_modules_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`activity_module_grants\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`activity_module_id\` int NOT NULL,
  	\`granted_to_id\` int NOT NULL,
  	\`granted_by_id\` int NOT NULL,
  	\`granted_at\` datetime(3) NOT NULL,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`activity_module_grants_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`activityModule_grantedTo_idx\` UNIQUE(\`activity_module_id\`,\`granted_to_id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`pages\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`created_by_id\` int NOT NULL,
  	\`content\` longtext,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`pages_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`pages_rels\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`order\` int,
  	\`parent_id\` int NOT NULL,
  	\`path\` varchar(255) NOT NULL,
  	\`media_id\` int,
  	CONSTRAINT \`pages_rels_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`whiteboards\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`content\` longtext,
  	\`created_by_id\` int NOT NULL,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`whiteboards_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`assignments_allowed_file_types\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`extension\` longtext NOT NULL,
  	\`mime_type\` longtext NOT NULL,
  	CONSTRAINT \`assignments_allowed_file_types_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`assignments\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`title\` longtext NOT NULL,
  	\`description\` longtext,
  	\`instructions\` longtext,
  	\`max_file_size\` double DEFAULT 10,
  	\`max_files\` double DEFAULT 1,
  	\`require_text_submission\` boolean DEFAULT true,
  	\`require_file_submission\` boolean DEFAULT true,
  	\`created_by_id\` int NOT NULL,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`assignments_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`quizzes\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`title\` longtext NOT NULL,
  	\`description\` longtext,
  	\`instructions\` longtext,
  	\`raw_quiz_config\` json NOT NULL,
  	\`created_by_id\` int NOT NULL,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`quizzes_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`discussions_pinned_threads\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`thread_id\` int NOT NULL,
  	\`pinned_at\` datetime(3) NOT NULL,
  	\`pinned_by_id\` int NOT NULL,
  	CONSTRAINT \`discussions_pinned_threads_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`discussions\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`title\` longtext NOT NULL,
  	\`description\` longtext,
  	\`instructions\` longtext,
  	\`due_date\` datetime(3),
  	\`require_thread\` boolean DEFAULT true,
  	\`require_replies\` boolean DEFAULT true,
  	\`min_replies\` double DEFAULT 2,
  	\`min_words_per_post\` double DEFAULT 50,
  	\`allow_attachments\` boolean DEFAULT true,
  	\`allow_upvotes\` boolean DEFAULT true,
  	\`allow_editing\` boolean DEFAULT true,
  	\`allow_deletion\` boolean DEFAULT false,
  	\`moderation_required\` boolean DEFAULT false,
  	\`anonymous_posting\` boolean DEFAULT false,
  	\`group_discussion\` boolean DEFAULT false,
  	\`max_group_size\` double,
  	\`thread_sorting\` enum('recent','upvoted','active','alphabetical') DEFAULT 'recent',
  	\`created_by_id\` int NOT NULL,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`discussions_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`course_activity_module_links\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`course_id\` int NOT NULL,
  	\`activity_module_id\` int NOT NULL,
  	\`section_id\` int NOT NULL,
  	\`content_order\` double NOT NULL DEFAULT 0,
  	\`settings\` json,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`course_activity_module_links_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`media\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`alt\` longtext,
  	\`caption\` longtext,
  	\`created_by_id\` int NOT NULL,
  	\`_objectkey\` longtext,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`url\` longtext,
  	\`thumbnail_u_r_l\` longtext,
  	\`filename\` varchar(255),
  	\`mime_type\` longtext,
  	\`filesize\` double,
  	\`width\` double,
  	\`height\` double,
  	\`focal_x\` double,
  	\`focal_y\` double,
  	CONSTRAINT \`media_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`media_filename_idx\` UNIQUE(\`filename\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`notes\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`created_by_id\` int NOT NULL,
  	\`content\` longtext NOT NULL,
  	\`is_public\` boolean DEFAULT false,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`notes_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`notes_rels\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`order\` int,
  	\`parent_id\` int NOT NULL,
  	\`path\` varchar(255) NOT NULL,
  	\`media_id\` int,
  	CONSTRAINT \`notes_rels_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`gradebooks\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`course_id\` int NOT NULL,
  	\`enabled\` boolean DEFAULT true,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`gradebooks_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`course_idx\` UNIQUE(\`course_id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`gradebook_categories\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`gradebook_id\` int NOT NULL,
  	\`parent_id\` int,
  	\`name\` longtext NOT NULL,
  	\`description\` longtext,
  	\`weight\` double,
  	\`extra_credit\` boolean DEFAULT false,
  	\`sort_order\` double NOT NULL,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`gradebook_categories_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`gradebook_items\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`gradebook_id\` int NOT NULL,
  	\`category_id\` int,
  	\`name\` longtext NOT NULL,
  	\`sort_order\` double NOT NULL,
  	\`description\` longtext,
  	\`activity_module_id\` int,
  	\`max_grade\` double NOT NULL DEFAULT 100,
  	\`min_grade\` double NOT NULL DEFAULT 0,
  	\`weight\` double,
  	\`extra_credit\` boolean DEFAULT false,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`gradebook_items_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`assignment_submissions_attachments\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`file_id\` int NOT NULL,
  	\`description\` longtext,
  	CONSTRAINT \`assignment_submissions_attachments_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`assignment_submissions\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`course_module_link_id\` int NOT NULL,
  	\`student_id\` int NOT NULL,
  	\`enrollment_id\` int NOT NULL,
  	\`attempt_number\` double NOT NULL DEFAULT 1,
  	\`status\` enum('draft','submitted','graded','returned') NOT NULL DEFAULT 'draft',
  	\`submitted_at\` datetime(3),
  	\`grade\` double,
  	\`feedback\` longtext,
  	\`graded_by_id\` int,
  	\`graded_at\` datetime(3),
  	\`content\` longtext,
  	\`is_late\` boolean DEFAULT false,
  	\`time_spent\` double,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`assignment_submissions_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`courseModuleLink_student_attemptNumber_idx\` UNIQUE(\`course_module_link_id\`,\`student_id\`,\`attempt_number\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`quiz_submissions_answers_multiple_choice_answers\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` varchar(255) NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`option\` longtext NOT NULL,
  	\`is_selected\` boolean DEFAULT false,
  	CONSTRAINT \`quiz_submissions_answers_multiple_choice_answers_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`quiz_submissions_answers\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`question_id\` longtext NOT NULL,
  	\`question_text\` longtext,
  	\`question_type\` enum('multiple_choice','true_false','short_answer','essay','fill_blank') NOT NULL,
  	\`selected_answer\` longtext,
  	\`is_correct\` boolean,
  	\`points_earned\` double,
  	\`max_points\` double,
  	\`feedback\` longtext,
  	CONSTRAINT \`quiz_submissions_answers_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`quiz_submissions_flagged_questions\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`question_id\` longtext NOT NULL,
  	CONSTRAINT \`quiz_submissions_flagged_questions_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`quiz_submissions_completed_nested_quizzes\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`nested_quiz_id\` longtext NOT NULL,
  	\`started_at\` datetime(3),
  	\`completed_at\` datetime(3),
  	CONSTRAINT \`quiz_submissions_completed_nested_quizzes_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`quiz_submissions\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`course_module_link_id\` int NOT NULL,
  	\`student_id\` int NOT NULL,
  	\`enrollment_id\` int NOT NULL,
  	\`attempt_number\` double NOT NULL DEFAULT 1,
  	\`status\` enum('in_progress','completed','graded','returned') NOT NULL DEFAULT 'in_progress',
  	\`is_preview\` boolean DEFAULT false,
  	\`started_at\` datetime(3),
  	\`submitted_at\` datetime(3),
  	\`time_spent\` double,
  	\`total_score\` double,
  	\`max_score\` double,
  	\`percentage\` double,
  	\`is_late\` boolean DEFAULT false,
  	\`auto_graded\` boolean DEFAULT false,
  	\`grade\` double,
  	\`feedback\` longtext,
  	\`graded_by_id\` int,
  	\`graded_at\` datetime(3),
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`quiz_submissions_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`courseModuleLink_student_attemptNumber_1_idx\` UNIQUE(\`course_module_link_id\`,\`student_id\`,\`attempt_number\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`discussion_submissions_attachments\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`file_id\` int NOT NULL,
  	\`description\` longtext,
  	CONSTRAINT \`discussion_submissions_attachments_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`discussion_submissions_upvotes\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`user_id\` int NOT NULL,
  	\`upvoted_at\` datetime(3) NOT NULL,
  	CONSTRAINT \`discussion_submissions_upvotes_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`discussion_submissions\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`course_module_link_id\` int NOT NULL,
  	\`student_id\` int NOT NULL,
  	\`enrollment_id\` int NOT NULL,
  	\`parent_thread_id\` int,
  	\`post_type\` enum('thread','reply','comment') NOT NULL DEFAULT 'thread',
  	\`title\` longtext,
  	\`content\` longtext NOT NULL,
  	\`status\` enum('draft','published','hidden','deleted') NOT NULL DEFAULT 'published',
  	\`published_at\` datetime(3),
  	\`edited_at\` datetime(3),
  	\`is_edited\` boolean DEFAULT false,
  	\`last_activity_at\` datetime(3),
  	\`is_pinned\` boolean DEFAULT false,
  	\`is_locked\` boolean DEFAULT false,
  	\`grade\` double,
  	\`feedback\` longtext,
  	\`graded_by_id\` int,
  	\`graded_at\` datetime(3),
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`discussion_submissions_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`course_grade_tables_grade_letters\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`letter\` longtext NOT NULL,
  	\`minimum_percentage\` double NOT NULL,
  	CONSTRAINT \`course_grade_tables_grade_letters_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`course_grade_tables\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`course_id\` int NOT NULL,
  	\`is_active\` boolean DEFAULT true,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`course_grade_tables_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`course_1_idx\` UNIQUE(\`course_id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`groups\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`name\` longtext NOT NULL,
  	\`course_id\` int NOT NULL,
  	\`parent_id\` int,
  	\`path\` varchar(255) NOT NULL,
  	\`description\` longtext,
  	\`color\` longtext,
  	\`max_members\` double,
  	\`is_active\` boolean DEFAULT true,
  	\`metadata\` json,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`groups_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`groups_path_idx\` UNIQUE(\`path\`),
  	CONSTRAINT \`course_path_idx\` UNIQUE(\`course_id\`,\`path\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`user_grades_adjustments\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`type\` enum('bonus','penalty','late_deduction','participation','curve','other') NOT NULL,
  	\`points\` double NOT NULL,
  	\`reason\` longtext NOT NULL,
  	\`applied_by_id\` int NOT NULL,
  	\`applied_at\` datetime(3) NOT NULL,
  	\`is_active\` boolean DEFAULT true,
  	CONSTRAINT \`user_grades_adjustments_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`user_grades\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`enrollment_id\` int NOT NULL,
  	\`gradebook_item_id\` int NOT NULL,
  	\`submission_type\` enum('assignment','quiz','discussion','manual') DEFAULT 'manual',
  	\`base_grade\` double,
  	\`base_grade_source\` enum('submission','manual') DEFAULT 'manual',
  	\`is_overridden\` boolean DEFAULT false,
  	\`override_grade\` double,
  	\`override_reason\` longtext,
  	\`overridden_by_id\` int,
  	\`overridden_at\` datetime(3),
  	\`feedback\` longtext,
  	\`graded_by_id\` int,
  	\`graded_at\` datetime(3),
  	\`submitted_at\` datetime(3),
  	\`status\` enum('draft','graded','returned') DEFAULT 'draft',
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`user_grades_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`enrollment_gradebookItem_idx\` UNIQUE(\`enrollment_id\`,\`gradebook_item_id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`user_grades_rels\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`order\` int,
  	\`parent_id\` int NOT NULL,
  	\`path\` varchar(255) NOT NULL,
  	\`assignment_submissions_id\` int,
  	\`quiz_submissions_id\` int,
  	\`discussion_submissions_id\` int,
  	CONSTRAINT \`user_grades_rels_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`files\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`created_by_id\` int NOT NULL,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`files_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`files_rels\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`order\` int,
  	\`parent_id\` int NOT NULL,
  	\`path\` varchar(255) NOT NULL,
  	\`media_id\` int,
  	CONSTRAINT \`files_rels_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`search\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`title\` longtext,
  	\`priority\` double,
  	\`meta\` longtext,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`search_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`search_rels\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`order\` int,
  	\`parent_id\` int NOT NULL,
  	\`path\` varchar(255) NOT NULL,
  	\`users_id\` int,
  	\`courses_id\` int,
  	CONSTRAINT \`search_rels_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`payload_kv\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`key\` varchar(255) NOT NULL,
  	\`data\` json NOT NULL,
  	CONSTRAINT \`payload_kv_id\` PRIMARY KEY(\`id\`),
  	CONSTRAINT \`payload_kv_key_idx\` UNIQUE(\`key\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`payload_jobs_log\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`executed_at\` datetime(3) NOT NULL,
  	\`completed_at\` datetime(3) NOT NULL,
  	\`task_slug\` enum('inline','sandboxReset','autoSubmitQuiz') NOT NULL,
  	\`task_i_d\` longtext NOT NULL,
  	\`input\` json,
  	\`output\` json,
  	\`state\` enum('failed','succeeded') NOT NULL,
  	\`error\` json,
  	CONSTRAINT \`payload_jobs_log_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`payload_jobs\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`input\` json,
  	\`completed_at\` datetime(3),
  	\`total_tried\` double DEFAULT 0,
  	\`has_error\` boolean DEFAULT false,
  	\`error\` json,
  	\`task_slug\` enum('inline','sandboxReset','autoSubmitQuiz'),
  	\`queue\` varchar(255) DEFAULT 'default',
  	\`wait_until\` datetime(3),
  	\`processing\` boolean DEFAULT false,
  	\`meta\` json,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`payload_jobs_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`payload_locked_documents\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`global_slug\` varchar(255),
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`payload_locked_documents_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`payload_locked_documents_rels\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`order\` int,
  	\`parent_id\` int NOT NULL,
  	\`path\` varchar(255) NOT NULL,
  	\`users_id\` int,
  	\`courses_id\` int,
  	\`course_sections_id\` int,
  	\`course_categories_id\` int,
  	\`category_role_assignments_id\` int,
  	\`enrollments_id\` int,
  	\`activity_modules_id\` int,
  	\`activity_module_grants_id\` int,
  	\`pages_id\` int,
  	\`whiteboards_id\` int,
  	\`assignments_id\` int,
  	\`quizzes_id\` int,
  	\`discussions_id\` int,
  	\`course_activity_module_links_id\` int,
  	\`media_id\` int,
  	\`notes_id\` int,
  	\`gradebooks_id\` int,
  	\`gradebook_categories_id\` int,
  	\`gradebook_items_id\` int,
  	\`assignment_submissions_id\` int,
  	\`quiz_submissions_id\` int,
  	\`discussion_submissions_id\` int,
  	\`course_grade_tables_id\` int,
  	\`groups_id\` int,
  	\`user_grades_id\` int,
  	\`files_id\` int,
  	\`search_id\` int,
  	CONSTRAINT \`payload_locked_documents_rels_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`payload_preferences\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`key\` varchar(255),
  	\`value\` json,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`payload_preferences_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`payload_preferences_rels\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`order\` int,
  	\`parent_id\` int NOT NULL,
  	\`path\` varchar(255) NOT NULL,
  	\`users_id\` int,
  	CONSTRAINT \`payload_preferences_rels_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`payload_migrations\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`name\` longtext,
  	\`batch\` double,
  	\`updated_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	\`created_at\` datetime(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP(3)),
  	CONSTRAINT \`payload_migrations_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`system_grade_table_grade_letters\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`letter\` longtext NOT NULL,
  	\`minimum_percentage\` double NOT NULL,
  	CONSTRAINT \`system_grade_table_grade_letters_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`system_grade_table\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`max_category_depth\` double,
  	\`updated_at\` datetime(3),
  	\`created_at\` datetime(3),
  	CONSTRAINT \`system_grade_table_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`registration_settings\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`disable_registration\` boolean DEFAULT false,
  	\`show_registration_button\` boolean DEFAULT true,
  	\`updated_at\` datetime(3),
  	\`created_at\` datetime(3),
  	CONSTRAINT \`registration_settings_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`maintenance_settings\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`maintenance_mode\` boolean DEFAULT false,
  	\`updated_at\` datetime(3),
  	\`created_at\` datetime(3),
  	CONSTRAINT \`maintenance_settings_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`site_policies\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`user_media_storage_total\` double DEFAULT 10737418240,
  	\`site_upload_limit\` double DEFAULT 20971520,
  	\`updated_at\` datetime(3),
  	\`created_at\` datetime(3),
  	CONSTRAINT \`site_policies_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`appearance_settings_additional_css_stylesheets\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`url\` longtext NOT NULL,
  	CONSTRAINT \`appearance_settings_additional_css_stylesheets_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`appearance_settings\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`color\` enum('blue','pink','indigo','green','orange','gray','grape','cyan','lime','red','violet','teal','yellow') DEFAULT 'blue',
  	\`radius\` enum('xs','sm','md','lg','xl') DEFAULT 'sm',
  	\`logo_light_id\` int,
  	\`logo_dark_id\` int,
  	\`compact_logo_light_id\` int,
  	\`compact_logo_dark_id\` int,
  	\`favicon_light_id\` int,
  	\`favicon_dark_id\` int,
  	\`updated_at\` datetime(3),
  	\`created_at\` datetime(3),
  	CONSTRAINT \`appearance_settings_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`analytics_settings_additional_js_scripts\` (
  	\`_order\` int NOT NULL,
  	\`_parent_id\` int NOT NULL,
  	\`id\` varchar(255) NOT NULL,
  	\`src\` longtext NOT NULL,
  	\`defer\` boolean DEFAULT false,
  	\`async\` boolean DEFAULT false,
  	\`data_website_id\` longtext,
  	\`data_domain\` longtext,
  	\`data_site\` longtext,
  	\`data_measurement_id\` longtext,
  	CONSTRAINT \`analytics_settings_additional_js_scripts_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`analytics_settings\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`updated_at\` datetime(3),
  	\`created_at\` datetime(3),
  	CONSTRAINT \`analytics_settings_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`CREATE TABLE \`payload_jobs_stats\` (
  	\`id\` int AUTO_INCREMENT NOT NULL,
  	\`stats\` json,
  	\`updated_at\` datetime(3),
  	\`created_at\` datetime(3),
  	CONSTRAINT \`payload_jobs_stats_id\` PRIMARY KEY(\`id\`)
  );
  `)
  await db.execute(sql`ALTER TABLE \`users_sessions\` ADD CONSTRAINT \`users_sessions_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`users\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`users\` ADD CONSTRAINT \`users_avatar_id_media_id_fk\` FOREIGN KEY (\`avatar_id\`) REFERENCES \`media\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`courses_recurring_schedules_days_of_week\` ADD CONSTRAINT \`courses_recurring_schedules_days_of_week_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`courses_recurring_schedules\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`courses_recurring_schedules\` ADD CONSTRAINT \`courses_recurring_schedules_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`courses_specific_dates\` ADD CONSTRAINT \`courses_specific_dates_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`courses_tags\` ADD CONSTRAINT \`courses_tags_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`courses\` ADD CONSTRAINT \`courses_thumbnail_id_media_id_fk\` FOREIGN KEY (\`thumbnail_id\`) REFERENCES \`media\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`courses\` ADD CONSTRAINT \`courses_created_by_id_users_id_fk\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`courses\` ADD CONSTRAINT \`courses_category_id_course_categories_id_fk\` FOREIGN KEY (\`category_id\`) REFERENCES \`course_categories\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`courses_rels\` ADD CONSTRAINT \`courses_rels_parent_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`courses_rels\` ADD CONSTRAINT \`courses_rels_media_fk\` FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`course_sections\` ADD CONSTRAINT \`course_sections_course_id_courses_id_fk\` FOREIGN KEY (\`course_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`course_sections\` ADD CONSTRAINT \`course_sections_parent_section_id_course_sections_id_fk\` FOREIGN KEY (\`parent_section_id\`) REFERENCES \`course_sections\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`course_categories\` ADD CONSTRAINT \`course_categories_parent_id_course_categories_id_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`course_categories\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`category_role_assignments\` ADD CONSTRAINT \`category_role_assignments_user_id_users_id_fk\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`category_role_assignments\` ADD CONSTRAINT \`category_role_assignments_category_id_course_categories_id_fk\` FOREIGN KEY (\`category_id\`) REFERENCES \`course_categories\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`category_role_assignments\` ADD CONSTRAINT \`category_role_assignments_assigned_by_id_users_id_fk\` FOREIGN KEY (\`assigned_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`enrollments\` ADD CONSTRAINT \`enrollments_user_id_users_id_fk\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`enrollments\` ADD CONSTRAINT \`enrollments_course_id_courses_id_fk\` FOREIGN KEY (\`course_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`enrollments_rels\` ADD CONSTRAINT \`enrollments_rels_parent_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`enrollments\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`enrollments_rels\` ADD CONSTRAINT \`enrollments_rels_groups_fk\` FOREIGN KEY (\`groups_id\`) REFERENCES \`groups\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`activity_modules\` ADD CONSTRAINT \`activity_modules_owner_id_users_id_fk\` FOREIGN KEY (\`owner_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`activity_modules\` ADD CONSTRAINT \`activity_modules_created_by_id_users_id_fk\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`activity_modules\` ADD CONSTRAINT \`activity_modules_page_id_pages_id_fk\` FOREIGN KEY (\`page_id\`) REFERENCES \`pages\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`activity_modules\` ADD CONSTRAINT \`activity_modules_whiteboard_id_whiteboards_id_fk\` FOREIGN KEY (\`whiteboard_id\`) REFERENCES \`whiteboards\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`activity_modules\` ADD CONSTRAINT \`activity_modules_assignment_id_assignments_id_fk\` FOREIGN KEY (\`assignment_id\`) REFERENCES \`assignments\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`activity_modules\` ADD CONSTRAINT \`activity_modules_quiz_id_quizzes_id_fk\` FOREIGN KEY (\`quiz_id\`) REFERENCES \`quizzes\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`activity_modules\` ADD CONSTRAINT \`activity_modules_discussion_id_discussions_id_fk\` FOREIGN KEY (\`discussion_id\`) REFERENCES \`discussions\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`activity_modules\` ADD CONSTRAINT \`activity_modules_file_id_files_id_fk\` FOREIGN KEY (\`file_id\`) REFERENCES \`files\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`activity_module_grants\` ADD CONSTRAINT \`activity_module_grants_activity_module_id_activity_modules_id_fk\` FOREIGN KEY (\`activity_module_id\`) REFERENCES \`activity_modules\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`activity_module_grants\` ADD CONSTRAINT \`activity_module_grants_granted_to_id_users_id_fk\` FOREIGN KEY (\`granted_to_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`activity_module_grants\` ADD CONSTRAINT \`activity_module_grants_granted_by_id_users_id_fk\` FOREIGN KEY (\`granted_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`pages\` ADD CONSTRAINT \`pages_created_by_id_users_id_fk\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`pages_rels\` ADD CONSTRAINT \`pages_rels_parent_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`pages\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`pages_rels\` ADD CONSTRAINT \`pages_rels_media_fk\` FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`whiteboards\` ADD CONSTRAINT \`whiteboards_created_by_id_users_id_fk\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`assignments_allowed_file_types\` ADD CONSTRAINT \`assignments_allowed_file_types_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`assignments\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`assignments\` ADD CONSTRAINT \`assignments_created_by_id_users_id_fk\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`quizzes\` ADD CONSTRAINT \`quizzes_created_by_id_users_id_fk\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussions_pinned_threads\` ADD CONSTRAINT \`discussions_pinned_threads_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`discussions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussions_pinned_threads\` ADD CONSTRAINT \`discussions_pinned_threads_thread_id_discussion_submiss_0178a25e\` FOREIGN KEY (\`thread_id\`) REFERENCES \`discussion_submissions\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussions_pinned_threads\` ADD CONSTRAINT \`discussions_pinned_threads_pinned_by_id_users_id_fk\` FOREIGN KEY (\`pinned_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussions\` ADD CONSTRAINT \`discussions_created_by_id_users_id_fk\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`course_activity_module_links\` ADD CONSTRAINT \`course_activity_module_links_course_id_courses_id_fk\` FOREIGN KEY (\`course_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`course_activity_module_links\` ADD CONSTRAINT \`course_activity_module_links_activity_module_id_activit_e4310fa5\` FOREIGN KEY (\`activity_module_id\`) REFERENCES \`activity_modules\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`course_activity_module_links\` ADD CONSTRAINT \`course_activity_module_links_section_id_course_sections_id_fk\` FOREIGN KEY (\`section_id\`) REFERENCES \`course_sections\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`media\` ADD CONSTRAINT \`media_created_by_id_users_id_fk\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`notes\` ADD CONSTRAINT \`notes_created_by_id_users_id_fk\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`notes_rels\` ADD CONSTRAINT \`notes_rels_parent_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`notes\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`notes_rels\` ADD CONSTRAINT \`notes_rels_media_fk\` FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`gradebooks\` ADD CONSTRAINT \`gradebooks_course_id_courses_id_fk\` FOREIGN KEY (\`course_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`gradebook_categories\` ADD CONSTRAINT \`gradebook_categories_gradebook_id_gradebooks_id_fk\` FOREIGN KEY (\`gradebook_id\`) REFERENCES \`gradebooks\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`gradebook_categories\` ADD CONSTRAINT \`gradebook_categories_parent_id_gradebook_categories_id_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`gradebook_categories\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`gradebook_items\` ADD CONSTRAINT \`gradebook_items_gradebook_id_gradebooks_id_fk\` FOREIGN KEY (\`gradebook_id\`) REFERENCES \`gradebooks\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`gradebook_items\` ADD CONSTRAINT \`gradebook_items_category_id_gradebook_categories_id_fk\` FOREIGN KEY (\`category_id\`) REFERENCES \`gradebook_categories\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`gradebook_items\` ADD CONSTRAINT \`gradebook_items_activity_module_id_course_activity_modu_89dd1297\` FOREIGN KEY (\`activity_module_id\`) REFERENCES \`course_activity_module_links\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`assignment_submissions_attachments\` ADD CONSTRAINT \`assignment_submissions_attachments_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`assignment_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`assignment_submissions_attachments\` ADD CONSTRAINT \`assignment_submissions_attachments_file_id_media_id_fk\` FOREIGN KEY (\`file_id\`) REFERENCES \`media\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`assignment_submissions\` ADD CONSTRAINT \`assignment_submissions_course_module_link_id_course_act_8de41b7f\` FOREIGN KEY (\`course_module_link_id\`) REFERENCES \`course_activity_module_links\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`assignment_submissions\` ADD CONSTRAINT \`assignment_submissions_student_id_users_id_fk\` FOREIGN KEY (\`student_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`assignment_submissions\` ADD CONSTRAINT \`assignment_submissions_enrollment_id_enrollments_id_fk\` FOREIGN KEY (\`enrollment_id\`) REFERENCES \`enrollments\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`assignment_submissions\` ADD CONSTRAINT \`assignment_submissions_graded_by_id_users_id_fk\` FOREIGN KEY (\`graded_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`quiz_submissions_answers_multiple_choice_answers\` ADD CONSTRAINT \`quiz_submissions_answers_multiple_choice_answers_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`quiz_submissions_answers\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`quiz_submissions_answers\` ADD CONSTRAINT \`quiz_submissions_answers_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`quiz_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`quiz_submissions_flagged_questions\` ADD CONSTRAINT \`quiz_submissions_flagged_questions_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`quiz_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`quiz_submissions_completed_nested_quizzes\` ADD CONSTRAINT \`quiz_submissions_completed_nested_quizzes_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`quiz_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`quiz_submissions\` ADD CONSTRAINT \`quiz_submissions_course_module_link_id_course_activity__642b4864\` FOREIGN KEY (\`course_module_link_id\`) REFERENCES \`course_activity_module_links\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`quiz_submissions\` ADD CONSTRAINT \`quiz_submissions_student_id_users_id_fk\` FOREIGN KEY (\`student_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`quiz_submissions\` ADD CONSTRAINT \`quiz_submissions_enrollment_id_enrollments_id_fk\` FOREIGN KEY (\`enrollment_id\`) REFERENCES \`enrollments\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`quiz_submissions\` ADD CONSTRAINT \`quiz_submissions_graded_by_id_users_id_fk\` FOREIGN KEY (\`graded_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussion_submissions_attachments\` ADD CONSTRAINT \`discussion_submissions_attachments_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`discussion_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussion_submissions_attachments\` ADD CONSTRAINT \`discussion_submissions_attachments_file_id_media_id_fk\` FOREIGN KEY (\`file_id\`) REFERENCES \`media\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussion_submissions_upvotes\` ADD CONSTRAINT \`discussion_submissions_upvotes_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`discussion_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussion_submissions_upvotes\` ADD CONSTRAINT \`discussion_submissions_upvotes_user_id_users_id_fk\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussion_submissions\` ADD CONSTRAINT \`discussion_submissions_course_module_link_id_course_act_92dbc655\` FOREIGN KEY (\`course_module_link_id\`) REFERENCES \`course_activity_module_links\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussion_submissions\` ADD CONSTRAINT \`discussion_submissions_student_id_users_id_fk\` FOREIGN KEY (\`student_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussion_submissions\` ADD CONSTRAINT \`discussion_submissions_enrollment_id_enrollments_id_fk\` FOREIGN KEY (\`enrollment_id\`) REFERENCES \`enrollments\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussion_submissions\` ADD CONSTRAINT \`discussion_submissions_parent_thread_id_discussion_subm_da7740a8\` FOREIGN KEY (\`parent_thread_id\`) REFERENCES \`discussion_submissions\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`discussion_submissions\` ADD CONSTRAINT \`discussion_submissions_graded_by_id_users_id_fk\` FOREIGN KEY (\`graded_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`course_grade_tables_grade_letters\` ADD CONSTRAINT \`course_grade_tables_grade_letters_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`course_grade_tables\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`course_grade_tables\` ADD CONSTRAINT \`course_grade_tables_course_id_courses_id_fk\` FOREIGN KEY (\`course_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`groups\` ADD CONSTRAINT \`groups_course_id_courses_id_fk\` FOREIGN KEY (\`course_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`groups\` ADD CONSTRAINT \`groups_parent_id_groups_id_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`groups\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`user_grades_adjustments\` ADD CONSTRAINT \`user_grades_adjustments_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`user_grades\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`user_grades_adjustments\` ADD CONSTRAINT \`user_grades_adjustments_applied_by_id_users_id_fk\` FOREIGN KEY (\`applied_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`user_grades\` ADD CONSTRAINT \`user_grades_enrollment_id_enrollments_id_fk\` FOREIGN KEY (\`enrollment_id\`) REFERENCES \`enrollments\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`user_grades\` ADD CONSTRAINT \`user_grades_gradebook_item_id_gradebook_items_id_fk\` FOREIGN KEY (\`gradebook_item_id\`) REFERENCES \`gradebook_items\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`user_grades\` ADD CONSTRAINT \`user_grades_overridden_by_id_users_id_fk\` FOREIGN KEY (\`overridden_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`user_grades\` ADD CONSTRAINT \`user_grades_graded_by_id_users_id_fk\` FOREIGN KEY (\`graded_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`user_grades_rels\` ADD CONSTRAINT \`user_grades_rels_parent_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`user_grades\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`user_grades_rels\` ADD CONSTRAINT \`user_grades_rels_assignment_submissions_fk\` FOREIGN KEY (\`assignment_submissions_id\`) REFERENCES \`assignment_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`user_grades_rels\` ADD CONSTRAINT \`user_grades_rels_quiz_submissions_fk\` FOREIGN KEY (\`quiz_submissions_id\`) REFERENCES \`quiz_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`user_grades_rels\` ADD CONSTRAINT \`user_grades_rels_discussion_submissions_fk\` FOREIGN KEY (\`discussion_submissions_id\`) REFERENCES \`discussion_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`files\` ADD CONSTRAINT \`files_created_by_id_users_id_fk\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE restrict ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`files_rels\` ADD CONSTRAINT \`files_rels_parent_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`files\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`files_rels\` ADD CONSTRAINT \`files_rels_media_fk\` FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`search_rels\` ADD CONSTRAINT \`search_rels_parent_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`search\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`search_rels\` ADD CONSTRAINT \`search_rels_users_fk\` FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`search_rels\` ADD CONSTRAINT \`search_rels_courses_fk\` FOREIGN KEY (\`courses_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_jobs_log\` ADD CONSTRAINT \`payload_jobs_log_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`payload_jobs\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_parent_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_users_fk\` FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_courses_fk\` FOREIGN KEY (\`courses_id\`) REFERENCES \`courses\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_course_sections_fk\` FOREIGN KEY (\`course_sections_id\`) REFERENCES \`course_sections\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_course_categories_fk\` FOREIGN KEY (\`course_categories_id\`) REFERENCES \`course_categories\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_category_role_assignments_fk\` FOREIGN KEY (\`category_role_assignments_id\`) REFERENCES \`category_role_assignments\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_enrollments_fk\` FOREIGN KEY (\`enrollments_id\`) REFERENCES \`enrollments\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_activity_modules_fk\` FOREIGN KEY (\`activity_modules_id\`) REFERENCES \`activity_modules\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_activity_module_grants_fk\` FOREIGN KEY (\`activity_module_grants_id\`) REFERENCES \`activity_module_grants\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_pages_fk\` FOREIGN KEY (\`pages_id\`) REFERENCES \`pages\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_whiteboards_fk\` FOREIGN KEY (\`whiteboards_id\`) REFERENCES \`whiteboards\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_assignments_fk\` FOREIGN KEY (\`assignments_id\`) REFERENCES \`assignments\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_quizzes_fk\` FOREIGN KEY (\`quizzes_id\`) REFERENCES \`quizzes\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_discussions_fk\` FOREIGN KEY (\`discussions_id\`) REFERENCES \`discussions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_course_activity_module_link_fk\` FOREIGN KEY (\`course_activity_module_links_id\`) REFERENCES \`course_activity_module_links\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_media_fk\` FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_notes_fk\` FOREIGN KEY (\`notes_id\`) REFERENCES \`notes\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_gradebooks_fk\` FOREIGN KEY (\`gradebooks_id\`) REFERENCES \`gradebooks\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_gradebook_categories_fk\` FOREIGN KEY (\`gradebook_categories_id\`) REFERENCES \`gradebook_categories\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_gradebook_items_fk\` FOREIGN KEY (\`gradebook_items_id\`) REFERENCES \`gradebook_items\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_assignment_submissions_fk\` FOREIGN KEY (\`assignment_submissions_id\`) REFERENCES \`assignment_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_quiz_submissions_fk\` FOREIGN KEY (\`quiz_submissions_id\`) REFERENCES \`quiz_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_discussion_submissions_fk\` FOREIGN KEY (\`discussion_submissions_id\`) REFERENCES \`discussion_submissions\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_course_grade_tables_fk\` FOREIGN KEY (\`course_grade_tables_id\`) REFERENCES \`course_grade_tables\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_groups_fk\` FOREIGN KEY (\`groups_id\`) REFERENCES \`groups\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_user_grades_fk\` FOREIGN KEY (\`user_grades_id\`) REFERENCES \`user_grades\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_files_fk\` FOREIGN KEY (\`files_id\`) REFERENCES \`files\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD CONSTRAINT \`payload_locked_documents_rels_search_fk\` FOREIGN KEY (\`search_id\`) REFERENCES \`search\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_preferences_rels\` ADD CONSTRAINT \`payload_preferences_rels_parent_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_preferences\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`payload_preferences_rels\` ADD CONSTRAINT \`payload_preferences_rels_users_fk\` FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`system_grade_table_grade_letters\` ADD CONSTRAINT \`system_grade_table_grade_letters_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`system_grade_table\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`appearance_settings_additional_css_stylesheets\` ADD CONSTRAINT \`appearance_settings_additional_css_stylesheets_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`appearance_settings\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`appearance_settings\` ADD CONSTRAINT \`appearance_settings_logo_light_id_media_id_fk\` FOREIGN KEY (\`logo_light_id\`) REFERENCES \`media\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`appearance_settings\` ADD CONSTRAINT \`appearance_settings_logo_dark_id_media_id_fk\` FOREIGN KEY (\`logo_dark_id\`) REFERENCES \`media\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`appearance_settings\` ADD CONSTRAINT \`appearance_settings_compact_logo_light_id_media_id_fk\` FOREIGN KEY (\`compact_logo_light_id\`) REFERENCES \`media\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`appearance_settings\` ADD CONSTRAINT \`appearance_settings_compact_logo_dark_id_media_id_fk\` FOREIGN KEY (\`compact_logo_dark_id\`) REFERENCES \`media\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`appearance_settings\` ADD CONSTRAINT \`appearance_settings_favicon_light_id_media_id_fk\` FOREIGN KEY (\`favicon_light_id\`) REFERENCES \`media\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`appearance_settings\` ADD CONSTRAINT \`appearance_settings_favicon_dark_id_media_id_fk\` FOREIGN KEY (\`favicon_dark_id\`) REFERENCES \`media\`(\`id\`) ON DELETE set null ON UPDATE no action;`)
  await db.execute(sql`ALTER TABLE \`analytics_settings_additional_js_scripts\` ADD CONSTRAINT \`analytics_settings_additional_js_scripts_parent_id_fk\` FOREIGN KEY (\`_parent_id\`) REFERENCES \`analytics_settings\`(\`id\`) ON DELETE cascade ON UPDATE no action;`)
  await db.execute(sql`CREATE INDEX \`users_sessions_order_idx\` ON \`users_sessions\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`users_sessions_parent_id_idx\` ON \`users_sessions\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`users_avatar_idx\` ON \`users\` (\`avatar_id\`);`)
  await db.execute(sql`CREATE INDEX \`users_updated_at_idx\` ON \`users\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`users_created_at_idx\` ON \`users\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`courses_recurring_schedules_days_of_week_order_idx\` ON \`courses_recurring_schedules_days_of_week\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`courses_recurring_schedules_days_of_week_parent_id_idx\` ON \`courses_recurring_schedules_days_of_week\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`courses_recurring_schedules_order_idx\` ON \`courses_recurring_schedules\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`courses_recurring_schedules_parent_id_idx\` ON \`courses_recurring_schedules\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`courses_specific_dates_order_idx\` ON \`courses_specific_dates\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`courses_specific_dates_parent_id_idx\` ON \`courses_specific_dates\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`courses_tags_order_idx\` ON \`courses_tags\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`courses_tags_parent_id_idx\` ON \`courses_tags\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`courses_thumbnail_idx\` ON \`courses\` (\`thumbnail_id\`);`)
  await db.execute(sql`CREATE INDEX \`courses_created_by_idx\` ON \`courses\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`courses_category_idx\` ON \`courses\` (\`category_id\`);`)
  await db.execute(sql`CREATE INDEX \`courses_updated_at_idx\` ON \`courses\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`courses_created_at_idx\` ON \`courses\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`courses_rels_order_idx\` ON \`courses_rels\` (\`order\`);`)
  await db.execute(sql`CREATE INDEX \`courses_rels_parent_idx\` ON \`courses_rels\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`courses_rels_path_idx\` ON \`courses_rels\` (\`path\`);`)
  await db.execute(sql`CREATE INDEX \`courses_rels_media_id_idx\` ON \`courses_rels\` (\`media_id\`);`)
  await db.execute(sql`CREATE INDEX \`course_sections_course_idx\` ON \`course_sections\` (\`course_id\`);`)
  await db.execute(sql`CREATE INDEX \`course_sections_parent_section_idx\` ON \`course_sections\` (\`parent_section_id\`);`)
  await db.execute(sql`CREATE INDEX \`course_sections_updated_at_idx\` ON \`course_sections\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`course_sections_created_at_idx\` ON \`course_sections\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`course_categories_parent_idx\` ON \`course_categories\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`course_categories_updated_at_idx\` ON \`course_categories\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`course_categories_created_at_idx\` ON \`course_categories\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`category_role_assignments_user_idx\` ON \`category_role_assignments\` (\`user_id\`);`)
  await db.execute(sql`CREATE INDEX \`category_role_assignments_category_idx\` ON \`category_role_assignments\` (\`category_id\`);`)
  await db.execute(sql`CREATE INDEX \`category_role_assignments_assigned_by_idx\` ON \`category_role_assignments\` (\`assigned_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`category_role_assignments_updated_at_idx\` ON \`category_role_assignments\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`category_role_assignments_created_at_idx\` ON \`category_role_assignments\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`category_idx\` ON \`category_role_assignments\` (\`category_id\`);`)
  await db.execute(sql`CREATE INDEX \`user_idx\` ON \`category_role_assignments\` (\`user_id\`);`)
  await db.execute(sql`CREATE INDEX \`enrollments_user_idx\` ON \`enrollments\` (\`user_id\`);`)
  await db.execute(sql`CREATE INDEX \`enrollments_course_idx\` ON \`enrollments\` (\`course_id\`);`)
  await db.execute(sql`CREATE INDEX \`enrollments_updated_at_idx\` ON \`enrollments\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`enrollments_created_at_idx\` ON \`enrollments\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`enrollments_rels_order_idx\` ON \`enrollments_rels\` (\`order\`);`)
  await db.execute(sql`CREATE INDEX \`enrollments_rels_parent_idx\` ON \`enrollments_rels\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`enrollments_rels_path_idx\` ON \`enrollments_rels\` (\`path\`);`)
  await db.execute(sql`CREATE INDEX \`enrollments_rels_groups_id_idx\` ON \`enrollments_rels\` (\`groups_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_modules_owner_idx\` ON \`activity_modules\` (\`owner_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_modules_created_by_idx\` ON \`activity_modules\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_modules_page_idx\` ON \`activity_modules\` (\`page_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_modules_whiteboard_idx\` ON \`activity_modules\` (\`whiteboard_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_modules_assignment_idx\` ON \`activity_modules\` (\`assignment_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_modules_quiz_idx\` ON \`activity_modules\` (\`quiz_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_modules_discussion_idx\` ON \`activity_modules\` (\`discussion_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_modules_file_idx\` ON \`activity_modules\` (\`file_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_modules_updated_at_idx\` ON \`activity_modules\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`activity_modules_created_at_idx\` ON \`activity_modules\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`owner_idx\` ON \`activity_modules\` (\`owner_id\`);`)
  await db.execute(sql`CREATE INDEX \`createdBy_idx\` ON \`activity_modules\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`type_idx\` ON \`activity_modules\` (\`type\`);`)
  await db.execute(sql`CREATE INDEX \`page_idx\` ON \`activity_modules\` (\`page_id\`);`)
  await db.execute(sql`CREATE INDEX \`whiteboard_idx\` ON \`activity_modules\` (\`whiteboard_id\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_idx\` ON \`activity_modules\` (\`quiz_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_idx\` ON \`activity_modules\` (\`discussion_id\`);`)
  await db.execute(sql`CREATE INDEX \`file_idx\` ON \`activity_modules\` (\`file_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_module_grants_activity_module_idx\` ON \`activity_module_grants\` (\`activity_module_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_module_grants_granted_to_idx\` ON \`activity_module_grants\` (\`granted_to_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_module_grants_granted_by_idx\` ON \`activity_module_grants\` (\`granted_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`activity_module_grants_updated_at_idx\` ON \`activity_module_grants\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`activity_module_grants_created_at_idx\` ON \`activity_module_grants\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`activityModule_idx\` ON \`activity_module_grants\` (\`activity_module_id\`);`)
  await db.execute(sql`CREATE INDEX \`grantedTo_idx\` ON \`activity_module_grants\` (\`granted_to_id\`);`)
  await db.execute(sql`CREATE INDEX \`pages_created_by_idx\` ON \`pages\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`pages_updated_at_idx\` ON \`pages\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`pages_created_at_idx\` ON \`pages\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`createdBy_1_idx\` ON \`pages\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`pages_rels_order_idx\` ON \`pages_rels\` (\`order\`);`)
  await db.execute(sql`CREATE INDEX \`pages_rels_parent_idx\` ON \`pages_rels\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`pages_rels_path_idx\` ON \`pages_rels\` (\`path\`);`)
  await db.execute(sql`CREATE INDEX \`pages_rels_media_id_idx\` ON \`pages_rels\` (\`media_id\`);`)
  await db.execute(sql`CREATE INDEX \`whiteboards_created_by_idx\` ON \`whiteboards\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`whiteboards_updated_at_idx\` ON \`whiteboards\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`whiteboards_created_at_idx\` ON \`whiteboards\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`createdBy_2_idx\` ON \`whiteboards\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`assignments_allowed_file_types_order_idx\` ON \`assignments_allowed_file_types\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`assignments_allowed_file_types_parent_id_idx\` ON \`assignments_allowed_file_types\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`assignments_created_by_idx\` ON \`assignments\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`assignments_updated_at_idx\` ON \`assignments\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`assignments_created_at_idx\` ON \`assignments\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`createdBy_3_idx\` ON \`assignments\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`quizzes_created_by_idx\` ON \`quizzes\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`quizzes_updated_at_idx\` ON \`quizzes\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`quizzes_created_at_idx\` ON \`quizzes\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`createdBy_4_idx\` ON \`quizzes\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussions_pinned_threads_order_idx\` ON \`discussions_pinned_threads\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`discussions_pinned_threads_parent_id_idx\` ON \`discussions_pinned_threads\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussions_pinned_threads_thread_idx\` ON \`discussions_pinned_threads\` (\`thread_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussions_pinned_threads_pinned_by_idx\` ON \`discussions_pinned_threads\` (\`pinned_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussions_created_by_idx\` ON \`discussions\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussions_updated_at_idx\` ON \`discussions\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`discussions_created_at_idx\` ON \`discussions\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`createdBy_5_idx\` ON \`discussions\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`dueDate_idx\` ON \`discussions\` (\`due_date\`);`)
  await db.execute(sql`CREATE INDEX \`threadSorting_idx\` ON \`discussions\` (\`thread_sorting\`);`)
  await db.execute(sql`CREATE INDEX \`course_activity_module_links_course_idx\` ON \`course_activity_module_links\` (\`course_id\`);`)
  await db.execute(sql`CREATE INDEX \`course_activity_module_links_activity_module_idx\` ON \`course_activity_module_links\` (\`activity_module_id\`);`)
  await db.execute(sql`CREATE INDEX \`course_activity_module_links_section_idx\` ON \`course_activity_module_links\` (\`section_id\`);`)
  await db.execute(sql`CREATE INDEX \`course_activity_module_links_updated_at_idx\` ON \`course_activity_module_links\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`course_activity_module_links_created_at_idx\` ON \`course_activity_module_links\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`media_created_by_idx\` ON \`media\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`media_updated_at_idx\` ON \`media\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`media_created_at_idx\` ON \`media\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`createdBy_6_idx\` ON \`media\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`notes_created_by_idx\` ON \`notes\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`notes_updated_at_idx\` ON \`notes\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`notes_created_at_idx\` ON \`notes\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`notes_rels_order_idx\` ON \`notes_rels\` (\`order\`);`)
  await db.execute(sql`CREATE INDEX \`notes_rels_parent_idx\` ON \`notes_rels\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`notes_rels_path_idx\` ON \`notes_rels\` (\`path\`);`)
  await db.execute(sql`CREATE INDEX \`notes_rels_media_id_idx\` ON \`notes_rels\` (\`media_id\`);`)
  await db.execute(sql`CREATE INDEX \`gradebooks_course_idx\` ON \`gradebooks\` (\`course_id\`);`)
  await db.execute(sql`CREATE INDEX \`gradebooks_updated_at_idx\` ON \`gradebooks\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`gradebooks_created_at_idx\` ON \`gradebooks\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`gradebook_categories_gradebook_idx\` ON \`gradebook_categories\` (\`gradebook_id\`);`)
  await db.execute(sql`CREATE INDEX \`gradebook_categories_parent_idx\` ON \`gradebook_categories\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`gradebook_categories_updated_at_idx\` ON \`gradebook_categories\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`gradebook_categories_created_at_idx\` ON \`gradebook_categories\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`gradebook_idx\` ON \`gradebook_categories\` (\`gradebook_id\`);`)
  await db.execute(sql`CREATE INDEX \`parent_idx\` ON \`gradebook_categories\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`gradebook_items_gradebook_idx\` ON \`gradebook_items\` (\`gradebook_id\`);`)
  await db.execute(sql`CREATE INDEX \`gradebook_items_category_idx\` ON \`gradebook_items\` (\`category_id\`);`)
  await db.execute(sql`CREATE INDEX \`gradebook_items_activity_module_idx\` ON \`gradebook_items\` (\`activity_module_id\`);`)
  await db.execute(sql`CREATE INDEX \`gradebook_items_updated_at_idx\` ON \`gradebook_items\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`gradebook_items_created_at_idx\` ON \`gradebook_items\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`gradebook_1_idx\` ON \`gradebook_items\` (\`gradebook_id\`);`)
  await db.execute(sql`CREATE INDEX \`category_1_idx\` ON \`gradebook_items\` (\`category_id\`);`)
  await db.execute(sql`CREATE INDEX \`assignment_submissions_attachments_order_idx\` ON \`assignment_submissions_attachments\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`assignment_submissions_attachments_parent_id_idx\` ON \`assignment_submissions_attachments\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`assignment_submissions_attachments_file_idx\` ON \`assignment_submissions_attachments\` (\`file_id\`);`)
  await db.execute(sql`CREATE INDEX \`assignment_submissions_course_module_link_idx\` ON \`assignment_submissions\` (\`course_module_link_id\`);`)
  await db.execute(sql`CREATE INDEX \`assignment_submissions_student_idx\` ON \`assignment_submissions\` (\`student_id\`);`)
  await db.execute(sql`CREATE INDEX \`assignment_submissions_enrollment_idx\` ON \`assignment_submissions\` (\`enrollment_id\`);`)
  await db.execute(sql`CREATE INDEX \`assignment_submissions_graded_by_idx\` ON \`assignment_submissions\` (\`graded_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`assignment_submissions_updated_at_idx\` ON \`assignment_submissions\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`assignment_submissions_created_at_idx\` ON \`assignment_submissions\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`courseModuleLink_idx\` ON \`assignment_submissions\` (\`course_module_link_id\`);`)
  await db.execute(sql`CREATE INDEX \`student_idx\` ON \`assignment_submissions\` (\`student_id\`);`)
  await db.execute(sql`CREATE INDEX \`enrollment_idx\` ON \`assignment_submissions\` (\`enrollment_id\`);`)
  await db.execute(sql`CREATE INDEX \`status_idx\` ON \`assignment_submissions\` (\`status\`);`)
  await db.execute(sql`CREATE INDEX \`submittedAt_idx\` ON \`assignment_submissions\` (\`submitted_at\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_answers_multiple_choice_answers_order_idx\` ON \`quiz_submissions_answers_multiple_choice_answers\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_answers_multiple_choice_answers_parent_id_idx\` ON \`quiz_submissions_answers_multiple_choice_answers\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_answers_order_idx\` ON \`quiz_submissions_answers\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_answers_parent_id_idx\` ON \`quiz_submissions_answers\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_flagged_questions_order_idx\` ON \`quiz_submissions_flagged_questions\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_flagged_questions_parent_id_idx\` ON \`quiz_submissions_flagged_questions\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_completed_nested_quizzes_order_idx\` ON \`quiz_submissions_completed_nested_quizzes\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_completed_nested_quizzes_parent_id_idx\` ON \`quiz_submissions_completed_nested_quizzes\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_course_module_link_idx\` ON \`quiz_submissions\` (\`course_module_link_id\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_student_idx\` ON \`quiz_submissions\` (\`student_id\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_enrollment_idx\` ON \`quiz_submissions\` (\`enrollment_id\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_graded_by_idx\` ON \`quiz_submissions\` (\`graded_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_updated_at_idx\` ON \`quiz_submissions\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`quiz_submissions_created_at_idx\` ON \`quiz_submissions\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`courseModuleLink_1_idx\` ON \`quiz_submissions\` (\`course_module_link_id\`);`)
  await db.execute(sql`CREATE INDEX \`student_1_idx\` ON \`quiz_submissions\` (\`student_id\`);`)
  await db.execute(sql`CREATE INDEX \`enrollment_1_idx\` ON \`quiz_submissions\` (\`enrollment_id\`);`)
  await db.execute(sql`CREATE INDEX \`status_1_idx\` ON \`quiz_submissions\` (\`status\`);`)
  await db.execute(sql`CREATE INDEX \`submittedAt_1_idx\` ON \`quiz_submissions\` (\`submitted_at\`);`)
  await db.execute(sql`CREATE INDEX \`totalScore_idx\` ON \`quiz_submissions\` (\`total_score\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_attachments_order_idx\` ON \`discussion_submissions_attachments\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_attachments_parent_id_idx\` ON \`discussion_submissions_attachments\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_attachments_file_idx\` ON \`discussion_submissions_attachments\` (\`file_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_upvotes_order_idx\` ON \`discussion_submissions_upvotes\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_upvotes_parent_id_idx\` ON \`discussion_submissions_upvotes\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_upvotes_user_idx\` ON \`discussion_submissions_upvotes\` (\`user_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_course_module_link_idx\` ON \`discussion_submissions\` (\`course_module_link_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_student_idx\` ON \`discussion_submissions\` (\`student_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_enrollment_idx\` ON \`discussion_submissions\` (\`enrollment_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_parent_thread_idx\` ON \`discussion_submissions\` (\`parent_thread_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_graded_by_idx\` ON \`discussion_submissions\` (\`graded_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_updated_at_idx\` ON \`discussion_submissions\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`discussion_submissions_created_at_idx\` ON \`discussion_submissions\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`courseModuleLink_2_idx\` ON \`discussion_submissions\` (\`course_module_link_id\`);`)
  await db.execute(sql`CREATE INDEX \`student_2_idx\` ON \`discussion_submissions\` (\`student_id\`);`)
  await db.execute(sql`CREATE INDEX \`enrollment_2_idx\` ON \`discussion_submissions\` (\`enrollment_id\`);`)
  await db.execute(sql`CREATE INDEX \`parentThread_idx\` ON \`discussion_submissions\` (\`parent_thread_id\`);`)
  await db.execute(sql`CREATE INDEX \`postType_idx\` ON \`discussion_submissions\` (\`post_type\`);`)
  await db.execute(sql`CREATE INDEX \`status_2_idx\` ON \`discussion_submissions\` (\`status\`);`)
  await db.execute(sql`CREATE INDEX \`publishedAt_idx\` ON \`discussion_submissions\` (\`published_at\`);`)
  await db.execute(sql`CREATE INDEX \`isPinned_idx\` ON \`discussion_submissions\` (\`is_pinned\`);`)
  await db.execute(sql`CREATE INDEX \`lastActivityAt_idx\` ON \`discussion_submissions\` (\`last_activity_at\`);`)
  await db.execute(sql`CREATE INDEX \`postType_lastActivityAt_idx\` ON \`discussion_submissions\` (\`post_type\`,\`last_activity_at\`);`)
  await db.execute(sql`CREATE INDEX \`course_grade_tables_grade_letters_order_idx\` ON \`course_grade_tables_grade_letters\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`course_grade_tables_grade_letters_parent_id_idx\` ON \`course_grade_tables_grade_letters\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`course_grade_tables_course_idx\` ON \`course_grade_tables\` (\`course_id\`);`)
  await db.execute(sql`CREATE INDEX \`course_grade_tables_updated_at_idx\` ON \`course_grade_tables\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`course_grade_tables_created_at_idx\` ON \`course_grade_tables\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`groups_course_idx\` ON \`groups\` (\`course_id\`);`)
  await db.execute(sql`CREATE INDEX \`groups_parent_idx\` ON \`groups\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`groups_updated_at_idx\` ON \`groups\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`groups_created_at_idx\` ON \`groups\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_adjustments_order_idx\` ON \`user_grades_adjustments\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_adjustments_parent_id_idx\` ON \`user_grades_adjustments\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_adjustments_applied_by_idx\` ON \`user_grades_adjustments\` (\`applied_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_enrollment_idx\` ON \`user_grades\` (\`enrollment_id\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_gradebook_item_idx\` ON \`user_grades\` (\`gradebook_item_id\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_overridden_by_idx\` ON \`user_grades\` (\`overridden_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_graded_by_idx\` ON \`user_grades\` (\`graded_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_updated_at_idx\` ON \`user_grades\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_created_at_idx\` ON \`user_grades\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`gradebookItem_idx\` ON \`user_grades\` (\`gradebook_item_id\`);`)
  await db.execute(sql`CREATE INDEX \`enrollment_3_idx\` ON \`user_grades\` (\`enrollment_id\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_rels_order_idx\` ON \`user_grades_rels\` (\`order\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_rels_parent_idx\` ON \`user_grades_rels\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_rels_path_idx\` ON \`user_grades_rels\` (\`path\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_rels_assignment_submissions_id_idx\` ON \`user_grades_rels\` (\`assignment_submissions_id\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_rels_quiz_submissions_id_idx\` ON \`user_grades_rels\` (\`quiz_submissions_id\`);`)
  await db.execute(sql`CREATE INDEX \`user_grades_rels_discussion_submissions_id_idx\` ON \`user_grades_rels\` (\`discussion_submissions_id\`);`)
  await db.execute(sql`CREATE INDEX \`files_created_by_idx\` ON \`files\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`files_updated_at_idx\` ON \`files\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`files_created_at_idx\` ON \`files\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`createdBy_7_idx\` ON \`files\` (\`created_by_id\`);`)
  await db.execute(sql`CREATE INDEX \`files_rels_order_idx\` ON \`files_rels\` (\`order\`);`)
  await db.execute(sql`CREATE INDEX \`files_rels_parent_idx\` ON \`files_rels\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`files_rels_path_idx\` ON \`files_rels\` (\`path\`);`)
  await db.execute(sql`CREATE INDEX \`files_rels_media_id_idx\` ON \`files_rels\` (\`media_id\`);`)
  await db.execute(sql`CREATE INDEX \`search_updated_at_idx\` ON \`search\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`search_created_at_idx\` ON \`search\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`search_rels_order_idx\` ON \`search_rels\` (\`order\`);`)
  await db.execute(sql`CREATE INDEX \`search_rels_parent_idx\` ON \`search_rels\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`search_rels_path_idx\` ON \`search_rels\` (\`path\`);`)
  await db.execute(sql`CREATE INDEX \`search_rels_users_id_idx\` ON \`search_rels\` (\`users_id\`);`)
  await db.execute(sql`CREATE INDEX \`search_rels_courses_id_idx\` ON \`search_rels\` (\`courses_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_jobs_log_order_idx\` ON \`payload_jobs_log\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`payload_jobs_log_parent_id_idx\` ON \`payload_jobs_log\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_jobs_completed_at_idx\` ON \`payload_jobs\` (\`completed_at\`);`)
  await db.execute(sql`CREATE INDEX \`payload_jobs_total_tried_idx\` ON \`payload_jobs\` (\`total_tried\`);`)
  await db.execute(sql`CREATE INDEX \`payload_jobs_has_error_idx\` ON \`payload_jobs\` (\`has_error\`);`)
  await db.execute(sql`CREATE INDEX \`payload_jobs_task_slug_idx\` ON \`payload_jobs\` (\`task_slug\`);`)
  await db.execute(sql`CREATE INDEX \`payload_jobs_queue_idx\` ON \`payload_jobs\` (\`queue\`);`)
  await db.execute(sql`CREATE INDEX \`payload_jobs_wait_until_idx\` ON \`payload_jobs\` (\`wait_until\`);`)
  await db.execute(sql`CREATE INDEX \`payload_jobs_processing_idx\` ON \`payload_jobs\` (\`processing\`);`)
  await db.execute(sql`CREATE INDEX \`payload_jobs_updated_at_idx\` ON \`payload_jobs\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`payload_jobs_created_at_idx\` ON \`payload_jobs\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_global_slug_idx\` ON \`payload_locked_documents\` (\`global_slug\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_updated_at_idx\` ON \`payload_locked_documents\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_created_at_idx\` ON \`payload_locked_documents\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_courses_id_idx\` ON \`payload_locked_documents_rels\` (\`courses_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_course_sections_id_idx\` ON \`payload_locked_documents_rels\` (\`course_sections_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_course_categories_id_idx\` ON \`payload_locked_documents_rels\` (\`course_categories_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_category_role_assignments__idx\` ON \`payload_locked_documents_rels\` (\`category_role_assignments_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_enrollments_id_idx\` ON \`payload_locked_documents_rels\` (\`enrollments_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_activity_modules_id_idx\` ON \`payload_locked_documents_rels\` (\`activity_modules_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_activity_module_grants_id_idx\` ON \`payload_locked_documents_rels\` (\`activity_module_grants_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_pages_id_idx\` ON \`payload_locked_documents_rels\` (\`pages_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_whiteboards_id_idx\` ON \`payload_locked_documents_rels\` (\`whiteboards_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_assignments_id_idx\` ON \`payload_locked_documents_rels\` (\`assignments_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_quizzes_id_idx\` ON \`payload_locked_documents_rels\` (\`quizzes_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_discussions_id_idx\` ON \`payload_locked_documents_rels\` (\`discussions_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_course_activity_module_lin_idx\` ON \`payload_locked_documents_rels\` (\`course_activity_module_links_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_media_id_idx\` ON \`payload_locked_documents_rels\` (\`media_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_notes_id_idx\` ON \`payload_locked_documents_rels\` (\`notes_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_gradebooks_id_idx\` ON \`payload_locked_documents_rels\` (\`gradebooks_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_gradebook_categories_id_idx\` ON \`payload_locked_documents_rels\` (\`gradebook_categories_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_gradebook_items_id_idx\` ON \`payload_locked_documents_rels\` (\`gradebook_items_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_assignment_submissions_id_idx\` ON \`payload_locked_documents_rels\` (\`assignment_submissions_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_quiz_submissions_id_idx\` ON \`payload_locked_documents_rels\` (\`quiz_submissions_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_discussion_submissions_id_idx\` ON \`payload_locked_documents_rels\` (\`discussion_submissions_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_course_grade_tables_id_idx\` ON \`payload_locked_documents_rels\` (\`course_grade_tables_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_groups_id_idx\` ON \`payload_locked_documents_rels\` (\`groups_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_user_grades_id_idx\` ON \`payload_locked_documents_rels\` (\`user_grades_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_files_id_idx\` ON \`payload_locked_documents_rels\` (\`files_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_locked_documents_rels_search_id_idx\` ON \`payload_locked_documents_rels\` (\`search_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_preferences_key_idx\` ON \`payload_preferences\` (\`key\`);`)
  await db.execute(sql`CREATE INDEX \`payload_preferences_updated_at_idx\` ON \`payload_preferences\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`payload_preferences_created_at_idx\` ON \`payload_preferences\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`payload_preferences_rels_order_idx\` ON \`payload_preferences_rels\` (\`order\`);`)
  await db.execute(sql`CREATE INDEX \`payload_preferences_rels_parent_idx\` ON \`payload_preferences_rels\` (\`parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_preferences_rels_path_idx\` ON \`payload_preferences_rels\` (\`path\`);`)
  await db.execute(sql`CREATE INDEX \`payload_preferences_rels_users_id_idx\` ON \`payload_preferences_rels\` (\`users_id\`);`)
  await db.execute(sql`CREATE INDEX \`payload_migrations_updated_at_idx\` ON \`payload_migrations\` (\`updated_at\`);`)
  await db.execute(sql`CREATE INDEX \`payload_migrations_created_at_idx\` ON \`payload_migrations\` (\`created_at\`);`)
  await db.execute(sql`CREATE INDEX \`system_grade_table_grade_letters_order_idx\` ON \`system_grade_table_grade_letters\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`system_grade_table_grade_letters_parent_id_idx\` ON \`system_grade_table_grade_letters\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`appearance_settings_additional_css_stylesheets_order_idx\` ON \`appearance_settings_additional_css_stylesheets\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`appearance_settings_additional_css_stylesheets_parent_id_idx\` ON \`appearance_settings_additional_css_stylesheets\` (\`_parent_id\`);`)
  await db.execute(sql`CREATE INDEX \`appearance_settings_logo_light_idx\` ON \`appearance_settings\` (\`logo_light_id\`);`)
  await db.execute(sql`CREATE INDEX \`appearance_settings_logo_dark_idx\` ON \`appearance_settings\` (\`logo_dark_id\`);`)
  await db.execute(sql`CREATE INDEX \`appearance_settings_compact_logo_light_idx\` ON \`appearance_settings\` (\`compact_logo_light_id\`);`)
  await db.execute(sql`CREATE INDEX \`appearance_settings_compact_logo_dark_idx\` ON \`appearance_settings\` (\`compact_logo_dark_id\`);`)
  await db.execute(sql`CREATE INDEX \`appearance_settings_favicon_light_idx\` ON \`appearance_settings\` (\`favicon_light_id\`);`)
  await db.execute(sql`CREATE INDEX \`appearance_settings_favicon_dark_idx\` ON \`appearance_settings\` (\`favicon_dark_id\`);`)
  await db.execute(sql`CREATE INDEX \`analytics_settings_additional_js_scripts_order_idx\` ON \`analytics_settings_additional_js_scripts\` (\`_order\`);`)
  await db.execute(sql`CREATE INDEX \`analytics_settings_additional_js_scripts_parent_id_idx\` ON \`analytics_settings_additional_js_scripts\` (\`_parent_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`SET FOREIGN_KEY_CHECKS = 0;`)
  await db.execute(sql`DROP TABLE \`users_sessions\`;`)
  await db.execute(sql`DROP TABLE \`users\`;`)
  await db.execute(sql`DROP TABLE \`courses_recurring_schedules_days_of_week\`;`)
  await db.execute(sql`DROP TABLE \`courses_recurring_schedules\`;`)
  await db.execute(sql`DROP TABLE \`courses_specific_dates\`;`)
  await db.execute(sql`DROP TABLE \`courses_tags\`;`)
  await db.execute(sql`DROP TABLE \`courses\`;`)
  await db.execute(sql`DROP TABLE \`courses_rels\`;`)
  await db.execute(sql`DROP TABLE \`course_sections\`;`)
  await db.execute(sql`DROP TABLE \`course_categories\`;`)
  await db.execute(sql`DROP TABLE \`category_role_assignments\`;`)
  await db.execute(sql`DROP TABLE \`enrollments\`;`)
  await db.execute(sql`DROP TABLE \`enrollments_rels\`;`)
  await db.execute(sql`DROP TABLE \`activity_modules\`;`)
  await db.execute(sql`DROP TABLE \`activity_module_grants\`;`)
  await db.execute(sql`DROP TABLE \`pages\`;`)
  await db.execute(sql`DROP TABLE \`pages_rels\`;`)
  await db.execute(sql`DROP TABLE \`whiteboards\`;`)
  await db.execute(sql`DROP TABLE \`assignments_allowed_file_types\`;`)
  await db.execute(sql`DROP TABLE \`assignments\`;`)
  await db.execute(sql`DROP TABLE \`quizzes\`;`)
  await db.execute(sql`DROP TABLE \`discussions_pinned_threads\`;`)
  await db.execute(sql`DROP TABLE \`discussions\`;`)
  await db.execute(sql`DROP TABLE \`course_activity_module_links\`;`)
  await db.execute(sql`DROP TABLE \`media\`;`)
  await db.execute(sql`DROP TABLE \`notes\`;`)
  await db.execute(sql`DROP TABLE \`notes_rels\`;`)
  await db.execute(sql`DROP TABLE \`gradebooks\`;`)
  await db.execute(sql`DROP TABLE \`gradebook_categories\`;`)
  await db.execute(sql`DROP TABLE \`gradebook_items\`;`)
  await db.execute(sql`DROP TABLE \`assignment_submissions_attachments\`;`)
  await db.execute(sql`DROP TABLE \`assignment_submissions\`;`)
  await db.execute(sql`DROP TABLE \`quiz_submissions_answers_multiple_choice_answers\`;`)
  await db.execute(sql`DROP TABLE \`quiz_submissions_answers\`;`)
  await db.execute(sql`DROP TABLE \`quiz_submissions_flagged_questions\`;`)
  await db.execute(sql`DROP TABLE \`quiz_submissions_completed_nested_quizzes\`;`)
  await db.execute(sql`DROP TABLE \`quiz_submissions\`;`)
  await db.execute(sql`DROP TABLE \`discussion_submissions_attachments\`;`)
  await db.execute(sql`DROP TABLE \`discussion_submissions_upvotes\`;`)
  await db.execute(sql`DROP TABLE \`discussion_submissions\`;`)
  await db.execute(sql`DROP TABLE \`course_grade_tables_grade_letters\`;`)
  await db.execute(sql`DROP TABLE \`course_grade_tables\`;`)
  await db.execute(sql`DROP TABLE \`groups\`;`)
  await db.execute(sql`DROP TABLE \`user_grades_adjustments\`;`)
  await db.execute(sql`DROP TABLE \`user_grades\`;`)
  await db.execute(sql`DROP TABLE \`user_grades_rels\`;`)
  await db.execute(sql`DROP TABLE \`files\`;`)
  await db.execute(sql`DROP TABLE \`files_rels\`;`)
  await db.execute(sql`DROP TABLE \`search\`;`)
  await db.execute(sql`DROP TABLE \`search_rels\`;`)
  await db.execute(sql`DROP TABLE \`payload_kv\`;`)
  await db.execute(sql`DROP TABLE \`payload_jobs_log\`;`)
  await db.execute(sql`DROP TABLE \`payload_jobs\`;`)
  await db.execute(sql`DROP TABLE \`payload_locked_documents\`;`)
  await db.execute(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.execute(sql`DROP TABLE \`payload_preferences\`;`)
  await db.execute(sql`DROP TABLE \`payload_preferences_rels\`;`)
  await db.execute(sql`DROP TABLE \`payload_migrations\`;`)
  await db.execute(sql`DROP TABLE \`system_grade_table_grade_letters\`;`)
  await db.execute(sql`DROP TABLE \`system_grade_table\`;`)
  await db.execute(sql`DROP TABLE \`registration_settings\`;`)
  await db.execute(sql`DROP TABLE \`maintenance_settings\`;`)
  await db.execute(sql`DROP TABLE \`site_policies\`;`)
  await db.execute(sql`DROP TABLE \`appearance_settings_additional_css_stylesheets\`;`)
  await db.execute(sql`DROP TABLE \`appearance_settings\`;`)
  await db.execute(sql`DROP TABLE \`analytics_settings_additional_js_scripts\`;`)
  await db.execute(sql`DROP TABLE \`analytics_settings\`;`)
  await db.execute(sql`DROP TABLE \`payload_jobs_stats\`;`)
  await db.execute(sql`SET FOREIGN_KEY_CHECKS = 1;`)
}
