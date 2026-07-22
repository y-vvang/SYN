"use client";

import { useState, useEffect, useMemo, useContext, createContext } from "react";
import { usePathname } from "next/navigation";
import type { SelectAccount } from "@/lib/db/schema";

export const AccountAllContext = createContext<[Omit<SelectAccount, "passwordHashed">[] | null, VoidFunction]>([null, () => { }]);

export function AccountAllProvider({ children }: { children: Readonly<React.ReactNode> }) {
    const pathname = usePathname();
    const [trigger, setTrigger] = useState<number>(0);
    const [accountAll, setAccountAll] = useState<Omit<SelectAccount, "passwordHashed">[] | null>(null);

    useEffect(() => {
        (async () => {
            const response = await fetch("/api/data/accountAll", {
                method: "GET",
                credentials: "same-origin"
            });
            if (!response.ok) return;
            const accountList = await response.json();
            setAccountAll(accountList);
        })();
    }, [pathname, trigger]);

    return (
        <AccountAllContext.Provider value={useMemo(() => [accountAll, () => setTrigger((trigger) => (trigger + 1) % 2)], [accountAll])}>
            {children}
        </AccountAllContext.Provider>
    );
}

export const AccountContext = createContext<[Omit<SelectAccount, "passwordHashed"> | null, VoidFunction]>([null, () => { }]);

export function AccountProvider({ children }: { children: Readonly<React.ReactNode> }) {
    const pathname = usePathname();
    const [accountAll] = useContext(AccountAllContext);
    const [trigger, setTrigger] = useState<number>(0);
    const [currentAccount, setCurrentAccount] = useState<Omit<SelectAccount, "passwordHashed"> | null>(null);

    useEffect(() => {
        (async () => {
            const response = await fetch("/api/auth/me", {
                method: "GET",
                credentials: "same-origin"
            });
            if (!response.ok) setCurrentAccount(null);
            const payload = await response.json();
            setCurrentAccount(accountAll?.find((account) => account.id === payload.id) ?? null);
        })();
    }, [accountAll, pathname, trigger]);

    return (
        <AccountContext.Provider value={useMemo(() => [currentAccount, () => setTrigger((trigger) => (trigger + 1) % 2)], [currentAccount])}>
            {children}
        </AccountContext.Provider>
    );
}