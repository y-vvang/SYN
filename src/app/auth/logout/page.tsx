"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LogoutPage() {
    const router = useRouter();

    useEffect(() => {
        (async () => {
            await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "same-origin"
            });

            router.push("/");
            router.refresh();
        })();
    });
}