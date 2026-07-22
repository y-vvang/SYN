import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { COOKIE_NAME } from "@/lib/auth/jwt";
import { getCurrentAccount } from "@/lib/auth";
import { getAccountById, createLink, deleteLink } from "@/lib/db";
import { constants } from "@/lib/constants";

export async function POST(request: NextRequest) {
    try {
        const { id, mode, tag, label, href } = await request.json();

        let valid: boolean = true;
        {
            if (mode === "insert") {
                if (id !== undefined || tag && typeof tag != "string" || typeof label != "string" || typeof href != "string") {
                    valid = false;
                }
                else if (tag && !(tag.length >= constants.limits.link.tag.min && tag.length <= constants.limits.link.tag.max)) {
                    valid = false;
                }
                else if (!(label.length >= constants.limits.link.label.min && label.length <= constants.limits.link.label.max)) {
                    valid = false;
                }
                else if (!(href.length >= constants.limits.link.href.min && href.length <= constants.limits.link.href.max)) {
                    valid = false;
                }
            }
            else if (mode === "delete") {
                if (typeof id != "number") {
                    valid = false;
                }
                else if (tag !== undefined || label !== undefined || href !== undefined) {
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

        if (mode === "insert") {
            const link = await createLink({ label, href, tag: tag ?? "" });
            if (!link) {
                return NextResponse.json(
                    { error: "Database Error" },
                    { status: 500 }
                );
            }
            revalidatePath("/");
            return NextResponse.json(
                { id: link.id },
                { status: 200 }
            );
        }
        else if (mode === "delete") {
            const link = await deleteLink(id);
            if (!link) {
                return NextResponse.json(
                    { error: "Database Error" },
                    { status: 500 }
                );
            }
            if (!link.length) {
                return NextResponse.json(
                    { error: "链接不存在" },
                    { status: 404 }
                );
            }
            revalidatePath("/");
            return NextResponse.json(
                { id: link.at(0)!.id },
                { status: 200 }
            );
        }
    } catch (e) {
        console.error({ request, error: e });
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}