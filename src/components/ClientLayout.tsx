"use client"

import { useEffect, Suspense } from "react";
import TopNav from "@/components/TopNav";
import { AccountProvider, AccountAllProvider } from "@/components/context/account";
import { ContributionAllProvider } from "@/components/context/contribution";

import "@oddbird/popover-polyfill";

export function ClientLayout({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        try {
            document.addEventListener("keydown", (e) => {
                if (e.key === "Tab") e.preventDefault();
            })
        } catch { }
    }, []);

    return (
        <AccountAllProvider><ContributionAllProvider><AccountProvider>
            <html className="overscroll-none">
                <body>
                    <TopNav />
                    <main>
                        <Suspense>
                            {children}
                        </Suspense>
                    </main>
                </body>
            </html>
        </AccountProvider></ContributionAllProvider></AccountAllProvider>
    );
}
