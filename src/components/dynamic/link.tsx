"use client";

import { Fragment, useContext } from "react";
import { AccountContext } from "@/components/context/account";
import type { SelectLink } from "@/lib/db/schema";

export function ModifyEntrance({ id, icon, label, showAdmin, actionKey, Action }: {
    id: number,
    icon: React.ReactNode,
    label: string,
    actionKey: string,
    showAdmin: boolean,
    Action: React.ComponentType<Pick<SelectLink, "id">>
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

export function CreateEntrance({ icon, label, showAdmin, actionKey, Action }: {
    icon: React.ReactNode,
    label: string,
    actionKey: string,
    showAdmin: boolean,
    Action: React.ComponentType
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
                        <Action />
                    </div>
                </Fragment>
            )}
        </Fragment>
    );
}