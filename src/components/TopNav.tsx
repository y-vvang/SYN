"use client";

import { useContext } from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/link";
import { AccountContext } from "@/components/context/account";
import { Person } from "@/components/Icons";
import { constants } from "@/lib/constants";

const MAIN_PAGES = [
    { lable: "首页", href: "/" },
    { lable: "用户", href: "/account" },
    //{ lable: "资源", href: "/resource" },
    //{ lable: "活动", href: "/party" },
    { lable: "讨论", href: "/discuss" },
    { lable: "聊天", href: "/chat" }
] as const;

export default function TopNav() {
    const pathname = usePathname();
    const [currentAccount] = useContext(AccountContext);

    return (
        <nav className="sticky top-0 z-10 p-2 h-[3rem] border-b bg-default">
            <div className="h-full flex flex-row justify-between items-center">
                <div className="flex-shrink min-w-0 flex flex-row items-center text-md sm:text-lg md:text-xl lg:text-2xl font-mono font-bold break-keep">
                    <Link href="/" className="flex-shrink min-w-0 truncate">{constants.config.app.name}</Link> |
                    <div className="flex flex-row space-x-1">
                        {MAIN_PAGES.map((page) => {
                            return (
                                <Link
                                    key={page.href}
                                    href={page.href}
                                    className={`bg-white hover:bg-[#EEEEEE] active:bg-[#DDDDDD] ${(page.href === "/" ? pathname === "/" : pathname.startsWith(page.href)) ? "border-b" : ""} px-1`}
                                >
                                    {page.lable}
                                </Link>
                            );
                        })}
                    </div>
                </div>
                <div className="font-mono font-bold">
                    <Link className="inline-block hover:bg-[#EEEEEE] active:bg-[#DDDDDD] text-[#404040] text-2xl" href={currentAccount ? `/account/${currentAccount.id}` : "/auth/login"}><Person /></Link>
                </div>
            </div>
        </nav>
    );
}