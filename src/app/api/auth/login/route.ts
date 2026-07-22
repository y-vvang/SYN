import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { signToken, COOKIE_NAME } from "@/lib/auth/jwt";
import { getAccountById } from "@/lib/db";

export async function POST(request: NextRequest) {
    try {
        const { id, password } = await request.json();

        if (!id) {
            return NextResponse.json(
                { error: "ID 为必填项" },
                { status: 400 }
            );
        }

        if (typeof id != "string" || typeof password != "string") {
            return NextResponse.json(
                { error: "数据格式有误" },
                { status: 400 }
            );
        }

        const account = await getAccountById(id);
        if (!account) {
            return NextResponse.json(
                { error: "ID 或密码错误" },
                { status: 401 }
            );
        }
        if (account.banned) {
            return NextResponse.json(
                { error: "用户已被封禁" },
                { status: 401 }
            );
        }

        const valid = await bcrypt.compare(password, account.passwordHashed);
        if (!valid) {
            return NextResponse.json(
                { error: "ID 或密码错误" },
                { status: 401 }
            );
        }

        const payload = { id: account.id };
        const token = await signToken(payload);

        const response = NextResponse.json(
            payload,
            { status: 200 }
        );
        response.cookies.set(COOKIE_NAME, token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60 * 24 * 3,
            path: "/",
        });
        return response;
    } catch (e) {
        console.error({ request, error: e });
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}