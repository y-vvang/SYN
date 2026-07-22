"use client";

import { useState, useEffect, useRef, useContext, Fragment } from "react";
import { AccountAllContext } from "@/components/context/account";
import AccountDisplay from "@/components/AccountDisplay";
import { FillUpDownArrow, FillUpArrow, FillDownArrow } from "@/components/Icons";

export default function AccountListDisplay() {
    const [accountAll] = useContext(AccountAllContext);

    const [accountList, setAccountList] = useState(accountAll);
    const [order, setOrder] = useState<"id" | "name" | "score">("id");
    const [reversed, setReversed] = useState<boolean>(false);
    const savedAccountAll = useRef(accountAll);

    const COL_HEADS = [
        { name: "ID", value: "id" },
        { name: "用户名", value: "name" },
        { name: "zhua 值", value: "score" }
    ] as const;

    useEffect(() => {
        savedAccountAll.current = accountAll;
    }, [accountAll]);

    useEffect(() => {
        setAccountList(savedAccountAll.current?.toSorted((a, b) => a[order] > b[order] ? 1 : (a[order] === b[order] ? 0 : -1)) ?? null);
        if (reversed) setAccountList((list) => list?.toReversed() ?? null);
    }, [order, reversed, accountAll]);

    return (
        <Fragment>
            {accountList && <div className="table p-3 w-full">
                <div className="table-row font-bold">
                    {COL_HEADS.map((colHead) => {
                        return (
                            <span key={colHead.value} className="table-cell">
                                {colHead.name}
                                <button onClick={() => {
                                    if (order === colHead.value) {
                                        setReversed(!reversed);
                                    }
                                    else {
                                        setOrder(colHead.value);
                                        setReversed(false);
                                    }
                                }}
                                    className={`mx-1 cursor-pointer ${order === colHead.value ? "text-[#404040]" : "text-[#BFBFBF]"}`}
                                >
                                    {order === colHead.value ? (reversed ? <FillDownArrow /> : <FillUpArrow />) : <FillUpDownArrow />}
                                </button>
                            </span>
                        );
                    })}
                </div>
                {accountList.map((account) => {
                    return (
                        <div key={account.id} className="table-row hover:bg-[#FFFFFFB3]">
                            <span className="table-cell px-1 font-mono">@{account.id}</span>
                            <span className="table-cell px-1"><AccountDisplay link={true} tooltip={false} id={account.id} /></span>
                            <span className="table-cell px-1">{account.score}</span>
                        </div>
                    )
                })}
            </div>}
        </Fragment>
    );
}
