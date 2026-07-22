"use client";

import { Fragment, useContext } from "react";
import Link from "@/components/link";
import { AccountContext } from "@/components/context/account";
import { ContributionAllContext } from "@/components/context/contribution";
import type { SelectContribution, SelectContributionRecord } from "@/lib/db/schema";

export function ModifyEntrance({ id, icon, label, showAdmin, actionKey, Action }: {
    id: number,
    icon: React.ReactNode,
    label: string,
    actionKey: string,
    showAdmin: boolean,
    Action: React.ComponentType<Partial<SelectContribution>>
}) {
    const [currentAccount] = useContext(AccountContext);
    const [contributionAll] = useContext(ContributionAllContext);
    const contributionObject = contributionAll?.find((contributionObject) => contributionObject.id === id)
    return (
        <Fragment>
            {currentAccount && (showAdmin && currentAccount.admin &&
                <Fragment>
                    <button popoverTarget={actionKey} popoverTargetAction="show" className="link mx-1" title={label}>
                        {icon}
                    </button>
                    <div
                        id={actionKey}
                        onBeforeToggle={(e) => {
                            if (e.oldState === "closed") document.querySelectorAll("[popover]").forEach((el) => (el as HTMLElement).hidePopover());
                        }}
                        popover="manual"
                        className="fixed left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 bg-white rounded shadow"
                    >
                        <Action {...contributionObject} />
                    </div>
                </Fragment>
            )}
        </Fragment>
    );
}

export function ModifyRecordEntrance({ id, icon, label, showAdmin, actionKey, Action }: {
    id: number,
    icon: React.ReactNode,
    label: string,
    actionKey: string,
    showAdmin: boolean,
    Action: React.ComponentType<Pick<SelectContributionRecord, "id">>
}) {
    const [currentAccount] = useContext(AccountContext);

    return (
        <Fragment>
            {currentAccount && (showAdmin && currentAccount.admin &&
                <Fragment>
                    <button popoverTarget={actionKey} popoverTargetAction="show" className="link mx-1" title={label}>
                        {icon}
                    </button>
                    <div
                        id={actionKey}
                        onBeforeToggle={(e) => {
                            if (e.oldState === "closed") document.querySelectorAll("[popover]").forEach((el) => (el as HTMLElement).hidePopover());
                        }}
                        popover="manual"
                        className="fixed left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 bg-white rounded shadow"
                    >
                        <Action id={id} />
                    </div>
                </Fragment>
            )}
        </Fragment>
    );
}

export function CreateEntrance({ account, contribution, icon, label, showAdmin, actionKey, Action }: {
    account?: string,
    contribution?: number,
    icon: React.ReactNode,
    label: string,
    actionKey: string,
    showAdmin: boolean,
    Action: React.ComponentType<Partial<Pick<SelectContributionRecord, "account" | "contribution">>>
}) {
    const [currentAccount] = useContext(AccountContext);

    return (
        <Fragment>
            {currentAccount && (showAdmin && currentAccount.admin &&
                <Fragment>
                    <button popoverTarget={actionKey} popoverTargetAction="show" className="link mx-1" title={label}>
                        {icon}
                    </button>
                    <div
                        id={actionKey}
                        onBeforeToggle={(e) => {
                            if (e.oldState === "closed") document.querySelectorAll("[popover]").forEach((el) => (el as HTMLElement).hidePopover());
                        }}
                        popover="manual"
                        className="fixed left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 bg-white rounded shadow"
                    >
                        <Action account={account} contribution={contribution} />
                    </div>
                </Fragment>
            )}
        </Fragment>
    );
}

export function PageEntrance({ icon, label, newTab = false, showAdmin }: {
    icon: React.ReactNode
    label: string,
    newTab?: boolean,
    showAdmin: boolean
}) {
    const [currentAccount] = useContext(AccountContext);

    return (
        <Fragment>
            {currentAccount && (showAdmin && currentAccount.admin &&
                <Link href="/contribution" title={label} target={newTab ? "_blank" : "_self"} className="link mx-1">
                    {icon}
                </Link>
            )}
        </Fragment>
    );
}

export function Display({ id }: { id: number }) {
    const [contributionAll] = useContext(ContributionAllContext);

    if (!contributionAll) {
        return "Internal Error";
    }

    const contributionObject = contributionAll.filter((contribution) => contribution.id === id).at(0);

    return contributionObject ? `${contributionObject.label}：${contributionObject.score} 分` : "贡献不存在";
}
