import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { COOKIE_NAME } from "@/lib/auth/jwt";
import { getCurrentAccount } from "@/lib/auth";
import type { SelectResource } from "@/lib/db/schema";
import { getAccountById, getResourceById, createResource, modifyResource, deleteResource } from "@/lib/db";
import { constants } from "@/lib/constants";

export async function POST(request: NextRequest) {
    try {
        const { id, mode, title, tag, score, content, markdown, pin, global } = await request.json();

        let valid = true;
        {
            const contentBytes = new TextEncoder().encode(JSON.stringify(content)).byteLength;
            if (mode === "insert") {
                if (id !== undefined || typeof title != "string" || typeof content != "string" || typeof markdown != "boolean" || score !== undefined || pin !== undefined || global !== undefined) {
                    valid = false;
                }
                else if (!(title.length >= constants.limits.resource.title.min && title.length <= constants.limits.resource.title.max)) {
                    valid = false;
                }
                else if (tag && !(tag.length >= constants.limits.resource.tag.min && tag.length <= constants.limits.resource.tag.max)) {
                    valid = false;
                }
                else if (!(contentBytes >= constants.limits.resource.content.bytesmin && contentBytes <= constants.limits.resource.content.bytesmax)) {
                    valid = false;
                }
            }
            else if (mode === "update") {
                if (typeof id != "number" || (typeof title != "string" && typeof content != "string" && typeof markdown != "boolean" && typeof pin != "boolean" && typeof global != "boolean" && typeof score != "number")) {
                    valid = false;
                }
                else if (title && !(title.length >= constants.limits.resource.title.min && title.length <= constants.limits.resource.title.max)) {
                    valid = false;
                }
                else if (tag && !(tag.length >= constants.limits.resource.tag.min && tag.length <= constants.limits.resource.tag.max)) {
                    valid = false;
                }
                else if (content && !(contentBytes >= constants.limits.resource.content.bytesmin && contentBytes <= constants.limits.resource.content.bytesmax)) {
                    valid = false;
                }
                else if (score && !(score >= constants.limits.resource.score.min && score <= constants.limits.resource.score.max)) {
                    valid = false;
                }
            }
            else if (mode === "delete") {
                if (typeof id != "number") {
                    valid = false;
                }
                else if (title !== undefined || tag !== undefined || score !== undefined || content !== undefined || markdown !== undefined || pin !== undefined || global !== undefined) {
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

        let resource: SelectResource | undefined | null = null;

        if (mode === "insert") {
            const resourceData = await createResource({ title, tag, content, markdown, author: currentAccount.id });
            resource = resourceData;
        }
        else if (mode === "update") {
            const requestResource = await getResourceById(id);
            if (!currentAccount.admin && !(pin === undefined && score === undefined && (requestResource?.author === currentAccount.id))) {
                return NextResponse.json(
                    { error: "权限不足" },
                    { status: 401 }
                );
            }
            const updateResource: Partial<Omit<SelectResource, "id" | "timestamp">> = {};
            if (title !== undefined) updateResource.title = title;
            if (tag !== undefined) updateResource.tag = tag;
            if (score !== undefined) updateResource.score = score;
            if (content !== undefined) updateResource.content = content;
            if (markdown !== undefined) updateResource.markdown = markdown;
            if (pin !== undefined) updateResource.pin = pin;
            if (global !== undefined) updateResource.global = global;
            const resourceData = await modifyResource(id, updateResource);
            resource = resourceData && resourceData.at(0);
        }
        else if (mode === "delete") {
            const requestResource = await getResourceById(id);
            if (!currentAccount.admin && (requestResource?.author !== currentAccount.id)) {
                return NextResponse.json(
                    { error: "权限不足" },
                    { status: 401 }
                );
            }
            const resourceData = await deleteResource(id);
            resource = resourceData && resourceData.at(0);
        }

        if (resource === null) {
            return NextResponse.json(
                { error: "Database Error" },
                { status: 500 }
            );
        }
        if (resource === undefined) {
            return NextResponse.json(
                { error: "讨论不存在" },
                { status: 404 }
            );
        }

        //WIP: revalidatePath

        return NextResponse.json(
            { id: resource.id },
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