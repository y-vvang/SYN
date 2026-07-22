"use client";

import { Fragment, useState, useRef, useEffect, useCallback, useContext } from "react";
import { useRouter } from "next/navigation";
import { AccountContext } from "@/components/context/account";
import type { SelectDiscuss } from "@/lib/db/schema";
import { getPreferMarkdown, setPreferMarkdown } from "@/lib/storage";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import { Pen, Plus, Trashcan, Pin, Lock, Markdown } from "@/components/Icons";
import { constants } from "@/lib/constants";

export const ModifyDiscuss: React.FC<{ discuss?: SelectDiscuss, refresh?: VoidFunction }> = ({ discuss, refresh }) => {
    const [title, setTitle] = useState(discuss?.title ?? "");
    const [content, setContent] = useState(discuss?.content ?? "");
    const [markdown, setMarkdown] = useState(discuss?.markdown ?? false);
    const [pin, setPin] = useState(discuss?.pin ?? false);
    const [lock, setLock] = useState(discuss?.lock ?? false);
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
                if (title.length < constants.limits.discuss.title.min) {
                    setError("标题过短");
                    return;
                }

                const contentBytes = new TextEncoder().encode(content).byteLength;
                if (contentBytes < constants.limits.discuss.content.bytesmin) {
                    setError("内容过短");
                    return;
                }
            }

            const res = await fetch("/api/security/modifyDiscuss", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify(discuss ? { id: discuss.id, mode: "update", title, content, markdown, ...(currentAccount?.admin ? { pin } : null), lock } : { mode: "insert", title, content, markdown }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            savedEl.current?.hidePopover();
            savedDeleteEl.current?.hidePopover();
            if (refresh) refresh();
            if (!discuss) router.push(`/discuss/${data.id}`);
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

        if (!discuss) return;

        try {
            const res = await fetch("/api/security/modifyDiscuss", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ id: discuss.id, mode: "delete" }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            savedDeleteEl.current?.hidePopover();
            savedEl.current?.hidePopover();
            if (refresh) refresh();
            router.push("/discuss");
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    const handleReset = useCallback(() => {
        setTitle(discuss?.title ?? "");
        setContent(discuss?.content ?? "");
        setMarkdown(discuss?.markdown ?? getPreferMarkdown());
        setPin(discuss?.pin ?? false);
        setLock(discuss?.lock ?? false);
    }, [discuss]);

    useEffect(() => {
        (() => !discuss && setMarkdown(getPreferMarkdown()))();
    }, [discuss]);

    useEffect(() => {
        if (!discuss) setPreferMarkdown(markdown);
    }, [discuss, markdown]);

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
            {currentAccount && (currentAccount.id === discuss?.owner || currentAccount.admin || !discuss) &&
                <Fragment>
                    <button
                        popoverTarget={discuss ? `modifyDiscuss-${discuss.id}` : "modifyDiscuss-create"}
                        popoverTargetAction="show"
                        className="link mx-1"
                        title={discuss ? "编辑讨论" : "新建讨论"}
                    >
                        {discuss ? <Pen /> : <Plus />}
                    </button>
                    <div
                        ref={savedEl}
                        id={discuss ? `modifyDiscuss-${discuss.id}` : "modifyDiscuss-create"}
                        popover="manual"
                        className="fixed top-[3rem] left-[0] w-full h-[calc(100dvh-3rem)] overscroll-none bg-white rounded shadow"
                    >

                        <div className="w-full h-full px-10 py-5 space-y-3 flex flex-col items-center text-base font-normal">
                            <h2 className="text-2xl font-mono font-bold">{discuss !== undefined ? "编辑讨论" : "新建讨论"}</h2>
                            <form onSubmit={handleSubmit} className="flex flex-col flex-1 w-full min-h-0 space-y-3">
                                <div className="flex flex-row justify-between items-center space-x-2">
                                    <input
                                        type="text"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        placeholder="标题"
                                        className="flex-auto min-w-0 px-4 py-1 border border-[#BFBFBF] rounded-xs"
                                        maxLength={constants.limits.discuss.title.max}
                                    />
                                    {discuss &&
                                        <button
                                            type="button"
                                            popoverTarget={`modifyDiscuss-delete-${discuss.id}`}
                                            popoverTargetAction="show"
                                            title="删除讨论"
                                            className="link"
                                        >
                                            <Trashcan />
                                        </button>
                                    }
                                </div>
                                <div className="flex flex-row flex-1 w-full min-h-0 space-x-3">
                                    <textarea
                                        value={content}
                                        onChange={(e) => {
                                            if (textEncoder.encode(e.target.value).byteLength <= constants.limits.discuss.content.bytesmax) {
                                                setContent(e.target.value);
                                            }
                                        }}
                                        placeholder="讨论内容"
                                        spellCheck={false}
                                        className={`${markdown ? "w-[calc(50%-calc(1.5*var(--spacing)))] resize-x" : "w-full resize-none flex-1"} px-[.5rem] py-[.5lh] border border-[#BFBFBF] rounded-xs font-mono`}
                                    />
                                    {markdown &&
                                        <MarkdownRenderer className="flex-1 min-w-0 overflow-y-auto border border-[#BFBFBF] rounded-xs">
                                            {content || `$\\text{Markdown 预览}$`}
                                        </MarkdownRenderer>
                                    }
                                </div>
                                {error && <p className="w-full text-red-500">{error}</p>}
                                <div className="flex flex-row justify-between items-center">
                                    <span className="text-sm font-mono">{textEncoder.encode(content).byteLength} / {constants.limits.discuss.content.bytesmax} B</span>
                                    <div className="flex flex-row items-center space-x-1">
                                        <label className="flex flex-row items-center">
                                            <input
                                                type="checkbox"
                                                checked={markdown}
                                                onChange={(e) => setMarkdown(e.target.checked)}
                                                className="mx-1"
                                            />
                                            <Markdown />
                                        </label>
                                        {discuss && currentAccount.admin &&
                                            <label className="flex flex-row items-center">
                                                <input
                                                    type="checkbox"
                                                    checked={pin}
                                                    title="置顶讨论"
                                                    onChange={(e) => setPin(e.target.checked)}
                                                    className="mx-1"
                                                />
                                                <Pin />
                                            </label>
                                        }
                                        {discuss &&
                                            <label className="flex flex-row items-center">
                                                <input
                                                    type="checkbox"
                                                    checked={lock}
                                                    title="锁定讨论"
                                                    onChange={(e) => setLock(e.target.checked)}
                                                    className="mx-1"
                                                />
                                                <Lock />
                                            </label>
                                        }
                                    </div>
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
                    {discuss &&
                        <div
                            ref={savedDeleteEl}
                            id={`modifyDiscuss-delete-${discuss.id}`}
                            popover="auto"
                            className="fixed left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 bg-white rounded shadow"
                        >
                            <div className="max-w-sm mx-auto px-10 py-5 space-y-3 flex flex-col items-center text-base font-normal">
                                <h2 className="text-2xl font-mono font-bold">删除讨论</h2>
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
            }
        </Fragment>
    );
}
