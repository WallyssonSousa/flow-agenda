import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitAuth1700000000000 implements MigrationInterface {
  name = 'InitAuth1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ─── ENUM: user role ───────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TYPE "public"."users_role_enum" AS ENUM(
        'OWNER', 'ADMIN', 'STAFF', 'PROFESSIONAL'
      )
    `);

    // ─── TENANTS ──────────────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "tenants" (
        "id"         UUID              NOT NULL DEFAULT gen_random_uuid(),
        "name"       VARCHAR(255)      NOT NULL,
        "slug"       VARCHAR(100)      NOT NULL,
        "plan"       VARCHAR(50)       NOT NULL DEFAULT 'free',
        "active"     BOOLEAN           NOT NULL DEFAULT true,
        "created_at" TIMESTAMP         NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP         NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        CONSTRAINT "UQ_tenants_slug"   UNIQUE ("slug"),
        CONSTRAINT "PK_tenants"        PRIMARY KEY ("id")
      )
    `);

    // ─── USERS ────────────────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id"            UUID                         NOT NULL DEFAULT gen_random_uuid(),
        "tenant_id"     UUID                         NOT NULL,
        "name"          VARCHAR(255)                 NOT NULL,
        "email"         VARCHAR(255)                 NOT NULL,
        "password_hash" TEXT                         NOT NULL,
        "role"          "public"."users_role_enum"   NOT NULL DEFAULT 'STAFF',
        "active"        BOOLEAN                      NOT NULL DEFAULT true,
        "created_at"    TIMESTAMP                    NOT NULL DEFAULT now(),
        "updated_at"    TIMESTAMP                    NOT NULL DEFAULT now(),
        "deleted_at"    TIMESTAMP,
        CONSTRAINT "UQ_users_email_tenant"  UNIQUE ("email", "tenant_id"),
        CONSTRAINT "PK_users"               PRIMARY KEY ("id")
      )
    `);

    // ─── REFRESH TOKENS ───────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "refresh_tokens" (
        "id"         UUID      NOT NULL DEFAULT gen_random_uuid(),
        "user_id"    UUID      NOT NULL,
        "token"      TEXT      NOT NULL,
        "expires_at" TIMESTAMP NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "revoked_at" TIMESTAMP,
        CONSTRAINT "UQ_refresh_tokens_token"  UNIQUE ("token"),
        CONSTRAINT "PK_refresh_tokens"        PRIMARY KEY ("id")
      )
    `);

    // ─── INDEXES ──────────────────────────────────────────────────────────
    await queryRunner.query(`CREATE INDEX "IDX_users_tenant_id"          ON "users"          ("tenant_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_users_email"              ON "users"          ("email")`);
    await queryRunner.query(`CREATE INDEX "IDX_users_active"             ON "users"          ("active")`);
    await queryRunner.query(`CREATE INDEX "IDX_refresh_tokens_user_id"   ON "refresh_tokens" ("user_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_refresh_tokens_token"     ON "refresh_tokens" ("token")`);
    await queryRunner.query(`CREATE INDEX "IDX_refresh_tokens_revoked"   ON "refresh_tokens" ("revoked_at")`);

    // ─── FOREIGN KEYS ─────────────────────────────────────────────────────
    await queryRunner.query(`
      ALTER TABLE "users"
        ADD CONSTRAINT "FK_users_tenant_id"
        FOREIGN KEY ("tenant_id")
        REFERENCES "tenants"("id")
        ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "refresh_tokens"
        ADD CONSTRAINT "FK_refresh_tokens_user_id"
        FOREIGN KEY ("user_id")
        REFERENCES "users"("id")
        ON DELETE CASCADE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_refresh_tokens_user_id"`);
    await queryRunner.query(`ALTER TABLE "users"          DROP CONSTRAINT "FK_users_tenant_id"`);

    await queryRunner.query(`DROP INDEX "IDX_refresh_tokens_revoked"`);
    await queryRunner.query(`DROP INDEX "IDX_refresh_tokens_token"`);
    await queryRunner.query(`DROP INDEX "IDX_refresh_tokens_user_id"`);
    await queryRunner.query(`DROP INDEX "IDX_users_active"`);
    await queryRunner.query(`DROP INDEX "IDX_users_email"`);
    await queryRunner.query(`DROP INDEX "IDX_users_tenant_id"`);

    await queryRunner.query(`DROP TABLE "refresh_tokens"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TABLE "tenants"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
  }
}
