"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { SelectDiscuss } from "@/lib/db/schema";
import AccountDisplay from "@/components/AccountDisplay";
import Link from "@/components/link";
import TimeDisplay from "@/components/TimeDisplay";
import { Pin, Lock } from "@/components/Icons";

export function DiscussListDisplay() {
    const [totalDiscuss, setTotalDiscuss] = useState<SelectDiscuss[]>([]);
    const [pinDiscussList, setPinDiscussList] = useState<SelectDiscuss[]>([]);
    const [hasEarlier, setHasEarlier] = useState(true);

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const getDiscuss = useCallback(async (clear = false) => {
        try {
            const response = await fetch(`/api/data/discuss/${(!clear && (totalDiscuss.length + pinDiscussList.length)) ?
                totalDiscuss.concat(pinDiscussList).toSorted((a, b) => a.id > b.id ? -1 : (a.id < b.id ? 1 : 0)).at(-1)!.id : "null"}`,
                {
                    method: "GET",
                    credentials: "same-origin"
                }
            );
            const data = await response.json();
            if (!response.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            if (clear) {
                const pinResponse = await fetch(`/api/data/discuss/pin`, {
                    method: "GET",
                    credentials: "same-origin"
                });
                const pinData = await pinResponse.json();
                if (!pinResponse.ok) {
                    setError(data.error ?? "Internal Error");
                    return;
                }
                setPinDiscussList(pinData);
                setTotalDiscuss((data as SelectDiscuss[]).filter((discuss) => !(pinData as SelectDiscuss[]).some((pinDiscuss) => pinDiscuss.id === discuss.id)));
                setHasEarlier(true);
            }
            else {
                if ((data as SelectDiscuss[]).every((discuss) => pinDiscussList.some((pinDiscuss) => pinDiscuss.id === discuss.id) || totalDiscuss.some((discussObject) => discussObject.id === discuss.id))) setHasEarlier(false);
                setPinDiscussList(pinDiscussList
                    .concat((data as SelectDiscuss[]).filter((discuss) => discuss.pin && !pinDiscussList.some((pinDiscuss) => pinDiscuss.id === discuss.id)))
                    .toSorted((a, b) => a.id > b.id ? -1 : (a.id < b.id ? 1 : 0))
                );
                setTotalDiscuss(totalDiscuss
                    .concat(data)
                    .filter((discuss) => !pinDiscussList.some((pinDiscuss) => pinDiscuss.id === discuss.id))
                );
            }
        } catch (e) {
            console.error(e);
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }, [totalDiscuss, pinDiscussList]);

    const savedGetDiscuss = useRef(getDiscuss);

    useEffect(() => {
        savedGetDiscuss.current = getDiscuss;
    }, [getDiscuss]);

    useEffect(() => {
        savedGetDiscuss.current(true);
    }, []);

    return (
        <div className="space-y-3 p-3">
            {error && <div className="text-red-500">{error}</div>}
            {pinDiscussList.concat(totalDiscuss).map((discuss) => {
                return (
                    <div key={discuss.id}>
                        <div className="px-6 py-3 bg-[#FFFFFF] rounded space-y-1">
                            <div className="flex flex-row justify-between items-center">
                                <Link href={`/discuss/${discuss.id}`} className="text-lg font-medium truncate cursor-pointer">{discuss.title}</Link>
                                <div className="flex flex-row items-center space-x-1">
                                    {discuss.pin && <Pin />}
                                    {discuss.lock && <Lock />}
                                </div>
                            </div>
                            <div className="flex flex-row justify-between items-center text-xs">
                                <AccountDisplay id={discuss.owner} />
                                <div className="text-[#999999] font-mono">
                                    <TimeDisplay sqliteCurrentTimestamp={discuss.timestamp} />
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })}
            <div className="text-sm text-center text-[#BBBBBB] hover:text-[#333333]">
                {loading ? "加载中..." : ((totalDiscuss.length + pinDiscussList.length) ? (hasEarlier ? <button onClick={() => savedGetDiscuss.current()} disabled={loading}>加载更多</button> : "没有更多了") : "暂无讨论")}
            </div>
        </div>
    );
}
