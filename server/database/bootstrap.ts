import { sql } from 'drizzle-orm'
import type { Database } from './index'

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "categories" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "slug" text NOT NULL UNIQUE,
    "description" text,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "tags" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "slug" text NOT NULL UNIQUE,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "users" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "email" text NOT NULL UNIQUE,
    "name" text NOT NULL,
    "password_hash" text NOT NULL,
    "avatar_url" text,
    "bio" text,
    "role" text DEFAULT 'admin' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "site_settings" (
    "key" text PRIMARY KEY NOT NULL,
    "value" jsonb NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "posts" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "slug" text NOT NULL,
    "title" text NOT NULL,
    "summary" text DEFAULT '' NOT NULL,
    "content_md" text DEFAULT '' NOT NULL,
    "content_html" text DEFAULT '' NOT NULL,
    "toc_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "cover_url" text,
    "license" text,
    "category_id" integer REFERENCES "categories"("id") ON DELETE SET NULL,
    "author_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
    "status" text DEFAULT 'draft' NOT NULL,
    "is_pinned" boolean DEFAULT false NOT NULL,
    "views_count" integer DEFAULT 0 NOT NULL,
    "published_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "post_tags" (
    "post_id" uuid NOT NULL REFERENCES "posts"("id") ON DELETE CASCADE,
    "tag_id" integer NOT NULL REFERENCES "tags"("id") ON DELETE CASCADE,
    PRIMARY KEY ("post_id", "tag_id")
  )`,
  `CREATE TABLE IF NOT EXISTS "comments" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "post_id" uuid NOT NULL REFERENCES "posts"("id") ON DELETE CASCADE,
    "parent_id" uuid,
    "root_id" uuid,
    "author_name" text NOT NULL,
    "author_email" text NOT NULL,
    "author_url" text,
    "avatar_hash" text NOT NULL,
    "is_admin" boolean DEFAULT false NOT NULL,
    "content_md" text NOT NULL,
    "content_html" text NOT NULL,
    "status" text DEFAULT 'approved' NOT NULL,
    "ip_hash" text DEFAULT '' NOT NULL,
    "user_agent" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "projects" (
    "id" serial PRIMARY KEY NOT NULL,
    "title" text NOT NULL,
    "description" text DEFAULT '' NOT NULL,
    "url" text NOT NULL,
    "cover_url" text,
    "featured" boolean DEFAULT true NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "friends" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "description" text DEFAULT '' NOT NULL,
    "url" text NOT NULL,
    "avatar_url" text,
    "status" text DEFAULT 'active' NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "media" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "r2_key" text NOT NULL UNIQUE,
    "url" text NOT NULL,
    "filename" text NOT NULL,
    "mime_type" text NOT NULL,
    "size" integer NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "license" text`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "posts_slug_idx" ON "posts" ("slug")`,
  `CREATE INDEX IF NOT EXISTS "posts_status_published_idx" ON "posts" ("status", "published_at")`,
  `CREATE INDEX IF NOT EXISTS "posts_category_idx" ON "posts" ("category_id")`,
  `CREATE INDEX IF NOT EXISTS "comments_post_status_idx" ON "comments" ("post_id", "status", "created_at")`,
  `CREATE INDEX IF NOT EXISTS "comments_ip_created_idx" ON "comments" ("ip_hash", "created_at")`
]

export async function ensureDatabaseSchema(db: Database): Promise<void> {
  for (const stmt of SCHEMA_STATEMENTS) {
    await db.execute(sql.raw(stmt))
  }
}
