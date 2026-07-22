import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { COOKIE_NAME } from "@/lib/auth/jwt";
import { getCurrentAccount } from "@/lib/auth";
import type { SelectContribution } from "@/lib/db/schema";
import { getAccountById, createContribution, modifyContribution, deleteContribution, getContributionRecordByContribution } from "@/lib/db";
import { constants } from "@/lib/constants";

export async function POST(request: NextRequest) {
    try {
        const { id, mode, label, score } = await request.json();

        let valid: boolean = true;
        {
            if (mode === "insert") {
                if (id !== undefined || typeof label != "string" || typeof score != "number") {
                    valid = false;
                }
                else if (!(label.length >= constants.limits.contribution.label.min && label.length <= constants.limits.contribution.label.max)) {
                    valid = false;
                }
            }
            else if (mode === "update") {
                if (typeof id != "number" || label === undefined && score === undefined) {
                    valid = false;
                }
                else if (label !== undefined && typeof label != "string" || score !== undefined && typeof score != "number") {
                    valid = false;
                }
                else if (label !== undefined && !(label.length >= constants.limits.contribution.label.min && label.length <= constants.limits.contribution.label.max)) {
                    valid = false;
                }
            }
            else if (mode === "delete") {
                if (typeof id != "number" || label !== undefined || score !== undefined) {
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
            const contribution = await createContribution({ label, score });
            if (!contribution) {
                return NextResponse.json(
                    { error: "Database Error" },
                    { status: 500 }
                );
            }

            revalidatePath("/api/data/contributionAll");
            revalidatePath("/api/data/accountAll");
            return NextResponse.json(
                { id: contribution.id },
                { status: 200 }
            );
        }
        else if (mode === "update") {
            const updateContribution: Omit<Partial<SelectContribution>, "id"> = {};
            if (label !== undefined) updateContribution.label = label;
            if (score !== undefined) updateContribution.score = score;

            const contributionData = await modifyContribution(id, updateContribution);
            if (!contributionData) {
                return NextResponse.json(
                    { error: "Database Error" },
                    { status: 500 }
                );
            }
            if (!contributionData.length) {
                return NextResponse.json(
                    { error: "贡献不存在" },
                    { status: 404 }
                );
            }

            const contribution = contributionData.at(0)!;
            const contributionRecord = await getContributionRecordByContribution(contribution.id);
            revalidatePath("/api/data/contributionAll");
            revalidatePath("/api/data/accountAll");
            contributionRecord?.forEach(({ account }) => revalidatePath(`/account/${account}`));
            return NextResponse.json(
                { id: contribution.id },
                { status: 200 }
            );
        }
        else if (mode === "delete") {
            const contributionData = await deleteContribution(id);
            if (!contributionData) {
                return NextResponse.json(
                    { error: "Database Error" },
                    { status: 500 }
                );
            }
            if (!contributionData.length) {
                return NextResponse.json(
                    { error: "贡献不存在" },
                    { status: 404 }
                );
            }

            const contribution = contributionData.at(0)!;
            const contributionRecord = await getContributionRecordByContribution(contribution.id);
            revalidatePath("/api/data/contributionAll");
            revalidatePath("/api/data/accountAll");
            contributionRecord?.forEach(({ account }) => revalidatePath(`/account/${account}`));
            return NextResponse.json(
                { id: contribution.id },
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