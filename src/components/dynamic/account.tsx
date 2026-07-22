"use client";

import { Fragment, useContext } from "react";
import Link from "@/components/link";
import { SelectAccount } from "@/lib/db/schema";
import { AccountContext } from "@/components/context/account";

export function ModifyEntrance({ id, icon, label, showAuthorized, showAdmin, actionKey, Action }: {
    id: string,
    icon: React.ReactNode,
    label: string,
    actionKey: string,
    showAuthorized: boolean,
    showAdmin: boolean,
    Action: React.ComponentType<Pick<SelectAccount, "id">>
}) {
    const [currentAccount] = useContext(AccountContext);

    return (
        <Fragment>
            {currentAccount && ((showAuthorized && currentAccount.id === id || showAdmin && currentAccount.admin) &&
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

export function LogoutEntrance({ id }: { id: string }) {
    const [currentAccount] = useContext(AccountContext);

    return (
        <Fragment>
            {currentAccount && (currentAccount.id === id &&
                <Link className="link" href={`/auth/logout`}>
                    退出登录
                </Link>
            )}
        </Fragment>
    );
}