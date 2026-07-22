"use client";

import { Fragment, useState, useRef, useEffect, useCallback, useContext } from "react";
import { useRouter } from "next/navigation";
import { AccountContext } from "@/components/context/account";
import type { SelectNews } from "@/lib/db/schema";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import { Pen, Plus, Trashcan } from "@/components/Icons";
import { constants } from "@/lib/constants";

export const ModifyNews: React.FC<{ news?: SelectNews, refresh: VoidFunction }> = ({ news, refresh }) => {
    const [title, setTitle] = useState(news?.title ?? "");
    const [content, setContent] = useState(news?.content ?? "");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [currentAccount] = useContext(AccountContext);
    const savedEl = useRef<HTMLDivElement>(null);
    const savedDeleteEl = useRef<HTMLDivElement>(null);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            {
                if (title.length < constants.limits.news.title.min) {
                    setError("标题过短");
                    return;
                }

                const contentBytes = new TextEncoder().encode(content).byteLength;
                if (contentBytes < constants.limits.news.content.bytesmin) {
                    setError("内容过短");
                    return;
                }
            }

            const res = await fetch("/api/security/modifyNews", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify(news !== undefined ? { id: news.id, mode: "update", title, content } : { mode: "insert", title, content }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            savedEl.current?.hidePopover();
            savedDeleteEl.current?.hidePopover();
            refresh();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    const handleDelete: React.MouseEventHandler<HTMLButtonElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        if (!news) return;

        try {
            const res = await fetch("/api/security/modifyNews", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ id: news.id, mode: "delete" }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            savedDeleteEl.current?.hidePopover();
            savedEl.current?.hidePopover();
            refresh();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    const handleReset = useCallback(() => {
        setTitle(news?.title ?? "");
        setContent(news?.content ?? "");
    }, [news]);

    useEffect(() => {
        const el = savedEl.current ?? null;
        if (el) {
            el.addEventListener("beforetoggle", handleReset);
            return () => el.removeEventListener("beforetoggle", handleReset);
        }
    }, [handleReset]);

    const textEncoder = new TextEncoder();
    
    return (
        <Fragment>
            {currentAccount && (currentAccount.admin &&
                <Fragment>
                    <button
                        popoverTarget={news !== undefined ? `modifyNews-${news.id}` : "modifyNews-create"}
                        popoverTargetAction="show"
                        className="link mx-1"
                        title={news !== undefined ? "编辑公告" : "新建公告"}
                    >
                        {news !== undefined ? <Pen /> : <Plus />}
                    </button>
                    <div
                        ref={savedEl}
                        id={news !== undefined ? `modifyNews-${news.id}` : "modifyNews-create"}
                        popover="manual"
                        className="fixed top-[3rem] left-[0] w-full h-[calc(100dvh-3rem)] overscroll-none bg-white rounded shadow"
                    >

                        <div className="w-full h-full px-10 py-5 space-y-3 flex flex-col items-center text-base font-normal">
                            <h2 className="text-2xl font-mono font-bold">{news !== undefined ? "编辑公告" : "新建公告"}</h2>
                            <form onSubmit={handleSubmit} className="flex flex-col flex-1 w-full min-h-0 space-y-3">
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="标题"
                                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                                    maxLength={constants.limits.news.title.max}
                                />
                                <div className="flex flex-row flex-1 min-h-0 space-x-3">
                                    <textarea
                                        value={content}
                                        onChange={(e) => {
                                            if (textEncoder.encode(e.target.value).byteLength <= constants.limits.news.content.bytesmax) {
                                                setContent(e.target.value);
                                            }
                                        }}
                                        placeholder="公告内容"
                                        spellCheck={false}
                                        className="w-[calc(50%-calc(1.5*var(--spacing)))] resize-x px-[.5rem] py-[.5lh] border border-[#BFBFBF] rounded-xs resize-none font-mono"
                                    />
                                    <MarkdownRenderer className="flex-1 min-w-0 overflow-y-auto border border-[#BFBFBF] rounded-xs">{content || `$\\text{Markdown 预览}$`}</MarkdownRenderer>
                                </div>
                                {error && <p className="w-full text-red-500">{error}</p>}
                                <div className="flex flex-row justify-between">
                                    <span className="text-sm font-mono">{textEncoder.encode(content).byteLength} / {constants.limits.news.content.bytesmax} B</span>
                                    {news !== undefined &&
                                        <Fragment>
                                            <button
                                                type="button"
                                                popoverTarget={`modifyNews-delete-${news.id}`}
                                                popoverTargetAction="show"
                                                title="删除公告"
                                                className="link"
                                            >
                                                <Trashcan />
                                            </button>
                                        </Fragment>
                                    }
                                </div>
                                <div className="flex flex-row justify-between items-center space-x-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            savedEl.current?.hidePopover();
                                            savedDeleteEl.current?.hidePopover();
                                        }}
                                        disabled={loading}
                                        className="inline-block flex-auto bg-[#BFBFBF] border border-[#BFBFBF] text-white py-1 rounded-xs hover:opacity-90 active:brightness-80 disabled:opacity-65 cursor-pointer text-sm"
                                    >
                                        取消
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="inline-block flex-auto bg-[#3498DB] border border-[#3498DB] text-white py-1 rounded-xs hover:opacity-90 active:brightness-80 disabled:opacity-65 cursor-pointer text-sm"
                                    >
                                        确定
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                    {news !== undefined &&
                        <div
                            ref={savedDeleteEl}
                            id={`modifyNews-delete-${news.id}`}
                            popover="auto"
                            className="fixed left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 bg-white rounded shadow"
                        >
                            <div className="max-w-sm mx-auto px-10 py-5 space-y-3 flex flex-col items-center text-base font-normal">
                                <h2 className="text-2xl font-mono font-bold">删除公告</h2>
                                {error && <p className="w-full text-red-500">{error}</p>}
                                <div className="w-full flex flex-row space-x-3">
                                    <button
                                        onClick={() => savedDeleteEl.current?.hidePopover()}
                                        disabled={loading}
                                        className="inline-block flex-1 bg-[#BFBFBF] border border-[#BFBFBF] text-white py-1 rounded-xs hover:opacity-90 active:brightness-80 disabled:opacity-65 cursor-pointer text-sm"
                                    >
                                        取消
                                    </button>
                                    <button
                                        onClick={handleDelete}
                                        disabled={loading}
                                        className="inline-block flex-1 bg-[#3498DB] border border-[#3498DB] text-white py-1 rounded-xs hover:opacity-90 active:brightness-80 disabled:opacity-65 cursor-pointer text-sm"
                                    >
                                        确定
                                    </button>
                                </div>
                            </div>
                        </div>
                    }
                </Fragment>
            )}
        </Fragment>
    );
}
