import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`users_sessions\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`created_at\` text,
  	\`expires_at\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`users_sessions_order_idx\` ON \`users_sessions\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`users_sessions_parent_id_idx\` ON \`users_sessions\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`users\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`name\` text NOT NULL,
  	\`role\` text DEFAULT 'admin' NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`enable_a_p_i_key\` integer,
  	\`api_key\` text,
  	\`api_key_index\` text,
  	\`email\` text NOT NULL,
  	\`reset_password_token\` text,
  	\`reset_password_expiration\` text,
  	\`salt\` text,
  	\`hash\` text,
  	\`login_attempts\` numeric DEFAULT 0,
  	\`lock_until\` text
  );
  `)
  await db.run(sql`CREATE INDEX \`users_updated_at_idx\` ON \`users\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`users_created_at_idx\` ON \`users\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`users_email_idx\` ON \`users\` (\`email\`);`)
  await db.run(sql`CREATE TABLE \`site_settings\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`config\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft'
  );
  `)
  await db.run(sql`CREATE INDEX \`site_settings_updated_at_idx\` ON \`site_settings\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`site_settings_created_at_idx\` ON \`site_settings\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`site_settings__status_idx\` ON \`site_settings\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_site_settings_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_config\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`snapshot\` integer,
  	\`published_locale\` text,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`site_settings\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_site_settings_v_parent_idx\` ON \`_site_settings_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_site_settings_v_version_version_updated_at_idx\` ON \`_site_settings_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_site_settings_v_version_version_created_at_idx\` ON \`_site_settings_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_site_settings_v_version_version__status_idx\` ON \`_site_settings_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_site_settings_v_created_at_idx\` ON \`_site_settings_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_site_settings_v_updated_at_idx\` ON \`_site_settings_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_site_settings_v_snapshot_idx\` ON \`_site_settings_v\` (\`snapshot\`);`)
  await db.run(sql`CREATE INDEX \`_site_settings_v_published_locale_idx\` ON \`_site_settings_v\` (\`published_locale\`);`)
  await db.run(sql`CREATE INDEX \`_site_settings_v_latest_idx\` ON \`_site_settings_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`home_pages\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`seo_meta_robots_index\` integer DEFAULT true,
  	\`seo_meta_robots_follow\` integer DEFAULT true,
  	\`seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`primary_cta\` text,
  	\`secondary_cta\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft'
  );
  `)
  await db.run(sql`CREATE INDEX \`home_pages_updated_at_idx\` ON \`home_pages\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`home_pages_created_at_idx\` ON \`home_pages\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`home_pages__status_idx\` ON \`home_pages\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`home_pages_locales\` (
  	\`seo_meta_meta_title\` text,
  	\`seo_meta_meta_description\` text,
  	\`seo_meta_canonical\` text,
  	\`seo_meta_keywords\` text,
  	\`seo_meta_path\` text,
  	\`seo_meta_og_title\` text,
  	\`seo_meta_og_description\` text,
  	\`seo_meta_og_image\` text,
  	\`seo_meta_json_ld\` text,
  	\`badge\` text,
  	\`title\` text,
  	\`description\` text,
  	\`bento_title\` text,
  	\`bento_description\` text,
  	\`tool_section_title\` text,
  	\`tool_section_description\` text,
  	\`examples_title\` text,
  	\`examples_description\` text,
  	\`final_title\` text,
  	\`final_description\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`home_pages\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`home_pages_locales_locale_parent_id_unique\` ON \`home_pages_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_home_pages_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_seo_meta_robots_index\` integer DEFAULT true,
  	\`version_seo_meta_robots_follow\` integer DEFAULT true,
  	\`version_seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`version_primary_cta\` text,
  	\`version_secondary_cta\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`snapshot\` integer,
  	\`published_locale\` text,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`home_pages\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_home_pages_v_parent_idx\` ON \`_home_pages_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_home_pages_v_version_version_updated_at_idx\` ON \`_home_pages_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_home_pages_v_version_version_created_at_idx\` ON \`_home_pages_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_home_pages_v_version_version__status_idx\` ON \`_home_pages_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_home_pages_v_created_at_idx\` ON \`_home_pages_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_home_pages_v_updated_at_idx\` ON \`_home_pages_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_home_pages_v_snapshot_idx\` ON \`_home_pages_v\` (\`snapshot\`);`)
  await db.run(sql`CREATE INDEX \`_home_pages_v_published_locale_idx\` ON \`_home_pages_v\` (\`published_locale\`);`)
  await db.run(sql`CREATE INDEX \`_home_pages_v_latest_idx\` ON \`_home_pages_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`_home_pages_v_locales\` (
  	\`version_seo_meta_meta_title\` text,
  	\`version_seo_meta_meta_description\` text,
  	\`version_seo_meta_canonical\` text,
  	\`version_seo_meta_keywords\` text,
  	\`version_seo_meta_path\` text,
  	\`version_seo_meta_og_title\` text,
  	\`version_seo_meta_og_description\` text,
  	\`version_seo_meta_og_image\` text,
  	\`version_seo_meta_json_ld\` text,
  	\`version_badge\` text,
  	\`version_title\` text,
  	\`version_description\` text,
  	\`version_bento_title\` text,
  	\`version_bento_description\` text,
  	\`version_tool_section_title\` text,
  	\`version_tool_section_description\` text,
  	\`version_examples_title\` text,
  	\`version_examples_description\` text,
  	\`version_final_title\` text,
  	\`version_final_description\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_home_pages_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`_home_pages_v_locales_locale_parent_id_unique\` ON \`_home_pages_v_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`pricing_pages\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`seo_meta_robots_index\` integer DEFAULT true,
  	\`seo_meta_robots_follow\` integer DEFAULT true,
  	\`seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`plans\` text,
  	\`faq\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft'
  );
  `)
  await db.run(sql`CREATE INDEX \`pricing_pages_updated_at_idx\` ON \`pricing_pages\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`pricing_pages_created_at_idx\` ON \`pricing_pages\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`pricing_pages__status_idx\` ON \`pricing_pages\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`pricing_pages_locales\` (
  	\`seo_meta_meta_title\` text,
  	\`seo_meta_meta_description\` text,
  	\`seo_meta_canonical\` text,
  	\`seo_meta_keywords\` text,
  	\`seo_meta_path\` text,
  	\`seo_meta_og_title\` text,
  	\`seo_meta_og_description\` text,
  	\`seo_meta_og_image\` text,
  	\`seo_meta_json_ld\` text,
  	\`badge\` text,
  	\`title\` text,
  	\`description\` text,
  	\`monthly_label\` text,
  	\`yearly_label\` text,
  	\`savings_label\` text,
  	\`note\` text,
  	\`faq_title\` text,
  	\`faq_description\` text,
  	\`final_title\` text,
  	\`final_description\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`pricing_pages\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`pricing_pages_locales_locale_parent_id_unique\` ON \`pricing_pages_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_pricing_pages_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_seo_meta_robots_index\` integer DEFAULT true,
  	\`version_seo_meta_robots_follow\` integer DEFAULT true,
  	\`version_seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`version_plans\` text,
  	\`version_faq\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`snapshot\` integer,
  	\`published_locale\` text,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`pricing_pages\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_pricing_pages_v_parent_idx\` ON \`_pricing_pages_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_pricing_pages_v_version_version_updated_at_idx\` ON \`_pricing_pages_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_pricing_pages_v_version_version_created_at_idx\` ON \`_pricing_pages_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_pricing_pages_v_version_version__status_idx\` ON \`_pricing_pages_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_pricing_pages_v_created_at_idx\` ON \`_pricing_pages_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_pricing_pages_v_updated_at_idx\` ON \`_pricing_pages_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_pricing_pages_v_snapshot_idx\` ON \`_pricing_pages_v\` (\`snapshot\`);`)
  await db.run(sql`CREATE INDEX \`_pricing_pages_v_published_locale_idx\` ON \`_pricing_pages_v\` (\`published_locale\`);`)
  await db.run(sql`CREATE INDEX \`_pricing_pages_v_latest_idx\` ON \`_pricing_pages_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`_pricing_pages_v_locales\` (
  	\`version_seo_meta_meta_title\` text,
  	\`version_seo_meta_meta_description\` text,
  	\`version_seo_meta_canonical\` text,
  	\`version_seo_meta_keywords\` text,
  	\`version_seo_meta_path\` text,
  	\`version_seo_meta_og_title\` text,
  	\`version_seo_meta_og_description\` text,
  	\`version_seo_meta_og_image\` text,
  	\`version_seo_meta_json_ld\` text,
  	\`version_badge\` text,
  	\`version_title\` text,
  	\`version_description\` text,
  	\`version_monthly_label\` text,
  	\`version_yearly_label\` text,
  	\`version_savings_label\` text,
  	\`version_note\` text,
  	\`version_faq_title\` text,
  	\`version_faq_description\` text,
  	\`version_final_title\` text,
  	\`version_final_description\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_pricing_pages_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`_pricing_pages_v_locales_locale_parent_id_unique\` ON \`_pricing_pages_v_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`faq_pages\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`seo_meta_robots_index\` integer DEFAULT true,
  	\`seo_meta_robots_follow\` integer DEFAULT true,
  	\`seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`items\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft'
  );
  `)
  await db.run(sql`CREATE INDEX \`faq_pages_updated_at_idx\` ON \`faq_pages\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`faq_pages_created_at_idx\` ON \`faq_pages\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`faq_pages__status_idx\` ON \`faq_pages\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`faq_pages_locales\` (
  	\`seo_meta_meta_title\` text,
  	\`seo_meta_meta_description\` text,
  	\`seo_meta_canonical\` text,
  	\`seo_meta_keywords\` text,
  	\`seo_meta_path\` text,
  	\`seo_meta_og_title\` text,
  	\`seo_meta_og_description\` text,
  	\`seo_meta_og_image\` text,
  	\`seo_meta_json_ld\` text,
  	\`title\` text,
  	\`subtitle\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`faq_pages\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`faq_pages_locales_locale_parent_id_unique\` ON \`faq_pages_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_faq_pages_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_seo_meta_robots_index\` integer DEFAULT true,
  	\`version_seo_meta_robots_follow\` integer DEFAULT true,
  	\`version_seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`version_items\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`snapshot\` integer,
  	\`published_locale\` text,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`faq_pages\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_faq_pages_v_parent_idx\` ON \`_faq_pages_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_faq_pages_v_version_version_updated_at_idx\` ON \`_faq_pages_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_faq_pages_v_version_version_created_at_idx\` ON \`_faq_pages_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_faq_pages_v_version_version__status_idx\` ON \`_faq_pages_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_faq_pages_v_created_at_idx\` ON \`_faq_pages_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_faq_pages_v_updated_at_idx\` ON \`_faq_pages_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_faq_pages_v_snapshot_idx\` ON \`_faq_pages_v\` (\`snapshot\`);`)
  await db.run(sql`CREATE INDEX \`_faq_pages_v_published_locale_idx\` ON \`_faq_pages_v\` (\`published_locale\`);`)
  await db.run(sql`CREATE INDEX \`_faq_pages_v_latest_idx\` ON \`_faq_pages_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`_faq_pages_v_locales\` (
  	\`version_seo_meta_meta_title\` text,
  	\`version_seo_meta_meta_description\` text,
  	\`version_seo_meta_canonical\` text,
  	\`version_seo_meta_keywords\` text,
  	\`version_seo_meta_path\` text,
  	\`version_seo_meta_og_title\` text,
  	\`version_seo_meta_og_description\` text,
  	\`version_seo_meta_og_image\` text,
  	\`version_seo_meta_json_ld\` text,
  	\`version_title\` text,
  	\`version_subtitle\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_faq_pages_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`_faq_pages_v_locales_locale_parent_id_unique\` ON \`_faq_pages_v_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`blogs_pages\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`seo_meta_robots_index\` integer DEFAULT true,
  	\`seo_meta_robots_follow\` integer DEFAULT true,
  	\`seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft'
  );
  `)
  await db.run(sql`CREATE INDEX \`blogs_pages_updated_at_idx\` ON \`blogs_pages\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`blogs_pages_created_at_idx\` ON \`blogs_pages\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`blogs_pages__status_idx\` ON \`blogs_pages\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`blogs_pages_locales\` (
  	\`seo_meta_meta_title\` text,
  	\`seo_meta_meta_description\` text,
  	\`seo_meta_canonical\` text,
  	\`seo_meta_keywords\` text,
  	\`seo_meta_path\` text,
  	\`seo_meta_og_title\` text,
  	\`seo_meta_og_description\` text,
  	\`seo_meta_og_image\` text,
  	\`seo_meta_json_ld\` text,
  	\`badge\` text,
  	\`title\` text,
  	\`description\` text,
  	\`feature_cta\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`blogs_pages\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`blogs_pages_locales_locale_parent_id_unique\` ON \`blogs_pages_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_blogs_pages_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_seo_meta_robots_index\` integer DEFAULT true,
  	\`version_seo_meta_robots_follow\` integer DEFAULT true,
  	\`version_seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`snapshot\` integer,
  	\`published_locale\` text,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`blogs_pages\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_blogs_pages_v_parent_idx\` ON \`_blogs_pages_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_blogs_pages_v_version_version_updated_at_idx\` ON \`_blogs_pages_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_blogs_pages_v_version_version_created_at_idx\` ON \`_blogs_pages_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_blogs_pages_v_version_version__status_idx\` ON \`_blogs_pages_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_blogs_pages_v_created_at_idx\` ON \`_blogs_pages_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_blogs_pages_v_updated_at_idx\` ON \`_blogs_pages_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_blogs_pages_v_snapshot_idx\` ON \`_blogs_pages_v\` (\`snapshot\`);`)
  await db.run(sql`CREATE INDEX \`_blogs_pages_v_published_locale_idx\` ON \`_blogs_pages_v\` (\`published_locale\`);`)
  await db.run(sql`CREATE INDEX \`_blogs_pages_v_latest_idx\` ON \`_blogs_pages_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`_blogs_pages_v_locales\` (
  	\`version_seo_meta_meta_title\` text,
  	\`version_seo_meta_meta_description\` text,
  	\`version_seo_meta_canonical\` text,
  	\`version_seo_meta_keywords\` text,
  	\`version_seo_meta_path\` text,
  	\`version_seo_meta_og_title\` text,
  	\`version_seo_meta_og_description\` text,
  	\`version_seo_meta_og_image\` text,
  	\`version_seo_meta_json_ld\` text,
  	\`version_badge\` text,
  	\`version_title\` text,
  	\`version_description\` text,
  	\`version_feature_cta\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_blogs_pages_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`_blogs_pages_v_locales_locale_parent_id_unique\` ON \`_blogs_pages_v_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`tool_landing_pages\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`tool_slug\` text,
  	\`seo_meta_robots_index\` integer DEFAULT true,
  	\`seo_meta_robots_follow\` integer DEFAULT true,
  	\`seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`faq\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft'
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`tool_landing_pages_tool_slug_idx\` ON \`tool_landing_pages\` (\`tool_slug\`);`)
  await db.run(sql`CREATE INDEX \`tool_landing_pages_updated_at_idx\` ON \`tool_landing_pages\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`tool_landing_pages_created_at_idx\` ON \`tool_landing_pages\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`tool_landing_pages__status_idx\` ON \`tool_landing_pages\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`tool_landing_pages_locales\` (
  	\`seo_meta_meta_title\` text,
  	\`seo_meta_meta_description\` text,
  	\`seo_meta_canonical\` text,
  	\`seo_meta_keywords\` text,
  	\`seo_meta_path\` text,
  	\`seo_meta_og_title\` text,
  	\`seo_meta_og_description\` text,
  	\`seo_meta_og_image\` text,
  	\`seo_meta_json_ld\` text,
  	\`title\` text,
  	\`eyebrow\` text,
  	\`execute_hint\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`tool_landing_pages\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`tool_landing_pages_locales_locale_parent_id_unique\` ON \`tool_landing_pages_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_tool_landing_pages_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_tool_slug\` text,
  	\`version_seo_meta_robots_index\` integer DEFAULT true,
  	\`version_seo_meta_robots_follow\` integer DEFAULT true,
  	\`version_seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`version_faq\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`snapshot\` integer,
  	\`published_locale\` text,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`tool_landing_pages\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_tool_landing_pages_v_parent_idx\` ON \`_tool_landing_pages_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_tool_landing_pages_v_version_version_tool_slug_idx\` ON \`_tool_landing_pages_v\` (\`version_tool_slug\`);`)
  await db.run(sql`CREATE INDEX \`_tool_landing_pages_v_version_version_updated_at_idx\` ON \`_tool_landing_pages_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_tool_landing_pages_v_version_version_created_at_idx\` ON \`_tool_landing_pages_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_tool_landing_pages_v_version_version__status_idx\` ON \`_tool_landing_pages_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_tool_landing_pages_v_created_at_idx\` ON \`_tool_landing_pages_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_tool_landing_pages_v_updated_at_idx\` ON \`_tool_landing_pages_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_tool_landing_pages_v_snapshot_idx\` ON \`_tool_landing_pages_v\` (\`snapshot\`);`)
  await db.run(sql`CREATE INDEX \`_tool_landing_pages_v_published_locale_idx\` ON \`_tool_landing_pages_v\` (\`published_locale\`);`)
  await db.run(sql`CREATE INDEX \`_tool_landing_pages_v_latest_idx\` ON \`_tool_landing_pages_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`_tool_landing_pages_v_locales\` (
  	\`version_seo_meta_meta_title\` text,
  	\`version_seo_meta_meta_description\` text,
  	\`version_seo_meta_canonical\` text,
  	\`version_seo_meta_keywords\` text,
  	\`version_seo_meta_path\` text,
  	\`version_seo_meta_og_title\` text,
  	\`version_seo_meta_og_description\` text,
  	\`version_seo_meta_og_image\` text,
  	\`version_seo_meta_json_ld\` text,
  	\`version_title\` text,
  	\`version_eyebrow\` text,
  	\`version_execute_hint\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_tool_landing_pages_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`_tool_landing_pages_v_locales_locale_parent_id_unique\` ON \`_tool_landing_pages_v_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`blog_posts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`published_at\` text,
  	\`seo_meta_robots_index\` integer DEFAULT true,
  	\`seo_meta_robots_follow\` integer DEFAULT true,
  	\`seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft'
  );
  `)
  await db.run(sql`CREATE INDEX \`blog_posts_published_at_idx\` ON \`blog_posts\` (\`published_at\`);`)
  await db.run(sql`CREATE INDEX \`blog_posts_updated_at_idx\` ON \`blog_posts\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`blog_posts_created_at_idx\` ON \`blog_posts\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`blog_posts__status_idx\` ON \`blog_posts\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`blog_posts_locales\` (
  	\`slug\` text,
  	\`title\` text,
  	\`summary\` text,
  	\`body\` text,
  	\`tags\` text,
  	\`seo_meta_meta_title\` text,
  	\`seo_meta_meta_description\` text,
  	\`seo_meta_canonical\` text,
  	\`seo_meta_keywords\` text,
  	\`seo_meta_path\` text,
  	\`seo_meta_og_title\` text,
  	\`seo_meta_og_description\` text,
  	\`seo_meta_og_image\` text,
  	\`seo_meta_json_ld\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`blog_posts\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`blog_posts_slug_idx\` ON \`blog_posts_locales\` (\`slug\`,\`_locale\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`blog_posts_locales_locale_parent_id_unique\` ON \`blog_posts_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_blog_posts_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_published_at\` text,
  	\`version_seo_meta_robots_index\` integer DEFAULT true,
  	\`version_seo_meta_robots_follow\` integer DEFAULT true,
  	\`version_seo_meta_twitter_card\` text DEFAULT 'summary_large_image',
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`snapshot\` integer,
  	\`published_locale\` text,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`blog_posts\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_blog_posts_v_parent_idx\` ON \`_blog_posts_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_blog_posts_v_version_version_published_at_idx\` ON \`_blog_posts_v\` (\`version_published_at\`);`)
  await db.run(sql`CREATE INDEX \`_blog_posts_v_version_version_updated_at_idx\` ON \`_blog_posts_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_blog_posts_v_version_version_created_at_idx\` ON \`_blog_posts_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_blog_posts_v_version_version__status_idx\` ON \`_blog_posts_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_blog_posts_v_created_at_idx\` ON \`_blog_posts_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_blog_posts_v_updated_at_idx\` ON \`_blog_posts_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_blog_posts_v_snapshot_idx\` ON \`_blog_posts_v\` (\`snapshot\`);`)
  await db.run(sql`CREATE INDEX \`_blog_posts_v_published_locale_idx\` ON \`_blog_posts_v\` (\`published_locale\`);`)
  await db.run(sql`CREATE INDEX \`_blog_posts_v_latest_idx\` ON \`_blog_posts_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`_blog_posts_v_locales\` (
  	\`version_slug\` text,
  	\`version_title\` text,
  	\`version_summary\` text,
  	\`version_body\` text,
  	\`version_tags\` text,
  	\`version_seo_meta_meta_title\` text,
  	\`version_seo_meta_meta_description\` text,
  	\`version_seo_meta_canonical\` text,
  	\`version_seo_meta_keywords\` text,
  	\`version_seo_meta_path\` text,
  	\`version_seo_meta_og_title\` text,
  	\`version_seo_meta_og_description\` text,
  	\`version_seo_meta_og_image\` text,
  	\`version_seo_meta_json_ld\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_blog_posts_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_blog_posts_v_version_version_slug_idx\` ON \`_blog_posts_v_locales\` (\`version_slug\`,\`_locale\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`_blog_posts_v_locales_locale_parent_id_unique\` ON \`_blog_posts_v_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`ops_configs\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`hidden_tool_slugs\` text,
  	\`announcement_bar\` text,
  	\`campaign_slots\` text,
  	\`keyword_sets\` text,
  	\`redirects\` text,
  	\`experiments\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft'
  );
  `)
  await db.run(sql`CREATE INDEX \`ops_configs_updated_at_idx\` ON \`ops_configs\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`ops_configs_created_at_idx\` ON \`ops_configs\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`ops_configs__status_idx\` ON \`ops_configs\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_ops_configs_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_hidden_tool_slugs\` text,
  	\`version_announcement_bar\` text,
  	\`version_campaign_slots\` text,
  	\`version_keyword_sets\` text,
  	\`version_redirects\` text,
  	\`version_experiments\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`snapshot\` integer,
  	\`published_locale\` text,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`ops_configs\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_ops_configs_v_parent_idx\` ON \`_ops_configs_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_ops_configs_v_version_version_updated_at_idx\` ON \`_ops_configs_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_ops_configs_v_version_version_created_at_idx\` ON \`_ops_configs_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_ops_configs_v_version_version__status_idx\` ON \`_ops_configs_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_ops_configs_v_created_at_idx\` ON \`_ops_configs_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_ops_configs_v_updated_at_idx\` ON \`_ops_configs_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_ops_configs_v_snapshot_idx\` ON \`_ops_configs_v\` (\`snapshot\`);`)
  await db.run(sql`CREATE INDEX \`_ops_configs_v_published_locale_idx\` ON \`_ops_configs_v\` (\`published_locale\`);`)
  await db.run(sql`CREATE INDEX \`_ops_configs_v_latest_idx\` ON \`_ops_configs_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`payload_kv\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`key\` text NOT NULL,
  	\`data\` text NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`payload_kv_key_idx\` ON \`payload_kv\` (\`key\`);`)
  await db.run(sql`CREATE TABLE \`payload_locked_documents\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`global_slug\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_global_slug_idx\` ON \`payload_locked_documents\` (\`global_slug\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_updated_at_idx\` ON \`payload_locked_documents\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_created_at_idx\` ON \`payload_locked_documents\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` integer,
  	\`site_settings_id\` integer,
  	\`home_pages_id\` integer,
  	\`pricing_pages_id\` integer,
  	\`faq_pages_id\` integer,
  	\`blogs_pages_id\` integer,
  	\`tool_landing_pages_id\` integer,
  	\`blog_posts_id\` integer,
  	\`ops_configs_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`site_settings_id\`) REFERENCES \`site_settings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`home_pages_id\`) REFERENCES \`home_pages\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`pricing_pages_id\`) REFERENCES \`pricing_pages\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`faq_pages_id\`) REFERENCES \`faq_pages\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`blogs_pages_id\`) REFERENCES \`blogs_pages\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`tool_landing_pages_id\`) REFERENCES \`tool_landing_pages\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`blog_posts_id\`) REFERENCES \`blog_posts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`ops_configs_id\`) REFERENCES \`ops_configs\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_site_settings_id_idx\` ON \`payload_locked_documents_rels\` (\`site_settings_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_home_pages_id_idx\` ON \`payload_locked_documents_rels\` (\`home_pages_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_pricing_pages_id_idx\` ON \`payload_locked_documents_rels\` (\`pricing_pages_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_faq_pages_id_idx\` ON \`payload_locked_documents_rels\` (\`faq_pages_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_blogs_pages_id_idx\` ON \`payload_locked_documents_rels\` (\`blogs_pages_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_tool_landing_pages_id_idx\` ON \`payload_locked_documents_rels\` (\`tool_landing_pages_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_blog_posts_id_idx\` ON \`payload_locked_documents_rels\` (\`blog_posts_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_ops_configs_id_idx\` ON \`payload_locked_documents_rels\` (\`ops_configs_id\`);`)
  await db.run(sql`CREATE TABLE \`payload_preferences\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`key\` text,
  	\`value\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_preferences_key_idx\` ON \`payload_preferences\` (\`key\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_updated_at_idx\` ON \`payload_preferences\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_created_at_idx\` ON \`payload_preferences\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`payload_preferences_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_preferences\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_order_idx\` ON \`payload_preferences_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_parent_idx\` ON \`payload_preferences_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_path_idx\` ON \`payload_preferences_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_users_id_idx\` ON \`payload_preferences_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE TABLE \`payload_migrations\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`name\` text,
  	\`batch\` numeric,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_migrations_updated_at_idx\` ON \`payload_migrations\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_migrations_created_at_idx\` ON \`payload_migrations\` (\`created_at\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`users_sessions\`;`)
  await db.run(sql`DROP TABLE \`users\`;`)
  await db.run(sql`DROP TABLE \`site_settings\`;`)
  await db.run(sql`DROP TABLE \`_site_settings_v\`;`)
  await db.run(sql`DROP TABLE \`home_pages\`;`)
  await db.run(sql`DROP TABLE \`home_pages_locales\`;`)
  await db.run(sql`DROP TABLE \`_home_pages_v\`;`)
  await db.run(sql`DROP TABLE \`_home_pages_v_locales\`;`)
  await db.run(sql`DROP TABLE \`pricing_pages\`;`)
  await db.run(sql`DROP TABLE \`pricing_pages_locales\`;`)
  await db.run(sql`DROP TABLE \`_pricing_pages_v\`;`)
  await db.run(sql`DROP TABLE \`_pricing_pages_v_locales\`;`)
  await db.run(sql`DROP TABLE \`faq_pages\`;`)
  await db.run(sql`DROP TABLE \`faq_pages_locales\`;`)
  await db.run(sql`DROP TABLE \`_faq_pages_v\`;`)
  await db.run(sql`DROP TABLE \`_faq_pages_v_locales\`;`)
  await db.run(sql`DROP TABLE \`blogs_pages\`;`)
  await db.run(sql`DROP TABLE \`blogs_pages_locales\`;`)
  await db.run(sql`DROP TABLE \`_blogs_pages_v\`;`)
  await db.run(sql`DROP TABLE \`_blogs_pages_v_locales\`;`)
  await db.run(sql`DROP TABLE \`tool_landing_pages\`;`)
  await db.run(sql`DROP TABLE \`tool_landing_pages_locales\`;`)
  await db.run(sql`DROP TABLE \`_tool_landing_pages_v\`;`)
  await db.run(sql`DROP TABLE \`_tool_landing_pages_v_locales\`;`)
  await db.run(sql`DROP TABLE \`blog_posts\`;`)
  await db.run(sql`DROP TABLE \`blog_posts_locales\`;`)
  await db.run(sql`DROP TABLE \`_blog_posts_v\`;`)
  await db.run(sql`DROP TABLE \`_blog_posts_v_locales\`;`)
  await db.run(sql`DROP TABLE \`ops_configs\`;`)
  await db.run(sql`DROP TABLE \`_ops_configs_v\`;`)
  await db.run(sql`DROP TABLE \`payload_kv\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_preferences\`;`)
  await db.run(sql`DROP TABLE \`payload_preferences_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_migrations\`;`)
}
