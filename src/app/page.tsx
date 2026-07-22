import { getLinkAll, getLatestNews, getPinDiscuss, getLatestDiscuss } from "@/lib/db";
import type { SelectLink } from "@/lib/db/schema";
import AccountDisplay from "@/components/AccountDisplay";
import NewsDisplay from "@/components/interactive/NewsDisplay";
import { Create, Delete } from "@/components/popover/link";
import { CreateEntrance, ModifyEntrance } from "@/components/dynamic/link";
import Link from "@/components/link";
import TimeDisplay from "@/components/TimeDisplay";
import { Plus, Trashcan, Pin, Lock } from "@/components/Icons";

export const dynamic = "force-static";

export default async function HomePage() {
    const linkAll = await getLinkAll();
    const linkList: Record<string, SelectLink[]> = {};
    linkAll?.forEach((link) => {
        (linkList[link.tag] ?? (linkList[link.tag] = [])).push(link);
    });
    const latestNews = await getLatestNews();
    const latestDiscuss = await getLatestDiscuss();
    const pinDiscuss = await getPinDiscuss();
    const discussList = latestDiscuss && pinDiscuss && pinDiscuss.concat(latestDiscuss.filter((discuss) => !pinDiscuss.some((pinDiscuss) => pinDiscuss.id === discuss.id)));

    return (
        <div className="p-3 space-y-3">
            <div>
                <div className="text-xl font-bold">社区公告</div>
                {!latestNews ? <div className="text-red-500">Internal Server Error</div> : <NewsDisplay latestNews={latestNews} />}
            </div>
            <hr />
            <div>
                <div className="text-xl font-bold">友情链接</div>
                {!linkAll ? <div className="text-red-500">Internal Server Error</div> :
                    <div className="my-2">
                        {Object.entries(linkList).map(([tag, tagLinkList]) => {
                            return (
                                <div key={tag}>
                                    <div className="text-lg font-medium">{tag}</div>
                                    <div className="space-x-5 space-y-2">
                                        {tagLinkList.map((link) => {
                                            return (
                                                <span key={link.id} className="inline-block">
                                                    <a href={link.href} target="_blank" rel="noopener noreferrer" className="link">{link.label}</a>
                                                    <ModifyEntrance id={link.id} icon={<Trashcan />} label="删除链接" showAdmin={true} actionKey={`deleteLink-${link.id}`} Action={Delete} />
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                }
                <CreateEntrance icon={<Plus />} label="添加链接" showAdmin={true} actionKey="createLink" Action={Create} />
            </div>
            <hr />
            <div>
                <div className="text-xl font-bold">近期活动</div>

            </div>
            <hr />
            <div>
                <div className="text-xl font-bold">最近讨论</div>
                {!discussList ? <div className="text-red-500">Internal Server Error</div> :
                    <div className="my-2 space-x-2 space-y-2">
                        {discussList.map((discuss) => {
                            return (
                                <div key={discuss.id} className="inline-block w-[25rem] max-w-full">
                                    <div className="px-6 py-3 bg-white border border-[#10A0EA] rounded space-y-1">
                                        <div className="flex flex-row justify-between items-center space-x-2">
                                            <Link href={`/discuss/${discuss.id}`} className="link font-medium truncate">{discuss.title}</Link>
                                            <div className="flex flex-row items-center space-x-1">
                                                {discuss.pin && <Pin />}
                                                {discuss.lock && <Lock />}
                                            </div>
                                        </div>
                                        <div className="flex flex-row justify-between items-center text-xs space-x-2">
                                            <AccountDisplay id={discuss.owner} />
                                            <span className="text-[#999999] font-mono">
                                                <TimeDisplay sqliteCurrentTimestamp={discuss.timestamp} />
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                }
            </div>
            <hr />
            <div>
                <div className="text-xl font-bold">资源广场</div>

            </div>
        </div>
    );
}