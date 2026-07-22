import { NextRequest, NextResponse } from "next/server";
import { getLatestDiscuss, getDiscussEarlierThanId, getPinDiscuss } from "@/lib/db";
import { constants } from "@/lib/constants";

export const dynamic = "force-static";

export function generateStaticParams() {
    return [];
}

export const dynamicParams = true;

export async function GET(request: NextRequest, props: RouteContext<"/api/data/discuss/[id]">) {
    try {
        const params = await props.params;

        let id: number | undefined = undefined, pin: boolean = false;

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

        if (!valid) {
            return NextResponse.json(
                { error: "数据格式有误" },
                { status: 400 }
            );
        }

        let discussData = null;
        if (pin) {
            discussData = await getPinDiscuss();
        }
        else if (id === undefined) {
            discussData = await getLatestDiscuss();
        }
        else {
            discussData = await getDiscussEarlierThanId(id);
        }

        if (discussData === null) {
            return NextResponse.json(
                { error: "Database Error" },
                { status: 500 }
            );
        }

        return NextResponse.json(
            discussData,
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