import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

await db.run(sql`DROP TRIGGER IF EXISTS trg_account_update;`);
await db.run(sql`DROP TRIGGER IF EXISTS trg_contribution_update;`);
await db.run(sql`DROP TRIGGER IF EXISTS trg_contribution_delete;`);
await db.run(sql`DROP TRIGGER IF EXISTS trg_contribution_account_insert;`);
await db.run(sql`DROP TRIGGER IF EXISTS trg_contribution_account_delete;`);
await db.run(sql`DROP TRIGGER IF EXISTS trg_resource_update;`);
await db.run(sql`DROP TRIGGER IF EXISTS trg_resource_delete;`);
