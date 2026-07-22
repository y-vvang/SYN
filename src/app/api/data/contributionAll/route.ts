import { NextRequest, NextResponse } from "next/server";
import { getContributionAll } from "@/lib/db";

export const dynamic = "force-static";

export async function GET(request: NextRequest) {
    try {
        const contributionList = await getContributionAll();
        if (contributionList === null) {
            return NextResponse.json(
                { error: "Database Error" },
                { status: 500 }
            );
        }
        return NextResponse.json(
            contributionList,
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