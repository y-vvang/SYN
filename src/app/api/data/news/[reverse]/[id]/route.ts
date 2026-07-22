import { NextRequest, NextResponse } from "next/server";
import { getLatestNews, getNewsEarlierThanId, getNewsLaterThanId } from "@/lib/db";
import { constants } from "@/lib/constants";

export const dynamic = "force-static";

export function generateStaticParams() {
    return [];
}

export const dynamicParams = true;

export async function GET(request: NextRequest, props: RouteContext<"/api/data/news/[reverse]/[id]">) {
    try {
        const params = await props.params;
        let id: number | undefined = undefined, reverse: boolean = false;

        let valid = true;
        if (constants.format.N.test(params.id)) {
            id = Number(params.id);
        }
        else if (params.id !== "null") {
            valid = false;
        }
        if (params.reverse === "true") {
            reverse = true;
        }
        else if (params.reverse === "false") {
            reverse = false;
        }
        else {
            valid = false;
        }
        if (!valid) {
            return NextResponse.json(
                { error: "数据格式有误" },
                { status: 400 }
            );
        }

        let newsList = null;
        if (id === undefined) {
            newsList = await getLatestNews();
        }
        else {
            if (reverse) {
                newsList = await getNewsLaterThanId(id);
            }
            else {
                newsList = await getNewsEarlierThanId(id);
            }
        }

        if (newsList === null) {
            return NextResponse.json(
                { error: "Database Error" },
                { status: 500 }
            );
        }
        return NextResponse.json(
            newsList,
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