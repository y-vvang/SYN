import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { COOKIE_NAME } from "@/lib/auth/jwt";
import { getCurrentAccount } from "@/lib/auth";
import type { SelectDiscuss } from "@/lib/db/schema";
import { getAccountById, getDiscussById, createDiscuss, modifyDiscuss, deleteDiscuss, getDiscussLaterThanId } from "@/lib/db";
import { constants } from "@/lib/constants";

export async function POST(request: NextRequest) {
    try {
        const { id, mode, title, content, markdown, pin, lock } = await request.json();

        let valid = true;
        {
            const contentBytes = new TextEncoder().encode(JSON.stringify(content)).byteLength;
            if (mode === "insert") {
                if (id !== undefined || typeof title != "string" || typeof content != "string" || typeof markdown != "boolean" || pin !== undefined || lock !== undefined) {
                    valid = false;
                }
                else if (!(title.length >= constants.limits.discuss.title.min && title.length <= constants.limits.discuss.title.max)) {
                    valid = false;
                }
                else if (!(contentBytes >= constants.limits.discuss.content.bytesmin && contentBytes <= constants.limits.discuss.content.bytesmax)) {
                    valid = false;
                }
            }
            else if (mode === "update") {
                if (typeof id != "number" || (typeof title != "string" && typeof content != "string" && typeof markdown != "boolean" && typeof pin != "boolean" && typeof lock != "boolean")) {
                    valid = false;
                }
                else if (title && !(title.length >= constants.limits.discuss.title.min && title.length <= constants.limits.discuss.title.max)) {
                    valid = false;
                }
                else if (content && !(contentBytes >= constants.limits.discuss.content.bytesmin && contentBytes <= constants.limits.discuss.content.bytesmax)) {
                    valid = false;
                }
            }
            else if (mode === "delete") {
                if (typeof id != "number") {
                    valid = false;
                }
                else if (title !== undefined || content !== undefined || markdown !== undefined || pin !== undefined || lock !== undefined) {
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

        let discuss: SelectDiscuss | undefined | null = null;

        if (mode === "insert") {
            const discussData = await createDiscuss({ title, content, markdown, owner: currentAccount.id });
            discuss = discussData;
        }
        else if (mode === "update") {
            const requestDiscuss = await getDiscussById(id);
            if (!currentAccount.admin && !(pin === undefined && (requestDiscuss?.owner === currentAccount.id))) {
                return NextResponse.json(
                    { error: "权限不足" },
                    { status: 401 }
                );
            }
            const updateDiscuss: Partial<Omit<SelectDiscuss, "id" | "timestamp">> = {};
            if (title !== undefined) updateDiscuss.title = title;
            if (content !== undefined) updateDiscuss.content = content;
            if (markdown !== undefined) updateDiscuss.markdown = markdown;
            if (pin !== undefined) updateDiscuss.pin = pin;
            if (lock !== undefined) updateDiscuss.lock = lock;
            const discussData = await modifyDiscuss(id, updateDiscuss);
            discuss = discussData && discussData.at(0);
        }
        else if (mode === "delete") {
            const requestDiscuss = await getDiscussById(id);
            if (!currentAccount.admin && (requestDiscuss?.owner !== currentAccount.id)) {
                return NextResponse.json(
                    { error: "权限不足" },
                    { status: 401 }
                );
            }
            const discussData = await deleteDiscuss(id);
            discuss = discussData && discussData.at(0);
        }

        if (discuss === null) {
            return NextResponse.json(
                { error: "Database Error" },
                { status: 500 }
            );
        }
        if (discuss === undefined) {
            return NextResponse.json(
                { error: "讨论不存在" },
                { status: 404 }
            );
        }

        revalidatePath(`/`);
        revalidatePath(`/discuss/${discuss.id}`);
        {
            const laterDiscuss = await getDiscussLaterThanId(discuss.id);
            if (laterDiscuss?.length) {
                for (let id = laterDiscuss.at(0)!.id; id > discuss.id; id--) {
                    revalidatePath(`/api/data/discuss/${id}`);
                }
            }
            revalidatePath(`/api/data/discuss/null`);
            if (pin !== undefined) {
                revalidatePath(`/api/data/discuss/pin`);
            }
        }

        return NextResponse.json(
            { id: discuss.id },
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