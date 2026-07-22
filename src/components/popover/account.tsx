"use client";

import { useState, useEffect, useRef, useContext, useCallback, Fragment } from "react";
import { useRouter } from "next/navigation";
import { AccountContext, AccountAllContext } from "@/components/context/account";
import type { SelectAccount } from "@/lib/db/schema";
import { constants } from "@/lib/constants";

export const ModifyAccount: React.FC<Pick<SelectAccount, "id">> = ({ id }) => {
    const [accountAll, refreshAccountList] = useContext(AccountAllContext);
    const [currentAccount, refreshCurrentAccount] = useContext(AccountContext);
    const requestAccount = accountAll?.find((account) => account.id === id);

    const [name, setName] = useState(requestAccount?.name ?? "");
    const [tag, setTag] = useState(requestAccount?.tag ?? "");
    const [slogan, setSlogan] = useState(requestAccount?.slogan ?? "");
    const [admin, setAdmin] = useState(requestAccount?.admin ?? false);
    const [system, setSystem] = useState(requestAccount?.system ?? false);
    const [banned, setBanned] = useState(requestAccount?.banned ?? false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const savedEl = useRef<HTMLDivElement | null>(null);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (name.length < constants.limits.account.name.min) {
                setError("用户名过短");
                return;
            }
            if (tag.length < constants.limits.account.tag.min) {
                setError("牌子内容过短");
                return;
            }
            if (slogan.length < constants.limits.account.slogan.min) {
                setError("个性签名过短");
                return;
            }

            const res = await fetch("/api/security/modifyAccount", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ id, name, slogan, ...(currentAccount?.admin ? { tag, admin, system, banned } : null) }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            if (accountAll) refreshAccountList();
            if (currentAccount?.id === id) refreshCurrentAccount();
            (e.target.closest("[popover]") as HTMLElement)?.hidePopover();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    const handleReset = useCallback(() => {
        setName(requestAccount?.name ?? "");
        setTag(requestAccount?.tag ?? "");
        setSlogan(requestAccount?.slogan ?? "");
        setAdmin(requestAccount?.admin ?? false);
        setSystem(requestAccount?.system ?? false);
        setBanned(requestAccount?.banned ?? false);
    }, [requestAccount]);

    useEffect(() => {
        const el = savedEl.current?.closest("[popover]") ?? null;
        if (el) {
            el.addEventListener("beforetoggle", handleReset);
            return () => el.removeEventListener("beforetoggle", handleReset);
        }
    }, [handleReset]);

    return (
        <Fragment>
            {accountAll &&
                <div ref={savedEl} className="max-w-sm mx-auto px-10 py-5 space-y-3 flex flex-col items-center text-base font-normal" >
                    <h2 className="text-2xl font-mono font-bold">编辑用户信息</h2>
                    <form onSubmit={handleSubmit} className="w-full space-y-3">
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="用户名"
                            className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                            maxLength={constants.limits.account.name.max}
                        />
                        {currentAccount?.admin &&
                            <input
                                type="text"
                                value={tag}
                                onChange={(e) => setTag(e.target.value)}
                                placeholder="牌子"
                                className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                                maxLength={constants.limits.account.tag.max}
                            />
                        }
                        <input
                            type="text"
                            value={slogan}
                            onChange={(e) => setSlogan(e.target.value)}
                            placeholder="个性签名"
                            className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                            maxLength={constants.limits.account.slogan.max}
                        />
                        {currentAccount?.admin &&
                            <div className="mx-3 my-1 grid grid-cols-1 gap-1">
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={admin}
                                        onChange={(e) => setAdmin(e.target.checked)}
                                        className="mx-1"
                                    />
                                    管理员
                                </label>
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={system}
                                        onChange={(e) => setSystem(e.target.checked)}
                                        className="mx-1"
                                    />
                                    系统用户
                                </label>
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={banned}
                                        onChange={(e) => setBanned(e.target.checked)}
                                        className="mx-1"
                                    />
                                    封禁
                                </label>
                            </div>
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
            }
        </Fragment>
    );
}

export const ChangePassword: React.FC<Pick<SelectAccount, "id">> = ({ id }) => {
    const [oldPassword, setOldPassword] = useState("");
    const [password, setPassword] = useState("");
    const [passwordTwice, setPasswordTwice] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [accountAll, refreshAccountList] = useContext(AccountAllContext);
    const savedEl = useRef<HTMLDivElement | null>(null);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (password.length < constants.limits.account.password.min) {
                setError("密码过短");
                return;
            }
            else if (password !== passwordTwice) {
                setError("两次输入的密码不同");
                return;
            }

            const res = await fetch("/api/security/modifyAccount", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ id, oldPassword, password }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            if (accountAll) refreshAccountList();
            (e.target.closest("[popover]") as HTMLElement)?.hidePopover();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    const handleReset = () => {
        setOldPassword("");
        setPassword("");
        setPasswordTwice("");
    };

    useEffect(() => {
        const el = savedEl.current?.closest("[popover]") ?? null;
        if (el) {
            el.addEventListener("beforetoggle", handleReset);
            return () => el.removeEventListener("beforetoggle", handleReset);
        }
    }, []);

    return (
        <div ref={savedEl} className="max-w-sm mx-auto px-10 py-5 space-y-3 flex flex-col items-center text-base font-normal">
            <h2 className="text-2xl font-mono font-bold">修改密码</h2>
            <form onSubmit={handleSubmit} className="w-full space-y-3">
                <input
                    type="password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="原密码"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                    maxLength={constants.limits.account.password.max}
                />
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="新密码"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                    maxLength={constants.limits.account.password.max}
                />
                <input
                    type="password"
                    value={passwordTwice}
                    onChange={(e) => setPasswordTwice(e.target.value)}
                    placeholder="再次输入新密码"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                    maxLength={constants.limits.account.password.max}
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

export const ResetPassword: React.FC<Pick<SelectAccount, "id">> = ({ id }) => {
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [accountAll, refreshAccountList] = useContext(AccountAllContext);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (!id) {
                setError("ID 字段缺失");
                return;
            }

            const res = await fetch("/api/security/modifyAccount", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ id, password: "" }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            if (accountAll) refreshAccountList();
            (e.target.closest("[popover]") as HTMLElement)?.hidePopover();
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="max-w-sm mx-auto px-10 py-5 space-y-3 flex flex-col items-center text-base font-normal">
            <h2 className="text-2xl font-mono font-bold">重置密码</h2>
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
