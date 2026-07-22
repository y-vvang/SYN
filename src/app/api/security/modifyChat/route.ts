import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { COOKIE_NAME } from "@/lib/auth/jwt";
import { getCurrentAccount } from "@/lib/auth";
import { getAccountById, getDiscussById, getChatById, createChat, modifyChat, deleteChat, getChatEarlierThanId, getChatLaterThanId } from "@/lib/db";
import type { InsertChat, SelectChat } from "@/lib/db/schema";
import { constants } from "@/lib/constants";

export async function POST(request: NextRequest) {
    try {
        const { id, mode, content, sender, receiver, discuss, resource, reply, pin, markdown } = await request.json();

        let valid = true;
        {
            if (mode === "insert") {
                if (id !== undefined || typeof content != "string" || typeof sender != "string" || (reply !== undefined && typeof reply != "number") || typeof markdown != "boolean" || pin !== undefined) {
                    valid = false;
                }
                else if (receiver !== undefined && (typeof receiver != "string" || resource !== undefined || discuss !== undefined)) {
                    valid = false;
                }
                else if (discuss !== undefined && typeof discuss != "number") {
                    valid = false;
                }
                else if (resource !== undefined && typeof resource != "number") {
                    valid = false;
                }
                else if (!(content.length >= constants.limits.chat.content.min && content.length <= constants.limits.chat.content.max)) {
                    valid = false;
                }
            }
            else if (mode === "update") {
                if (typeof id != "number" || typeof pin != "boolean") {
                    valid = false;
                }
                else if (content !== undefined || sender !== undefined || receiver !== undefined || discuss !== undefined || resource !== undefined || reply !== undefined || markdown !== undefined) {
                    valid = false;
                }
            }
            else if (mode === "delete") {
                if (typeof id != "number") {
                    valid = false;
                }
                else if (content !== undefined || sender !== undefined || receiver !== undefined || discuss !== undefined || resource !== undefined || reply !== undefined || markdown !== undefined) {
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

        let chat: SelectChat | null = null;

        if (mode === "insert") {
            if (currentAccount.id !== sender) {
                return NextResponse.json(
                    { error: "权限不足" },
                    { status: 401 }
                );
            }
            const insertChat: Omit<InsertChat, "id" | "timestamp"> = { sender, content, markdown };
            if (receiver !== undefined) insertChat.receiver = receiver;
            if (discuss !== undefined) insertChat.discuss = discuss;
            if (resource !== undefined) insertChat.resource = resource;
            if (reply !== undefined) insertChat.reply = reply;
            chat = await createChat(insertChat);
        }
        else if (mode === "update") {
            const requestChat = await getChatById(id);
            if (!requestChat) {
                return NextResponse.json(
                    { error: "消息不存在" },
                    { status: 404 }
                );
            }
            if (requestChat.discuss) {
                const requestDiscuss = await getDiscussById(requestChat.discuss);
                if ((requestDiscuss?.owner !== currentAccount.id) && !currentAccount.admin) {
                    return NextResponse.json(
                        { error: "权限不足" },
                        { status: 401 }
                    );
                }
            }
            else if (!currentAccount.admin) {
                return NextResponse.json(
                    { error: "权限不足" },
                    { status: 401 }
                );
            }
            const chatData = await modifyChat(id, { pin });
            chat = chatData?.at(0) ?? null;
        }
        else if (mode === "delete") {
            const requestChat = await getChatById(id);
            if (!requestChat) {
                return NextResponse.json(
                    { error: "消息不存在" },
                    { status: 404 }
                );
            }
            if (!(currentAccount.admin || requestChat.sender === currentAccount.id)) {
                return NextResponse.json(
                    { error: "权限不足" },
                    { status: 401 }
                );
            }
            const chatData = await deleteChat(id);
            chat = chatData?.at(0) ?? null;
        }

        if (!chat) {
            return NextResponse.json(
                { error: "Database Error" },
                { status: 500 }
            );
        }

        revalidatePath(`/api/data/chat/${chat.messageThread ?? "null"}/true/null`);
        revalidatePath(`/api/data/chat/${chat.messageThread ?? "null"}/false/null`);
        if (chat.receiver) {
            revalidatePath(`/api/data/chat/.${chat.receiver}/true/null`);
            revalidatePath(`/api/data/chat/.${chat.receiver}/false/null`);
        }
        if (pin !== undefined) {
            revalidatePath(`/api/data/chat/${chat.messageThread ?? "null"}/true/pin`);
            revalidatePath(`/api/data/chat/${chat.messageThread ?? "null"}/false/pin`);
            if (chat.receiver) {
                revalidatePath(`/api/data/chat/.${chat.receiver}/true/pin`);
                revalidatePath(`/api/data/chat/.${chat.receiver}/false/pin`);
            }
        }
        const earlierChat = await getChatEarlierThanId({ id: chat.id, thread: chat.messageThread ?? undefined });
        const laterChat = await getChatLaterThanId({ id: chat.id, thread: chat.messageThread ?? undefined });
        for (let id = earlierChat?.at(-1)?.id??chat.id; id <= chat.id; id++) {
            revalidatePath(`/api/data/chat/${chat.messageThread ?? "null"}/true/${chat.id}`);
            if (chat.receiver) revalidatePath(`/api/data/chat/.${chat.receiver}/true/${chat.id}`);
        }
        for (let id = laterChat?.at(0)?.id??chat.id; id >= chat.id; id--) {
            revalidatePath(`/api/data/chat/${chat.messageThread ?? "null"}/false/${chat.id}`);
            if (chat.receiver) revalidatePath(`/api/data/chat/.${chat.receiver}/false/${chat.id}`);
        }

        return NextResponse.json(
            { id: chat.id },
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