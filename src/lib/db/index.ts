import { drizzle } from "drizzle-orm/libsql";
import { sql, SQL, and, isNull, eq, lt, gt, asc, desc } from "drizzle-orm";
import { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { accountTable, contributionTable, contributionAccountTable, newsTable, linkTable, chatTable, discussTable, resourceTable } from "@/lib/db/schema";
import type { InsertAccount, SelectAccount, InsertContribution, SelectContribution, InsertContributionRecord, SelectContributionRecord, InsertNews, SelectNews, InsertLink, SelectLink, InsertChat, SelectChat, InsertDiscuss, SelectDiscuss, InsertResource, SelectResource } from "@/lib/db/schema";
import { constants } from "@/lib/constants";

export const db = drizzle({
    connection: {
        url: constants.config.database.url,
        authToken: constants.config.database.token,
    }
});

export const c = (column: SQLiteColumn) => sql`"${sql.raw(column.name)}"`;

//======= Account =======

export async function getAccountById(id: string): Promise<SelectAccount | null> {
    try {
        return await db.select().from(accountTable).where(eq(accountTable.id, id)).get() ?? null;
    } catch {
        return null;
    }
}

export async function getAccountAll(): Promise<SelectAccount[] | null> {
    try {
        return await db.select().from(accountTable).orderBy(asc(accountTable.id));
    } catch {
        return null;
    }
}

export async function createAccount(account: Omit<InsertAccount, "score">): Promise<SelectAccount | null> {
    try {
        return await db.insert(accountTable).values(account).returning().get();
    } catch {
        return null;
    }
}

export async function modifyAccount(id: string, account: Omit<Partial<SelectAccount>, "id" | "score">): Promise<SelectAccount | null> {
    try {
        return await db.update(accountTable).set(account).where(eq(accountTable.id, id)).returning().get();
    } catch {
        return null;
    }
}

//======= Contribution =======

export async function getContributionAll(): Promise<SelectContribution[] | null> {
    try {
        return await db.select().from(contributionTable).orderBy(asc(contributionTable.id));
    } catch {
        return null;
    }
}

export async function createContribution(contribution: Omit<InsertContribution, "id">): Promise<SelectContribution | null> {
    try {
        return await db.insert(contributionTable).values(contribution).returning().get();
    } catch {
        return null;
    }
}

export async function modifyContribution(id: number, contribution: Partial<Omit<SelectContribution, "id">>): Promise<SelectContribution[] | null> {
    try {
        return await db.update(contributionTable).set(contribution).where(eq(contributionTable.id, id)).returning();
    } catch {
        return null;
    }
}

export async function deleteContribution(id: number): Promise<SelectContribution[] | null> {
    try {
        return await db.delete(contributionTable).where(eq(contributionTable.id, id)).returning();
    } catch {
        return null;
    }
}

export async function getContributionRecordAll(): Promise<SelectContributionRecord[] | null> {
    try {
        return await db.select().from(contributionAccountTable).orderBy(asc(contributionAccountTable.id));
    } catch {
        return null;
    }
}

export async function getContributionRecordByAccount(account: string): Promise<SelectContributionRecord[] | null> {
    try {
        return await db.select().from(contributionAccountTable).where(eq(contributionAccountTable.account, account)).orderBy(asc(contributionAccountTable.id));
    } catch {
        return null;
    }
}

export async function getContributionRecordByContribution(contribution: number): Promise<SelectContributionRecord[] | null> {
    try {
        return await db.select().from(contributionAccountTable).where(eq(contributionAccountTable.contribution, contribution)).orderBy(asc(contributionAccountTable.id));
    } catch {
        return null;
    }
}

export async function createContributionRecord(record: Omit<InsertContributionRecord, "id">): Promise<SelectContributionRecord | null> {
    try {
        return await db.insert(contributionAccountTable).values(record).returning().get();
    } catch {
        return null;
    }
}

export async function deleteContributionRecord(id: number): Promise<SelectContributionRecord[] | null> {
    try {
        return await db.delete(contributionAccountTable).where(eq(contributionAccountTable.id, id)).returning();
    } catch {
        return null;
    }
}

//======= News =======

export async function createNews(news: Omit<InsertNews, "id" | "timestamp">): Promise<SelectNews | null> {
    try {
        return await db.insert(newsTable).values(news).returning().get();
    } catch {
        return null;
    }
}

export async function modifyNews(id: number, news: Omit<Partial<SelectNews>, "id" | "timestamp">): Promise<SelectNews[] | null> {
    try {
        return await db.update(newsTable).set(news).where(eq(newsTable.id, id)).returning();
    } catch {
        return null;
    }
}

export async function deleteNews(id: number): Promise<SelectNews[] | null> {
    try {
        return await db.delete(newsTable).where(eq(newsTable.id, id)).returning();
    } catch {
        return null;
    }
}

export async function getLatestNews(): Promise<SelectNews[] | null> {
    try {
        return await db.select().from(newsTable).orderBy(desc(newsTable.id)).limit(constants.pageSize.news);
    } catch {
        return null;
    }

}

export async function getNewsEarlierThanId(id: number): Promise<SelectNews[] | null> {
    try {
        return await db.select().from(newsTable).where(lt(newsTable.id, id)).orderBy(desc(newsTable.id)).limit(constants.pageSize.news);
    } catch {
        return null;
    }
}

export async function getNewsLaterThanId(id: number): Promise<SelectNews[] | null> {
    try {
        return (await db.select().from(newsTable).where(gt(newsTable.id, id)).orderBy(asc(newsTable.id)).limit(constants.pageSize.news)).toReversed();
    } catch {
        return null;
    }
}

//======= Link =======

export async function getLinkAll(): Promise<SelectLink[] | null> {
    try {
        return await db.select().from(linkTable).orderBy(asc(linkTable.id));
    } catch {
        return null;
    }
}

export async function createLink(link: Omit<InsertLink, "id">): Promise<SelectLink | null> {
    try {
        return await db.insert(linkTable).values(link).returning().get();
    } catch {
        return null;
    }
}

export async function deleteLink(id: number): Promise<SelectLink[] | null> {
    try {
        return await db.delete(linkTable).where(eq(linkTable.id, id)).returning();
    } catch {
        return null;
    }
}

//======= Chat =======

export async function getChatById(id: number): Promise<SelectChat | null> {
    try {
        return await db.select().from(chatTable).where(eq(chatTable.id, id)).get() ?? null;
    } catch {
        return null;
    }
}

export async function createChat(chat: Omit<InsertChat, "id" | "timestamp">): Promise<SelectChat | null> {
    try {
        return await db.insert(chatTable).values(chat).returning().get();
    } catch {
        return null;
    }
}

export async function modifyChat(id: number, chat: Omit<Partial<SelectChat>, "id" | "timestamp" | "messageThread">): Promise<SelectChat[] | null> {
    try {
        return await db.update(chatTable).set(chat).where(eq(chatTable.id, id)).returning();
    } catch {
        return null;
    }
}


export async function deleteChat(id: number): Promise<SelectChat[] | null> {
    try {
        return await db.delete(chatTable).where(eq(chatTable.id, id)).returning();
    } catch {
        return null;
    }
}

export type ChatQuery = {
    thread?: string;
    receiver?: string;
};

function parseChatQuery({ thread, receiver }: ChatQuery): SQL {
    if (thread !== undefined) return eq(chatTable.messageThread, thread);
    if (receiver !== undefined) return eq(chatTable.receiver, receiver);
    return isNull(chatTable.messageThread);
}

export async function getLatestChat(query: ChatQuery): Promise<SelectChat[] | null> {
    try {
        return await db.select().from(chatTable).where(parseChatQuery(query)).orderBy(desc(chatTable.id)).limit(constants.pageSize.chat);
    } catch {
        return null;
    }
}

export async function getChatEarlierThanId({ id, ...query }: Pick<SelectChat, "id"> & ChatQuery): Promise<SelectChat[] | null> {
    try {
        return await db.select().from(chatTable).where(and(parseChatQuery(query), lt(chatTable.id, id))).orderBy(desc(chatTable.id)).limit(constants.pageSize.chat);
    } catch {
        return null;
    }
}

export async function getChatLaterThanId({ id, ...query }: Pick<SelectChat, "id"> & ChatQuery): Promise<SelectChat[] | null> {
    try {
        return (await db.select().from(chatTable).where(and(parseChatQuery(query), gt(chatTable.id, id))).orderBy(asc(chatTable.id)).limit(constants.pageSize.chat)).toReversed();
    } catch {
        return null;
    }
}

export async function getPinChat(query: Omit<ChatQuery, "receiver">): Promise<SelectChat[] | null> {
    try {
        return await db.select().from(chatTable).where(and(parseChatQuery(query), eq(chatTable.pin, true)));
    } catch {
        return null;
    }
}

//======= Discuss =======

export async function getDiscussById(id: number): Promise<SelectDiscuss | null> {
    try {
        return await db.select().from(discussTable).where(eq(discussTable.id, id)).get() ?? null;
    } catch {
        return null;
    }
}

export async function createDiscuss(discuss: Omit<InsertDiscuss, "id" | "timestamp">): Promise<SelectDiscuss | null> {
    try {
        return await db.insert(discussTable).values(discuss).returning().get();
    } catch {
        return null;
    }
}

export async function modifyDiscuss(id: number, discuss: Omit<Partial<SelectDiscuss>, "id" | "timestamp">): Promise<SelectDiscuss[] | null> {
    try {
        return await db.update(discussTable).set(discuss).where(eq(discussTable.id, id)).returning();
    } catch {
        return null;
    }
}


export async function deleteDiscuss(id: number): Promise<SelectDiscuss[] | null> {
    try {
        return await db.delete(discussTable).where(eq(discussTable.id, id)).returning();
    } catch {
        return null;
    }
}

export async function getLatestDiscuss(): Promise<SelectDiscuss[] | null> {
    try {
        return await db.select().from(discussTable).orderBy(desc(discussTable.id)).limit(constants.pageSize.discuss);
    } catch {
        return null;
    }
}

export async function getDiscussEarlierThanId(id: number): Promise<SelectDiscuss[] | null> {
    try {
        return await db.select().from(discussTable).where(lt(discussTable.id, id)).orderBy(desc(discussTable.id)).limit(constants.pageSize.discuss);
    } catch {
        return null;
    }
}

export async function getDiscussLaterThanId(id: number): Promise<SelectDiscuss[] | null> {
    try {
        return (await db.select().from(discussTable).where(gt(discussTable.id, id)).orderBy(asc(discussTable.id)).limit(constants.pageSize.discuss)).toReversed();
    } catch {
        return null;
    }
}

export async function getPinDiscuss(): Promise<SelectDiscuss[] | null> {
    try {
        return await db.select().from(discussTable).where(eq(discussTable.pin, true));
    } catch {
        return null;
    }
}

//======= Resource =======

export async function getResourceById(id: number): Promise<SelectResource | null> {
    try {
        return await db.select().from(resourceTable).where(eq(resourceTable.id, id)).get() ?? null;
    } catch {
        return null;
    }
}

export async function createResource(resource: Omit<InsertResource, "id" | "timestamp">): Promise<SelectResource | null> {
    try {
        return await db.insert(resourceTable).values(resource).returning().get();
    } catch {
        return null;
    }
}

export async function modifyResource(id: number, resource: Omit<Partial<SelectResource>, "id" | "timestamp">): Promise<SelectResource[] | null> {
    try {
        return await db.update(resourceTable).set(resource).where(eq(resourceTable.id, id)).returning();
    } catch {
        return null;
    }
}

export async function deleteResource(id: number): Promise<SelectResource[] | null> {
    try {
        return await db.delete(resourceTable).where(eq(resourceTable.id, id)).returning();
    } catch {
        return null;
    }
}
