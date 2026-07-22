"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "@/components/link";
import Image from "next/image";
import { constants } from "@/lib/constants";

export default function LoginPage() {
    const [id, setId] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get("callbackUrl") || "/";

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (!id) {
                setError("ID 为必填项");
                return;
            }

            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ id, password }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            router.push(callbackUrl);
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
            <h2 className="text-2xl font-mono font-bold my-6">登录账号</h2>
            <form onSubmit={handleSubmit} className="w-full space-y-3">
                <input
                    type="text"
                    value={id}
                    onChange={(e) => setId(e.target.value)}
                    placeholder="ID"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                    maxLength={constants.limits.account.id.max}
                />
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="密码"
                    className="w-full px-4 py-1 border border-[#BFBFBF] rounded-xs"
                    maxLength={constants.limits.account.password.max}
                />
                {error && <p className="w-full text-red-500">{error}</p>}
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#3498DB] border border-[#3498DB] text-white py-1 rounded-xs hover:opacity-90 active:brightness-80 disabled:opacity-65 cursor-pointer"
                >
                    登录
                </button>
            </form>
            <div className="mt-4">还没有账号？<Link href="/auth/register" className="link">立即注册</Link></div>
        </div>
    );
}