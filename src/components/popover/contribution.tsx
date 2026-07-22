"use client";

import { useState, useEffect, useCallback, useRef, useContext } from "react";
import { useRouter } from "next/navigation";
import { AccountAllContext } from "@/components/context/account";
import { ContributionAllContext } from "@/components/context/contribution";
import type { SelectContribution, SelectContributionRecord } from "@/lib/db/schema";
import AccountDisplay from "@/components/AccountDisplay";
import { constants } from "@/lib/constants";
import { DownArrow } from "@/components/Icons";

export const CreateRecord: React.FC<Partial<Pick<SelectContributionRecord, "account" | "contribution">>> = ({ account: accountId, contribution: contributionId }) => {
    const [account, setAccount] = useState<string | null>(accountId ?? null);
    const [contribution, setContribution] = useState<number | null>(contributionId ?? null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [contributionAll] = useContext(ContributionAllContext);
    if (!contributionAll) setError("Internal Server Error");
    const [accountList, refreshAccountList] = useContext(AccountAllContext);
    const savedEl = useRef<HTMLDivElement | null>(null);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (account === null) {
                setError("请选择用户");
                return;
            }
            if (contribution === null) {
                setError("请选择贡献");
                return;
            }

            const res = await fetch("/api/security/modifyContributionAccount", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ mode: "insert", account, contribution }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            (e.target.closest("[popover]") as HTMLElement)?.hidePopover();
            if (accountList) refreshAccountList();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    const handleReset = useCallback(() => {
        setAccount(accountId ?? null);
        setContribution(contributionId ?? null);
    }, [accountId, contributionId]);

    useEffect(() => {
        const el = savedEl.current?.closest("[popover]") ?? null;
        if (el) {
            el.addEventListener("beforetoggle", handleReset);
            return () => el.removeEventListener("beforetoggle", handleReset);
        }
    }, [handleReset]);

    return (
        <div ref={savedEl} className="max-w-sm mx-auto px-10 py-5 space-y-3 flex flex-col items-center text-base">
            <h2 className="text-2xl font-mono font-bold">添加贡献记录</h2>
            <form onSubmit={handleSubmit} className="w-full space-y-3">
                <div className="w-full space-x-2">
                    {accountId === undefined && (accountList &&
                        <div className="flex flex-row items-center p-1 relative border border-[#BFBFBF] rounded-xs font-normal font-mono">
                            {account !== null ? "@" : "\u200B"}
                            <input
                                value={account ?? ""}
                                type="text"
                                onChange={(e) => {
                                    if (/^[A-Za-z0-9_-]+$/.test(e.target.value)) {
                                        setAccount(e.target.value);
                                    }
                                    else if (e.target.value === "") {
                                        setAccount(null);
                                    }
                                }}
                                placeholder="用户 ID"
                                className="shrink h-full"
                                maxLength={constants.limits.account.id.max}
                            />
                            {account !== null &&
                                <span className="text-xs">
                                    <AccountDisplay id={account} />
                                </span>
                            }
                            <select
                                value={account ?? ""}
                                onChange={(e) => setAccount(e.target.value === "" ? null : e.target.value)}
                                className="w-[1em] opacity-0 cursor-pointer"
                            >
                                <option value=""></option>
                                {accountList.map((account) => {
                                    return (
                                        <option
                                            key={account.id}
                                            value={account.id}
                                            className="text-[#000000]"
                                        >
                                            {account.name}
                                        </option>
                                    );
                                })}
                            </select>
                            <span className="absolute right-1 pointer-events-none">
                                <DownArrow />
                            </span>
                        </div>
                    )}
                    {contributionId === undefined && (contributionAll && contributionAll.map((contributionObject) => {
                        return (
                            <label key={contributionObject.id} className="inline-block">
                                <span className={`px-2 border border-[#BFBFBF] rounded-xs bg-[#E8E8E8] leading-[1.5] text-[#575757] ${contributionObject.id === contribution ? "brightness-80" : ""}`}>
                                    {contributionObject.label}
                                </span>
                                <input
                                    type="radio"
                                    value={contributionObject.id}
                                    checked={contributionObject.id === contribution}
                                    onChange={(e) => setContribution(Number(e.target.value))}
                                    className="hidden"
                                />
                            </label>
                        );
                    }))}
                </div>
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

export const DeleteRecord: React.FC<Pick<SelectContributionRecord, "id">> = ({ id }) => {
    const [accountList, refreshAccountList] = useContext(AccountAllContext);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch("/api/security/modifyContributionAccount", {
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
            if (accountList) refreshAccountList();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="max-w-sm mx-auto px-10 py-5 space-y-3 flex flex-col items-center text-base">
            <h2 className="text-2xl font-mono font-bold">删除贡献记录</h2>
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

export const Create: React.FC = () => {
    const [label, setLabel] = useState<string | null>(null);
    const [score, setScore] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [contributionList, refreshContributionList] = useContext(ContributionAllContext);
    const savedEl = useRef<HTMLDivElement | null>(null);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (label === null) {
                setError("名称为必填项");
                return;
            }

            const res = await fetch("/api/security/modifyContribution", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ mode: "insert", label, score: score ?? 0 }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            (e.target.closest("[popover]") as HTMLElement)?.hidePopover();
            if (contributionList) refreshContributionList();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    const handleReset = () => {
        setLabel(null);
        setScore(null);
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
            <h2 className="text-2xl font-mono font-bold">添加贡献</h2>
            <form onSubmit={handleSubmit} className="w-full space-y-3">
                <input
                    value={label ?? ""}
                    type="text"
                    onChange={(e) => setLabel(e.target.value !== "" ? e.target.value : null)}
                    placeholder="名称"
                    className="w-full p-1 border border-[#BFBFBF] rounded-xs font-normal font-mono"
                    maxLength={constants.limits.account.id.max}
                />
                <input
                    value={score ?? ""}
                    type="text"
                    onChange={(e) => {
                        if (/^\d+$/.test(e.target.value)) {
                            if (Number.isSafeInteger(Number(e.target.value))) setScore(Number(e.target.value));
                        }
                        else if (e.target.value === "") {
                            setScore(null);
                        }
                    }}
                    placeholder="zhua 值"
                    className="w-full p-1 border border-[#BFBFBF] rounded-xs font-normal font-mono"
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

export const Edit: React.FC<Partial<SelectContribution>> = (contributionObject) => {
    const [accountList, refreshAccountList] = useContext(AccountAllContext);
    const [label, setLabel] = useState<string | null>(contributionObject?.label ?? null);
    const [score, setScore] = useState<number | null>(contributionObject?.score ?? null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [contributionList, refreshContributionList] = useContext(ContributionAllContext);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (contributionObject.id === undefined) {
                setError("Internal Error");
                return;
            }

            const updateContribution: Partial<Omit<SelectContribution, "id">> = {};

            if (contributionObject.label !== undefined) {
                if (label === null) {
                    setError("名称为必填项");
                    return;
                }
                updateContribution.label = label;
            }
            if (contributionObject.score !== undefined) {
                updateContribution.score = score ?? 0;
            }
            if (contributionObject.score === undefined && contributionObject.label === undefined) {
                setError("无更改");
                return;
            }

            const res = await fetch("/api/security/modifyContribution", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ id: contributionObject.id, mode: "update", ...updateContribution }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            (e.target.closest("[popover]") as HTMLElement)?.hidePopover();
            if (accountList) refreshAccountList();
            if (contributionList) refreshContributionList();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="max-w-sm mx-auto px-10 py-5 space-y-3 flex flex-col items-center text-base">
            <h2 className="text-2xl font-mono font-bold">编辑贡献</h2>
            <form onSubmit={handleSubmit} className="w-full space-y-3">
                {contributionObject?.label !== undefined &&
                    <input
                        value={label ?? ""}
                        type="text"
                        onChange={(e) => setLabel(e.target.value !== "" ? e.target.value : null)}
                        placeholder="名称"
                        className="w-full p-1 border border-[#BFBFBF] rounded-xs font-normal font-mono"
                        maxLength={constants.limits.account.id.max}
                    />
                }
                {contributionObject?.score !== undefined &&
                    <input
                        value={score ?? ""}
                        type="text"
                        onChange={(e) => {
                            if (/^\d+$/.test(e.target.value)) {
                                if (Number.isSafeInteger(Number(e.target.value))) setScore(Number(e.target.value));
                            }
                            else if (e.target.value === "") {
                                setScore(null);
                            }
                        }}
                        placeholder="zhua 值"
                        className="w-full p-1 border border-[#BFBFBF] rounded-xs font-normal font-mono"
                    />
                }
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

export const Delete: React.FC<Pick<SelectContributionRecord, "id">> = ({ id }) => {
    const [accountList, refreshAccountList] = useContext(AccountAllContext);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [contributionList, refreshContributionList] = useContext(ContributionAllContext);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch("/api/security/modifyContribution", {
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
            if (accountList) refreshAccountList();
            if (contributionList) refreshContributionList();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="max-w-sm mx-auto px-10 py-5 space-y-3 flex flex-col items-center text-base">
            <h2 className="text-2xl font-mono font-bold">删除贡献</h2>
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
