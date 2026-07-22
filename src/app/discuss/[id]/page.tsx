import type { Metadata } from "next"; 
import { notFound } from "next/navigation";
import { getDiscussById } from "@/lib/db";
import AccountDisplay from "@/components/AccountDisplay";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import { ChatDisplay } from "@/components/interactive/ChatDisplay";
import { ModifyDiscuss } from "@/components/popover/discuss";
import TimeDisplay from "@/components/TimeDisplay";
import { Pin, Lock } from "@/components/Icons";
import { constants } from "@/lib/constants";

export const dynamic = "force-static";
export async function generateStaticParams() {
    return [];
}
export const dynamicParams = true;

export async function generateMetadata(props: PageProps<"/discuss/[id]">): Promise<Metadata> {
    const { id } = await props.params;
    if (!constants.format.N.test(id)) return { title: "讨论不存在" };
    const discuss = await getDiscussById(Number(id));
    if (!discuss) return { title: "讨论不存在" };

    return {
        title: `${discuss.title} - 讨论`
    };
}

export default async function DiscussViewPage(props: PageProps<"/discuss/[id]">) {
    const params = await props.params;
    if (!constants.format.N.test(params.id)) notFound();
    const discuss = await getDiscussById(Number(params.id));
    if (!discuss) notFound();
    
    return (
        <div className="p-3 space-y-3">
            <div className="space-y-2">
                <div className="flex flex-row items-center space-x-2">
                    <div className="text-2xl font-bold">{discuss.title}</div>
                    <div className="space-x-1">
                        {discuss.pin && <Pin />}
                        {discuss.lock && <Lock />}
                    </div>
                    <ModifyDiscuss discuss={discuss} />
                </div>
                <AccountDisplay id={discuss.owner} />
                <div className="text-sm text-[#999999] font-mono">
                    <TimeDisplay sqliteCurrentTimestamp={discuss.timestamp} />
                </div>
            </div>
            {discuss.markdown ?
                <MarkdownRenderer>{discuss.content}</MarkdownRenderer> :
                <div className="whitespace-pre-wrap break-all">{discuss.content}</div>
            }
            <hr />
            <ChatDisplay discuss={discuss} />
        </div>
    );
}
