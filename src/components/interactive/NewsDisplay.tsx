"use client";

import { useState, useEffect } from "react";
import type { SelectNews } from "@/lib/db/schema";
import { ModifyNews } from "@/components/popover/news";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import TimeDisplay from "@/components/TimeDisplay";
import { LeftArrow, RightArrow } from "@/components/Icons";

export default function NewsDisplay({ latestNews }: { latestNews: SelectNews[] }) {
    const [thisPage, setThisPage] = useState<SelectNews[]>(latestNews);
    const [lastPage, setLastPage] = useState<SelectNews[]>([]);
    const [nextPage, setNextPage] = useState<SelectNews[]>([]);
    const [trigger, setTrigger] = useState<number>(0);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const refreshNews = () => setTrigger((trigger) => (trigger + 1) % 2);

    const handleNextPage: React.MouseEventHandler<HTMLButtonElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (!nextPage.length) return;
            const response = await fetch(`/api/data/news/false/${nextPage.at(-1)!.id}`, {
                method: "GET",
                credentials: "same-origin"
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }
            setLastPage(thisPage);
            setThisPage(nextPage);
            setNextPage(data);
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    };

    const handleLastPage: React.MouseEventHandler<HTMLButtonElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (!lastPage.length) return;
            const response = await fetch(`/api/data/news/true/${lastPage.at(0)!.id}`, {
                method: "GET",
                credentials: "same-origin"
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }
            setNextPage(thisPage);
            setThisPage(lastPage);
            setLastPage(data);
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        (async () => {
            setError("");
            setLoading(true);

            try {
                const latestChatResponse = await fetch("/api/data/news/true/null", {
                    method: "GET",
                    credentials: "same-origin"
                });
                const latestChatData = await latestChatResponse.json();
                if (!latestChatResponse.ok) {
                    setError(latestChatData.error ?? "Internal Error");
                    return;
                }

                if (!latestChatData.length) return;

                const earlierChatResponse = await fetch(`/api/data/news/false/${latestChatData.at(-1)!.id}`, {
                    method: "GET",
                    credentials: "same-origin"
                });
                const earlierChatData = await earlierChatResponse.json();
                if (!earlierChatResponse.ok) {
                    setError(earlierChatData.error ?? "Internal Error");
                    return;
                }

                setThisPage(latestChatData);
                setNextPage(earlierChatData);
                setLastPage([]);
            } catch {
                setError("网络错误");
            } finally {
                setLoading(false);
            }
        })();
    }, [trigger]);

    return (
        <div>
            {error && <div className="text-red-500">{error}</div>}
            <div>
                {!thisPage.length ? "暂无公告" : thisPage.map((news) => {
                    return (
                        <div key={news.id} className="my-2">
                            <div className="text-lg font-medium mx-1">
                                {news.title}
                                <span className="mx-1">
                                    <ModifyNews news={news} refresh={refreshNews} />
                                </span>
                                <div className="text-sm text-[#999999] font-mono">
                                    <TimeDisplay sqliteCurrentTimestamp={news.timestamp} />
                                </div>
                            </div>
                            <MarkdownRenderer className="text-base font-normal">{news.content}</MarkdownRenderer>
                        </div>
                    );
                })}
            </div>
            <div className="text-sm">
                <button className={`btn ${lastPage.length ? "visible" : "invisible"}`} onClick={handleLastPage} disabled={loading}><LeftArrow /></button>
                <button className={`btn ${nextPage.length ? "visible" : "invisible"}`} onClick={handleNextPage} disabled={loading}><RightArrow /></button>
                <ModifyNews refresh={refreshNews} />
            </div>
        </div>
    );
}