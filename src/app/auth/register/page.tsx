"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/link";
import Image from "next/image";
import { constants } from "@/lib/constants";

export default function RegisterPage() {
    const [id, setId] = useState("");
    const [name, setName] = useState("");
    const [password, setPassword] = useState("");
    const [passwordTwice, setPasswordTwice] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (!id) {
                setError("ID 为必填项");
                return;
            }
            else if (id.length < constants.limits.account.id.min) {
                setError("ID 过短");
                return;
            }
            else if (!constants.format.account.id.test(id)) {
                setError("ID 含非法字符");
                return;
            }

            if (!name) {
                setError("用户名为必填项");
                return;
            }
            else if (name.length < constants.limits.account.name.min) {
                setError("用户名过短");
                return;
            }

            if (password.length < constants.limits.account.password.min) {
                setError("密码过短");
                return;
            }
            else if (password !== passwordTwice) {
                setError("两次输入的密码不同");
                return;
            }

            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ id, name, password }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            router.push(`/account/${data.id}`);
            router.refresh();
        } catch {
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="max-w-sm mx-auto my-10 px-10 py-5 bg-white rounded shadow flex flex-col items-center">
            <Image src="/icon.png" alt="" loading="eager" width={100} height={100} />
            <h2 className="text-2xl font-mono font-bold my-6">注册账号</h2>
            <form onSubmit={handleSubmit} className="w-full space-y-3">
                <input
                    type="text"
                    value={id}
                    onChange={(e) => setId(e.target.value)}
                    placeholder="ID（两位新学号）"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                    maxLength={constants.limits.account.id.max}
                />
                <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="用户名"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                    maxLength={constants.limits.account.name.max}
                />
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="密码"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                    maxLength={constants.limits.account.password.max}
                />
                <input
                    type="password"
                    value={passwordTwice}
                    onChange={(e) => setPasswordTwice(e.target.value)}
                    placeholder="再次输入密码"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                    maxLength={constants.limits.account.password.max}
                />
                {error && <p className="w-full text-red-500">{error}</p>}
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#3498DB] border border-[#3498DB] text-white py-1 rounded-xs hover:opacity-90 active:brightness-80 disabled:opacity-65 cursor-pointer"
                >
                    注册
                </button>
            </form>
            <div className="mt-4">已有账号？<Link href="/auth/login" className="link">立即登录</Link></div>
        </div>
    );
}