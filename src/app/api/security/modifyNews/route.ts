import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { COOKIE_NAME } from "@/lib/auth/jwt";
import { getCurrentAccount } from "@/lib/auth";
import type { SelectNews } from "@/lib/db/schema";
import { getAccountById, createNews, modifyNews, deleteNews, getNewsEarlierThanId, getNewsLaterThanId } from "@/lib/db";
import { constants } from "@/lib/constants";

export async function POST(request: NextRequest) {
    try {
        const { id, mode, title, content } = await request.json();

        let valid: boolean = true;
        {
            const contentBytes = new TextEncoder().encode(JSON.stringify(content)).byteLength;
            if (mode === "insert") {
                if (id !== undefined || typeof title != "string" || typeof content != "string") {
                    valid = false;
                }
                else if (!(title.length >= constants.limits.news.title.min && title.length <= constants.limits.news.title.max)) {
                    valid = false;
                }
                else if (!(contentBytes >= constants.limits.news.content.bytesmin && contentBytes <= constants.limits.news.content.bytesmax)) {
                    valid = false;
                }
            }
            else if (mode === "update") {
                if (typeof id != "number" || (typeof title != "string" && typeof content != "string")) {
                    valid = false;
                }
                else if (title && !(title.length >= constants.limits.news.title.min && title.length <= constants.limits.news.title.max)) {
                    valid = false;
                }
                else if (content && !(contentBytes >= constants.limits.news.content.bytesmin && contentBytes <= constants.limits.news.content.bytesmax)) {
                    valid = false;
                }
            }
            else if (mode === "delete") {
                if (typeof id != "number") {
                    valid = false;
                }
                else if (title !== undefined || content !== undefined) {
                    valid = false;
                }
            }
            else {
                valid = false;
            }
        }
        if (!valid) {
            return NextResponse.json(
                { error: "数据格式有误或字段长度不符合要求" },
                { status: 400 }
            );
        }

        const payload = await getCurrentAccount();
        if (!payload) {
            request.cookies.delete(COOKIE_NAME);
            return NextResponse.json(
                { error: "未登录" },
                { status: 401 }
            );
        }
        const currentAccount = await getAccountById(payload.id);
        if (!currentAccount) {
            request.cookies.delete(COOKIE_NAME);
            return NextResponse.json(
                { error: "未登录" },
                { status: 401 }
            );
        }
        if (currentAccount.banned) {
            request.cookies.delete(COOKIE_NAME);
            return NextResponse.json(
                { error: "当前用户已被封禁" },
                { status: 401 }
            );
        }
        if (!currentAccount.admin) {
            return NextResponse.json(
                { error: "权限不足" },
                { status: 401 }
            );
        }

        let news: SelectNews = null!;

        if (mode === "insert") {
            const newsData = await createNews({ title, content });
            if (!newsData) {
                return NextResponse.json(
                    { error: "Database Error" },
                    { status: 500 }
                );
            }
            news = newsData;
        }
        else if (mode === "update") {
            const updateNews: Partial<Omit<SelectNews, "id" | "timestamp">> = {};
            if (title !== undefined) updateNews.title = title;
            if (content !== undefined) updateNews.content = content;
            const newsData = await modifyNews(id, updateNews);
            if (!newsData) {
                return NextResponse.json(
                    { error: "Database Error" },
                    { status: 500 }
                );
            }
            if (!newsData.length) {
                return NextResponse.json(
                    { error: "公告不存在" },
                    { status: 404 }
                );
            }
            news = newsData.at(0)!;
        }
        else if (mode === "delete") {
            const newsData = await deleteNews(id);
            if (!newsData) {
                return NextResponse.json(
                    { error: "Database Error" },
                    { status: 500 }
                );
            }
            if (!newsData.length) {
                return NextResponse.json(
                    { error: "公告不存在" },
                    { status: 404 }
                );
            }
            news = newsData.at(0)!;
        }

        revalidatePath("/");
        {
            const earlierNews = await getNewsEarlierThanId(news.id);
            const laterNews = await getNewsLaterThanId(news.id);
            if (earlierNews?.length) {
                for (let id = earlierNews.at(-1)!.id; id < news.id; id++) {
                    revalidatePath(`/api/data/news/true/${news.id}`);
                }
            }
            if (laterNews?.length) {
                for (let id = laterNews.at(0)!.id; id > news.id; id--) {
                    revalidatePath(`/api/data/news/false/${news.id}`);
                }
            }
            revalidatePath(`/api/data/news/true/null`);
            revalidatePath(`/api/data/news/false/null`);
        }

        return NextResponse.json(
            { id: news.id },
            { status: 200 }
        );
    } catch (e) {
        console.error({ request, error: e });
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}