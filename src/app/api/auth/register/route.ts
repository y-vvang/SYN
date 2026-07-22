import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { signToken, COOKIE_NAME } from "@/lib/auth/jwt";
import { getAccountById, createAccount } from "@/lib/db";
import { constants } from "@/lib/constants";

export async function POST(request: NextRequest) {
    try {
        if (!constants.config.app.register) {
            return NextResponse.json(
                { error: "注册功能已停用" },
                { status: 503 }
            );
        }

        const { id, name, password } = await request.json();

        if (!id || !name) {
            return NextResponse.json(
                { error: "ID、用户名为必填项" },
                { status: 400 }
            );
        }
        if (typeof id != "string" || typeof name != "string" || typeof password != "string") {
            return NextResponse.json(
                { error: "数据格式有误" },
                { status: 400 }
            );
        }
        if (
            !(id.length >= constants.limits.account.id.min && id.length <= constants.limits.account.id.max) ||
            !(name.length >= constants.limits.account.name.min && name.length <= constants.limits.account.name.max) ||
            !(password.length >= constants.limits.account.password.min && password.length <= constants.limits.account.password.max)
        ) {
            return NextResponse.json(
                { error: "字段长度不符合要求" },
                { status: 400 }
            );
        }
        if (!constants.format.account.id.test(id)) {
            return NextResponse.json(
                { error: "ID 含非法字符" },
                { status: 400 }
            );
        }

        const existingAccount = await getAccountById(id);
        if (existingAccount) {
            return NextResponse.json(
                { error: "ID 已被使用" },
                { status: 409 }
            );
        }

        const passwordHashed = await bcrypt.hash(password, 10);

        const account = await createAccount({ id: id, name: name, passwordHashed: passwordHashed });
        if (!account) {
            return NextResponse.json(
                { error: "Database Error" },
                { status: 500 }
            );
        }

        const payload = { id: account.id };

        const token = await signToken(payload);

        const response = NextResponse.json(
            payload,
            { status: 201 }
        );
        response.cookies.set(COOKIE_NAME, token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60 * 24 * 3,
            path: "/",
        });

        revalidatePath("/api/data/accountAll");
        revalidatePath(`/account/${account.id}`);

        return response;
    } catch (e) {
        console.error({ request, error: e });
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}