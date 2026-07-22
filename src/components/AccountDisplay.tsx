"use client";

import { useState, useLayoutEffect, useRef, useContext } from "react";
import Link from "@/components/link";
import { AccountAllContext } from "@/components/context/account";
import { Clipboard } from "@/components/Icons";
import { constants } from "@/lib/constants";

export default function AccountDisplay({ id, link = false, newTab = false, tooltip = true, className }: { id: string, link?: boolean, newTab?: boolean, tooltip?: boolean, className?: string }) {
    const tooltipRef = useRef<HTMLDivElement>(null);
    const [tooltipOpen, setTooltipOpen] = useState(false);
    const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({ transform: "translateX(-50%)" });

    const [accountAll] = useContext(AccountAllContext);
    const account = accountAll?.find((account) => account.id === id) ?? null;

    useLayoutEffect(() => {
        if (tooltipOpen && tooltipRef.current && account) {
            const rect = tooltipRef.current.getBoundingClientRect();
            let offsetX = 0;

            if (rect.left < 1) {
                offsetX = 1 - rect.left;
            }
            else if (rect.right > document.documentElement.clientWidth - 1) {
                offsetX = (document.documentElement.clientWidth - 1) - rect.right;
            }

            if (offsetX !== 0) {
                setTooltipStyle({ transform: `translateX(calc(-50% + ${offsetX}px))` });
            } else {
                setTooltipStyle({ transform: "translateX(-50%)" });
            }
        } else {
            setTooltipStyle({ transform: "translateX(-50%)" });
        }
    }, [tooltipOpen, account]);

    if (!account) {
        return (
            <span className="leading-[1.5] font-normal font-sans">用户不存在</span>
        );
    }
    let nameClass: string;
    let tagClass: string;
    let tagContent: string | null = account.tag || null;
    if (account.banned) {
        tagContent = "封禁用户";
        nameClass = "text-[#AD8B00]";
        tagClass = "bg-[#AD8B00] border-[#8C7310] text-[#FFFFFF]";
    }
    else if (account.system || account.admin) {
        tagContent = account.system ? null : (account.tag || "管理员");
        nameClass = "text-[#9C3DCF]";
        tagClass = "bg-[#9C3DCF] border-[#8A3EB3] text-[#FFFFFF]";
    }
    else if (account.score >= constants.breakpoints.nameColor.orangeRed) {
        nameClass = "text-[#FE4C61]";
        tagClass = "bg-[#FE4C61] border-[#E94054] text-[#FFFFFF]";
    }
    else if (account.score >= constants.breakpoints.nameColor.greenOrange && account.score < constants.breakpoints.nameColor.orangeRed) {
        nameClass = "text-[#F39C11]";
        tagClass = "bg-[#F39C11] border-[#CA8920] text-[#FFFFFF]";
    }
    else if (account.score >= constants.breakpoints.nameColor.blueGreen && account.score < constants.breakpoints.nameColor.greenOrange) {
        nameClass = "text-[#53C41A]";
        tagClass = "bg-[#53C41A] border-[#50A127] text-[#FFFFFF]";
    }
    else if (account.score >= constants.breakpoints.nameColor.grayBlue && account.score < constants.breakpoints.nameColor.blueGreen) {
        nameClass = "text-[#3498DB]";
        tagClass = "bg-[#3498DB] border-[#3688BE] text-[#FFFFFF]";
    }
    else {
        nameClass = "text-[#BFBFBF]";
        tagClass = "bg-[#BFBFBF] border-[#ACACAC] text-[#111111]";
    }

    return (
        <span className={`inline-block relative whitespace-nowrap break-keep leading-[1.5] font-normal font-sans ${className ?? ""}`} onMouseEnter={tooltip ? () => setTooltipOpen(true) : undefined} onMouseLeave={tooltip ? () => setTooltipOpen(false) : undefined}>
            {link ?
                <Link href={`/account/${account.id}`} target={newTab ? "_blank" : "_self"} rel="noopener noreferrer">
                    <span className={`font-bold ${nameClass}`}>{account.name}</span>
                    {tagContent && <span className={`${tagContent ? "inline-block" : "hidden"} border rounded-xs font-normal text-[0.75em] ml-[0.125em] px-[0.25em] ${tagClass}`}>{tagContent}</span>}
                </Link> :
                <span className={`${tooltip ? "cursor-pointer" : ""}`}>
                    <span className={`font-bold ${nameClass}`}>{account.name}</span>
                    {tagContent && <span className={`${tagContent ? "inline-block" : "hidden"} border rounded-xs font-normal text-[0.75em] ml-[0.125em] px-[0.25em] ${tagClass}`}>{tagContent}</span>}
                </span>
            }
            {(tooltipOpen && account) &&
                <div ref={tooltipRef} style={tooltipStyle} className="flex flex-col absolute z-1 top-full left-1/2 max-w-[20em] min-w-[10em] w-max px-5 py-2 space-y-2 bg-[#FFFFFF] rounded-sm shadow-sm whitespace-normal break-normal wrap-anywhere">
                    <div className="space-x-1">
                        <AccountDisplay link={true} tooltip={false} id={account.id} />
                        <span className="inline-block font-mono font-semibold whitespace-nowrap break-keep text-[#BFBFBF]">
                            @{account.id}
                            <button className="link mx-1" title="复制 ID" popoverTarget={`copyAccountId-${account.id}`}><Clipboard /></button>
                            <div
                                id={`copyAccountId-${account.id}`}
                                popover="auto"
                                onBeforeToggle={async () => await navigator.clipboard.writeText(account.id.toString())}
                                className="fixed left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 bg-white rounded shadow"
                            >
                                <div className="max-w-sm mx-auto px-10 py-5 space-y-3 bg-white rounded shadow flex flex-col items-center text-base">
                                    <h2 className="text-lg font-mono font-bold break-all">已复制用户 ID</h2>
                                    <button
                                        onClick={(e) => ((e.target as HTMLElement).closest("[popover]") as HTMLElement)?.hidePopover()}
                                        className="w-full inline-block flex-auto bg-[#3498DB] border border-[#3498DB] text-white px-3 py-1 rounded-xs hover:opacity-90 active:brightness-80 disabled:opacity-65 cursor-pointer text-sm"
                                    >
                                        确定
                                    </button>
                                </div>
                            </div>
                        </span>
                    </div>
                    <hr />
                    <div className="text-[#505050] text-sm break-all">{account.slogan}</div>
                </div>
            }
        </span>
    );
}