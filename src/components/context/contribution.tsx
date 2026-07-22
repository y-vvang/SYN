"use client";

import { useState, useEffect, useMemo, createContext } from "react";
import { usePathname } from "next/navigation";
import type { SelectContribution } from "@/lib/db/schema";

export const ContributionAllContext = createContext<[SelectContribution[] | null, VoidFunction]>([null, () => { }]);

export function ContributionAllProvider({ children }: { children: Readonly<React.ReactNode> }) {
    const pathname = usePathname();
    const [trigger, setTrigger] = useState<number>(0);
    const [contributionAll, setContributionAll] = useState<SelectContribution[] | null>(null);

    useEffect(() => {
        (async () => {
            const response = await fetch("/api/data/contributionAll", {
                method: "GET",
                credentials: "same-origin"
            });
            if (!response.ok) return;
            setContributionAll(await response.json());
        })();
    }, [pathname, trigger]);

    return (
        <ContributionAllContext.Provider value={useMemo(() => [contributionAll, () => setTrigger((trigger) => (trigger + 1) % 2)], [contributionAll])}>
            {children}
        </ContributionAllContext.Provider>
    );
}