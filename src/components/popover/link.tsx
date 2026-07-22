"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { SelectLink } from "@/lib/db/schema";
import { constants } from "@/lib/constants";

export const Create: React.FC = () => {
    const [tag, setTag] = useState("");
    const [label, setLabel] = useState("");
    const [href, setHref] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const savedEl = useRef<HTMLDivElement | null>(null);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            {
                if (label.length < constants.limits.link.tag.min) {
                    setError("标签过短");
                    return;
                }

                if (label.length < constants.limits.link.label.min) {
                    setError("名称过短");
                    return;
                }

                if (href.length < constants.limits.link.href.min) {
                    setError("地址过短");
                    return;
                }
                else if (href.length > constants.limits.link.href.max) {
                    setError("地址过长");
                    return;
                }
                else if (!href.startsWith("https://")) {
                    setError("地址不合法");
                    return;
                }
            }

            const res = await fetch("/api/security/modifyLink", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ mode: "insert", tag, label, href }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            (e.target.closest("[popover]") as HTMLElement)?.hidePopover();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    const handleReset = () => {
        setTag("");
        setLabel("");
        setHref("");
    };

    useEffect(() => {
        const el = savedEl.current?.closest("[popover]") ?? null;
        if (el) {
            el.addEventListener("beforetoggle", handleReset);
            return () => el.removeEventListener("beforetoggle", handleReset);
        }
    }, []);

    return (
        <div ref={savedEl} className="max-w-sm mx-auto px-10 py-5 space-y-3 flex flex-col items-center text-base">
            <h2 className="text-2xl font-mono font-bold">添加链接</h2>
            <form onSubmit={handleSubmit} className="w-full space-y-3">
                <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="名称"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                    maxLength={constants.limits.link.label.max}
                />
                <input
                    type="text"
                    value={href}
                    onChange={(e) => setHref(e.target.value)}
                    placeholder="地址"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                />
                <input
                    type="text"
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    placeholder="标签"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                    maxLength={constants.limits.link.tag.max}
                />
                {error && <p className="w-full text-red-500">{error}</p>}
                <div className="flex flex-row justify-center items-center space-x-3">
                    <button
                        type="button"
                        onClick={(e) => ((e.target as HTMLElement).closest("[popover]") as HTMLElement)?.hidePopover()}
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
    );
}

export const Delete: React.FC<Pick<SelectLink, "id">> = ({ id }) => {
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch("/api/security/modifyLink", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ id, mode: "delete" }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            (e.target.closest("[popover]") as HTMLElement).hidePopover();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="max-w-sm mx-auto px-10 py-5 space-y-3 flex flex-col items-center text-base">
            <h2 className="text-2xl font-mono font-bold">删除链接</h2>
            <form onSubmit={handleSubmit} className="w-full space-y-3">
                {error && <p className="w-full text-red-500">{error}</p>}
                <div className="flex flex-row justify-center items-center space-x-3">
                    <button
                        type="button"
                        onClick={(e) => ((e.target as HTMLElement).closest("[popover]") as HTMLElement)?.hidePopover()}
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
    );
}
