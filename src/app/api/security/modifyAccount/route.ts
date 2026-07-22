import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { COOKIE_NAME } from "@/lib/auth/jwt";
import { getCurrentAccount } from "@/lib/auth";
import { getAccountById, modifyAccount } from "@/lib/db";
import { constants } from "@/lib/constants";

export async function POST(request: NextRequest) {
    try {
        const { id, name, oldPassword, password, tag, slogan, admin, system, banned } = await request.json();
        const updateAccount: {
            name?: string,
            passwordHashed?: string,
            tag?: string,
            slogan?: string,
            admin?: boolean,
            system?: boolean,
            banned?: boolean
        } = {};

        if (!id) {
            return NextResponse.json(
                { error: "ID 字段缺失" },
                { status: 400 }
            );
        }
        if (name === undefined &&
            oldPassword === undefined &&
            password === undefined &&
            tag === undefined &&
            slogan === undefined &&
            admin === undefined &&
            system === undefined &&
            banned === undefined
        ) {
            return NextResponse.json(
                { error: "无更改" },
                { status: 400 }
            );
        }

        let valid: boolean = true;
        if (typeof id != "string") valid = false;
        if (name !== undefined) {
            if (typeof name != "string") {
                valid = false;
            }
            else if (!(name.length >= constants.limits.account.name.min && name.length <= constants.limits.account.name.max)) {
                valid = false;
            }
        }
        if (oldPassword !== undefined) {
            if (typeof oldPassword != "string") {
                valid = false;
            }
            else if (password === undefined) {
                valid = false;
            }
        }
        if (password !== undefined) {
            if (typeof password != "string") {
                valid = false;
            }
            else if (!(password.length >= constants.limits.account.password.min && password.length <= constants.limits.account.password.max)) {
                valid = false;
            }
        }
        if (tag !== undefined) {
            if (typeof tag != "string") {
                valid = false;
            }
            else if (!(tag.length >= constants.limits.account.tag.min && tag.length <= constants.limits.account.tag.max)) {
                valid = false;
            }
        }
        if (slogan !== undefined) {
            if (typeof slogan != "string") {
                valid = false;
            }
            else if (!(slogan.length >= constants.limits.account.slogan.min && slogan.length <= constants.limits.account.slogan.max)) {
                valid = false;
            }
        }
        if (admin !== undefined) {
            if (typeof admin != "boolean") valid = false;
        }
        if (system !== undefined) {
            if (typeof system != "boolean") valid = false;
        }
        if (banned !== undefined) {
            if (typeof banned != "boolean") valid = false;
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

        const requestAccount = await getAccountById(id);
        if (!requestAccount) {
            return NextResponse.json(
                { error: "用户不存在" },
                { status: 404 }
            );
        }

        let authorized = true;
        if (name !== undefined) {
            if (currentAccount.id === requestAccount.id || currentAccount.admin) {
                updateAccount.name = name;
            }
            else {
                authorized = false;
            }
        }
        if (oldPassword !== undefined) {
            if (currentAccount.id === requestAccount.id) {
                if (!await bcrypt.compare(oldPassword, requestAccount.passwordHashed)) {
                    return NextResponse.json(
                        { error: "密码错误" },
                        { status: 401 }
                    );
                }
                else {
                    updateAccount.passwordHashed = await bcrypt.hash(password, 10);
                }
            }
            else {
                authorized = false;
            }
        }
        if (password !== undefined && oldPassword === undefined) {
            if (currentAccount.admin) {
                updateAccount.passwordHashed = await bcrypt.hash(password, 10);
            }
            else {
                authorized = false;
            }
        }
        if (tag !== undefined) {
            if (currentAccount.admin) {
                updateAccount.tag = tag;
            }
            else {
                authorized = false;
            }
        }
        if (slogan !== undefined) {
            if (currentAccount.id === requestAccount.id || currentAccount.admin) {
                updateAccount.slogan = slogan;
            }
            else {
                authorized = false;
            }
        }
        if (admin !== undefined) {
            if (currentAccount.admin) {
                if (currentAccount.id === requestAccount.id && admin === false) {
                    return NextResponse.json(
                        { error: "不得取消自身权限" },
                        { status: 400 }
                    );
                }
                updateAccount.admin = admin;
            }
            else {
                authorized = false;
            }
        }
        if (system !== undefined) {
            if (currentAccount.admin) {
                updateAccount.system = system;
            }
            else {
                authorized = false;
            }
        }
        if (banned !== undefined) {
            if (currentAccount.admin) {
                if (currentAccount.id === requestAccount.id && banned === true) {
                    return NextResponse.json(
                        { error: "不得封禁自身" },
                        { status: 400 }
                    );
                }
                updateAccount.banned = banned;
            }
            else {
                authorized = false;
            }
        }
        if (!authorized) {
            return NextResponse.json(
                { error: "权限不足" },
                { status: 401 }
            );
        }

        const newAccount = await modifyAccount(requestAccount.id, updateAccount);
        if (!newAccount) {
            return NextResponse.json(
                { error: "Database Error" },
                { status: 500 }
            );
        }

        revalidatePath("/api/data/accountAll");
        revalidatePath(`/account/${newAccount.id}`);

        return NextResponse.json(
            { id: newAccount.id },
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