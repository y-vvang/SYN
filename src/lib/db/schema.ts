import { sql, SQL } from "drizzle-orm";
import { sqliteTable, integer, text, index } from "drizzle-orm/sqlite-core";

export const linkTable = sqliteTable("link",
    {
        id: integer().primaryKey({ autoIncrement: true }),
        tag: text().notNull().default(""),
        label: text().notNull(),
        href: text().notNull()
    }
);

export const newsTable = sqliteTable("news",
    {
        id: integer().primaryKey({ autoIncrement: true }),
        timestamp: text().notNull().default(sql`(CURRENT_TIMESTAMP)`),
        title: text().notNull(),
        content: text().notNull().default("")
    }
);

export const accountTable = sqliteTable("account",
    {
        id: text().primaryKey(),
        name: text().notNull(),
        passwordHashed: text().notNull(),
        tag: text().notNull().default(""),
        slogan: text().notNull().default(""),
        score: integer().notNull().default(0),
        admin: integer({ mode: "boolean" }).notNull().default(false),
        banned: integer({ mode: "boolean" }).notNull().default(false),
        system: integer({ mode: "boolean" }).notNull().default(false)
    }
);

export const contributionTable = sqliteTable("contribution",
    {
        id: integer().primaryKey({ autoIncrement: true }),
        label: text().notNull(),
        score: integer().notNull().default(0)
    }
);

export const contributionAccountTable = sqliteTable("contribution_account",
    {
        id: integer().primaryKey({ autoIncrement: true }),
        contribution: integer().notNull(),
        account: text().notNull()
    },
    (table) => [
        index("contributionAccount_contribution_idx").on(table.contribution),
        index("contributionAccount_account_idx").on(table.account),
    ]
);

export const chatTable = sqliteTable("chat",
    {
        id: integer().primaryKey({ autoIncrement: true }),
        discuss: integer(),
        resource: integer(),
        sender: text().notNull(),
        receiver: text(),
        messageThread: text().generatedAlwaysAs(
            (): SQL => sql`
            CASE
                WHEN ${chatTable.receiver} IS NOT NULL THEN MIN(${chatTable.sender}, ${chatTable.receiver}) || ',' || MAX(${chatTable.sender}, ${chatTable.receiver})
                WHEN ${chatTable.discuss} IS NOT NULL THEN ${chatTable.discuss}
                WHEN ${chatTable.resource} IS NOT NULL THEN '~' || ${chatTable.resource}
                ELSE NULL
            END
            `,
            { mode: "stored" }
        ),
        pin: integer({ mode: "boolean" }).notNull().default(false),
        reply: integer(),
        timestamp: text().notNull().default(sql`(CURRENT_TIMESTAMP)`),
        markdown: integer({ mode: "boolean" }).notNull().default(false),
        content: text().notNull()
    },
    (table) => [
        index("chat_receiver_idx").on(table.receiver),
        index("chat_thread_idx").on(table.messageThread, table.pin),
    ]
);

export const discussTable = sqliteTable("discuss",
    {
        id: integer().primaryKey({ autoIncrement: true }),
        timestamp: text().notNull().default(sql`(CURRENT_TIMESTAMP)`),
        pin: integer({ mode: "boolean" }).notNull().default(false),
        lock: integer({ mode: "boolean" }).notNull().default(false),
        owner: text().notNull(),
        title: text().notNull(),
        markdown: integer({ mode: "boolean" }).notNull().default(false),
        content: text().notNull()
    },
    (table) => [
        index("discuss_pin_idx").on(table.pin),
    ]
);

export const resourceTable = sqliteTable("resource",
    {
        id: integer().primaryKey({ autoIncrement: true }),
        timestamp: text().notNull().default(sql`(CURRENT_TIMESTAMP)`),
        global: integer({ mode: "boolean" }).notNull().default(false),
        pin: integer({ mode: "boolean" }).notNull().default(false),
        title: text().notNull(),
        author: text().notNull(),
        tag: text().notNull(),
        score: integer().notNull().default(0),
        markdown: integer({ mode: "boolean" }).notNull().default(false),
        content: text().notNull()
    },
    (table) => [
        index("resource_tag_idx").on(table.tag),
        index("resource_author_idx").on(table.author),
        index("resource_score_idx").on(table.score),
    ]
);

/*
export const partyTable = sqliteTable("party",
    {
        id: integer().primaryKey({ autoIncrement: true }),
        name: text().notNull(),
        responsible: text().notNull(),
        open: integer({ mode: "boolean" }).notNull().default(false),
        content: text().notNull(),
        href: text().notNull(),
        reward: text({ mode: "json" }).notNull().$type<{ [id: number]: { name: string, score: number, extra?: string[] } }>(),
        summary: integer()
    },
    (table) => [
        index("party_name_idx").on(table.name),
        index("party_responsible_idx").on(table.responsible),
    ]
);

export const partyResultTable = sqliteTable("party_result",
    {
        id: integer().primaryKey({ autoIncrement: true }),
        timestamp: text().notNull().default(sql`(CURRENT_TIMESTAMP)`),
        party: integer().notNull(),
        account: text().notNull(),
        reward: integer()
    },
    (table) => [
        index("party_result_party_idx").on(table.party),
        index("party_result_account_idx").on(table.account)
    ]
);
*/

export type InsertContribution = typeof contributionTable.$inferInsert;
export type SelectContribution = typeof contributionTable.$inferSelect;

export type InsertContributionRecord = typeof contributionAccountTable.$inferInsert;
export type SelectContributionRecord = typeof contributionAccountTable.$inferSelect;

export type InsertLink = typeof linkTable.$inferInsert;
export type SelectLink = typeof linkTable.$inferSelect;

export type InsertNews = typeof newsTable.$inferInsert;
export type SelectNews = typeof newsTable.$inferSelect;

export type InsertAccount = typeof accountTable.$inferInsert;
export type SelectAccount = typeof accountTable.$inferSelect;

export type InsertChat = typeof chatTable.$inferInsert;
export type SelectChat = typeof chatTable.$inferSelect;

export type InsertDiscuss = typeof discussTable.$inferInsert;
export type SelectDiscuss = typeof discussTable.$inferSelect;

export type InsertResource = typeof resourceTable.$inferInsert;
export type SelectResource = typeof resourceTable.$inferSelect;

/*
export type InsertParty = typeof partyTable.$inferInsert;
export type SelectParty = typeof partyTable.$inferSelect;

export type InsertPartyResult = typeof partyResultTable.$inferInsert;
export type SelectPartyResult = typeof partyResultTable.$inferSelect;
*/
