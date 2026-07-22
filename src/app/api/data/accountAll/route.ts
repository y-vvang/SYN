import { NextRequest, NextResponse } from "next/server";
import { getAccountAll } from "@/lib/db";
import type { SelectAccount } from "@/lib/db/schema";

export const dynamic = "force-static";

export async function GET(request: NextRequest) {
    try {
        const accountList = await getAccountAll();
        if (accountList === null) {
            return NextResponse.json(
                { error: "Database Error" },
                { status: 500 }
            );
        }

        accountList.forEach((selectAccount: Omit<SelectAccount, "passwordHashed"> & Partial<Pick<SelectAccount, "passwordHashed">>) => {
            delete selectAccount.passwordHashed;
        });
        return NextResponse.json(
            accountList,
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