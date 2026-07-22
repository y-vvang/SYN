import type { Metadata } from "next";
import { ModifyDiscuss } from "@/components/popover/discuss";
import { DiscussListDisplay } from "@/components/interactive/DiscussListDisplay";

export const dynamic = "force-static";

export const metadata: Metadata = {
    title: "讨论区"
};

export default function DiscussPage() {
    return (
        <div className="p-5">
            <div className="flex flex-row justify-center items-center space-x-2">
                <div className="text-2xl font-bold">讨论区</div>
                <ModifyDiscuss />
            </div>
            <DiscussListDisplay />
        </div>
    );
}