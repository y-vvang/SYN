import { NextRequest, NextResponse } from "next/server";
import { getChatById, getLatestChat, getChatEarlierThanId, getChatLaterThanId, getPinChat, type ChatQuery } from "@/lib/db";
import type { SelectChat } from "@/lib/db/schema";
import { constants } from "@/lib/constants";

export const dynamic = "force-static";

export function generateStaticParams() {
    return [];
}

export const dynamicParams = true;

export async function GET(request: NextRequest, props: RouteContext<"/api/data/chat/[thread]/[reverse]/[id]">) {
    try {
        const params = await props.params;

        const chatQuery: ChatQuery = {};
        let id: number | undefined = undefined, reverse: boolean = false, pin: boolean = false;

        let valid = true;
        if (constants.format.N.test(params.id)) {
            id = Number(params.id);
        }
        else if (params.id === "pin") {
            pin = true;
        }
        else if (params.id !== "null") {
            valid = false;
        }
        if (params.reverse === "true") {
            reverse = true;
        }
        else if (params.reverse === "false") {
            reverse = false;
        }
        else {
            valid = false;
        }
        if (constants.format.N.test(params.thread)) {
            chatQuery.thread = params.thread;
        }
        else if (params.thread.startsWith("~")) {
            if (constants.format.account.id.test(params.thread.slice(1))) {
                chatQuery.thread = params.thread;
            }
            else {
                valid = false;
            }
        }
        else if (params.thread.split(",").length === 2) {
            if (params.thread.split(",").every((account) => constants.format.account.id.test(account))) {
                chatQuery.thread = params.thread;
            }
            else {
                valid = false;
            }
        }
        else if (params.thread.startsWith(".")) {
            if (params.id === "pin") valid = false;
            if (constants.format.account.id.test(params.thread.slice(1))) {
                chatQuery.receiver = params.thread.slice(1);
            }
            else {
                valid = false;
            }
        }
        else if (params.thread !== "null") {
            valid = false;
        }

        if (!valid) {
            return NextResponse.json(
                { error: "数据格式有误" },
                { status: 400 }
            );
        }

        let chatData = null;
        if (pin) {
            chatData = await getPinChat(chatQuery);
        }
        else if (id === undefined) {
            chatData = await getLatestChat(chatQuery);
        }
        else {
            if (reverse) {
                chatData = await getChatLaterThanId({ id, ...chatQuery });
            }
            else {
                chatData = await getChatEarlierThanId({ id, ...chatQuery });
            }
        }

        if (chatData === null) {
            return NextResponse.json(
                { error: "Database Error" },
                { status: 500 }
            );
        }

        const chatList = await Promise.all(chatData.map(async (chat: SelectChat & { refer?: SelectChat | null }) => {
            if (chat.reply !== null) {
                chat.refer = await getChatById(chat.reply);
            }
            return chat;
        }));

        return NextResponse.json(
            chatList,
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