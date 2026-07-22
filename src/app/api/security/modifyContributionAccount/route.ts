import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { COOKIE_NAME } from "@/lib/auth/jwt";
import { getCurrentAccount } from "@/lib/auth";
import { getAccountById, createContributionRecord, deleteContributionRecord } from "@/lib/db";

export async function POST(request: NextRequest) {
    try {
        const { id, mode, account, contribution } = await request.json();

        let valid: boolean = true;
        {
            if (mode === "insert") {
                if (id !== undefined || typeof account != "string" || typeof contribution != "number") {
                    valid = false;
                }
            }
            else if (mode === "delete") {
                if (typeof id != "number" || account !== undefined || contribution !== undefined) {
                    valid = false;
                }
            }
            else {
                valid = false;
            }
        }
        if (!valid) {
            return NextResponse.json(
                { error: "数据格式有误" },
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
            const contributionRecordAccount = await getAccountById(account);
            if (!contributionRecordAccount) {
                return NextResponse.json(
                    { error: "用户不存在" },
                    { status: 404 }
                );
            }

            const contributionRecord = await createContributionRecord({ account, contribution });
            if (!contributionRecord) {
                return NextResponse.json(
                    { error: "Database Error" },
                    { status: 500 }
                );
            }

            revalidatePath(`/account/${contributionRecord.account}`);
            revalidatePath("/api/data/accountAll");
            revalidatePath("/contribution");
            return NextResponse.json(
                { id: contributionRecord.id },
                { status: 200 }
            );
        }
        else if (mode === "delete") {
            const contributionRecordData = await deleteContributionRecord(id);
            if (!contributionRecordData) {
                return NextResponse.json(
                    { error: "Database Error" },
                    { status: 500 }
                );
            }
            if (!contributionRecordData.length) {
                return NextResponse.json(
                    { error: "贡献记录不存在" },
                    { status: 404 }
                );
            }

            const contributionRecord = contributionRecordData.at(0)!;

            revalidatePath(`/account/${contributionRecord.account}`);
            revalidatePath("/api/data/accountAll");
            revalidatePath("/contribution");
            return NextResponse.json(
                { id: contributionRecord.id },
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