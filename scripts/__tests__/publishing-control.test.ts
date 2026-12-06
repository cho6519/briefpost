import assert from "node:assert/strict";
import { isPublishingEnabled } from "../../src/lib/publishingControl";
import { isNeonConfigured } from "../../src/lib/neonDb";

const previousPublishing = process.env.PUBLISHING_ENABLED;
const previousDatabaseUrl = process.env.DATABASE_URL;

try {
  process.env.PUBLISHING_ENABLED = "false";
  process.env.DATABASE_URL = "postgresql://test_user:test_password@ep-test.us-east-1.aws.neon.tech/testdb?sslmode=require";
  assert.equal(isPublishingEnabled(), false, "false must keep writes disabled");

  process.env.PUBLISHING_ENABLED = "true";
  delete process.env.DATABASE_URL;
  assert.equal(isPublishingEnabled(), false, "missing persistent DB must keep publishing disabled");

  process.env.DATABASE_URL = "postgresql://test_user:test_password@ep-test.us-east-1.aws.neon.tech/testdb?sslmode=require";
  assert.equal(isNeonConfigured(), true, "complete Neon URL format is accepted");
  assert.equal(isPublishingEnabled(), true, "publishing may be opted in only when PostgreSQL is configured");

  process.env.DATABASE_URL = "postgresql://test_user:test_password@aws-0-ap-northeast-2.pooler.supabase.com:6543/postgres";
  assert.equal(isNeonConfigured(), true, "non-Neon PostgreSQL provider host (Supabase) is accepted");
  process.env.DATABASE_URL = "postgres://test_user:test_password@db.prisma.io:5432/postgres?sslmode=require";
  assert.equal(isNeonConfigured(), true, "non-Neon PostgreSQL provider host (Prisma Postgres) is accepted");

  process.env.DATABASE_URL = 'export DATABASE_URL="postgresql://test_user:p@ss#1[2]@db.supabase.co:5432/postgres?sslmode=require"';
  assert.equal(isNeonConfigured(), true, "export KEY= prefix and unencoded password chars must be normalized");

  process.env.DATABASE_URL = "host=aws-0.pooler.supabase.com port=6543 dbname=postgres user=postgres password=secret sslmode=require";
  assert.equal(isNeonConfigured(), true, "libpq key-value DSN format must be accepted");

  process.env.DATABASE_URL = "./data/news-p0.db";
  assert.equal(isNeonConfigured(), false, "local file path must be rejected");

  process.env.DATABASE_URL = "postgresql://ep-test.us-east-1.aws.neon.tech/testdb?sslmode=require";
  assert.equal(isNeonConfigured(), false, "missing database credentials must be rejected");
  process.env.DATABASE_URL = "postgresql://test_user:test_password@db.example.com/testdb?sslmode=require";
  assert.equal(isNeonConfigured(), false, "placeholder example.com host must be rejected");

  delete process.env.PUBLISHING_ENABLED;
  assert.equal(isPublishingEnabled(), false, "an unset flag must keep writes disabled");
  console.log("Publishing control: 12 assertions passed.");
} finally {
  if (previousPublishing === undefined) delete process.env.PUBLISHING_ENABLED;
  else process.env.PUBLISHING_ENABLED = previousPublishing;
  if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousDatabaseUrl;
}
