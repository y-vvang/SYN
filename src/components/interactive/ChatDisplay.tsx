"use client";

import { useState, useEffect, useCallback, useRef, useContext, Fragment } from "react";
import { AccountContext, AccountAllContext } from "@/components/context/account";
import type { InsertChat, SelectChat, SelectDiscuss, SelectResource } from "@/lib/db/schema";
import { getPreferMarkdown, setPreferMarkdown } from "@/lib/storage";
import AccountDisplay from "@/components/AccountDisplay";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import TimeDisplay from "@/components/TimeDisplay";
import { Cross, Trashcan, Chain, HookLeftArrow, Pin, Markdown, BarUpArrow, BarDownArrow, DownArrow } from "@/components/Icons";
import { constants } from "@/lib/constants";

export function ChatDisplay({ resource, discuss }: {
    resource?: Readonly<SelectResource>;
    discuss?: Readonly<SelectDiscuss>;
}) {
    const [currentAccount] = useContext(AccountContext);
    const [accountAll] = useContext(AccountAllContext);

    const [isGlobal, setIsGlobal] = useState(true);
    const [content, setContent] = useState("");
    const [messageRefer, setMessageRefer] = useState<SelectChat | null>(null);

    const [totalChat, setTotalChat] = useState<(SelectChat & { refer?: SelectChat | null })[]>([]);
    const [pinChatList, setPinChatList] = useState<(SelectChat & { refer?: SelectChat | null })[]>([]);
    const [hasEarlier, setHasEarlier] = useState(true);
    const [sender, setSender] = useState<string | null>(null);

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [pause, setPause] = useState(false);
    const [scrollId, setScrollId] = useState<number | null>(null);
    const savedChatList = useRef<Map<number, HTMLDivElement>>(new Map());
    const init = useRef(true);

    const handleReset = () => {
        setError("");
        setLoading(true);

        setContent("");
        setMessageRefer(null);
    }

    const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (content.length < constants.limits.chat.content.min) {
                setError("消息过短");
                return;
            }

            const insertChat: Omit<InsertChat, "id" | "timestamp"> = { sender: currentAccount!.id, content, markdown: getPreferMarkdown() };
            if (isGlobal) {
                if (discuss !== undefined) {
                    insertChat.discuss = discuss.id;
                }
                if (resource !== undefined) {
                    insertChat.resource = resource.id;
                }
            }
            else {
                if (sender === null) {
                    setError("请填写接收者");
                    return;
                }
                else {
                    insertChat.receiver = sender;
                }
            }
            if (messageRefer !== null) {
                insertChat.reply = messageRefer.id;
            }

            const res = await fetch("/api/security/modifyChat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ mode: "insert", ...insertChat }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            setContent("");
            setMessageRefer(null);
        } catch {
            setError("网络错误");
        }
    };

    function generateHandleDelete(id: number): React.SubmitEventHandler<HTMLFormElement> {
        return async (e) => {
            e.preventDefault();
            setError("");
            setLoading(true);

            try {
                const response = await fetch(`/api/security/modifyChat`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "same-origin",
                    body: JSON.stringify({ mode: "delete", id }),
                });
                const data = await response.json();
                if (!response.ok) {
                    setError(data.error ?? "Internal Error");
                    return;
                }

                (e.target.closest("[popover]") as HTMLElement).hidePopover();
                setTotalChat(totalChat.filter((chat) => chat.id !== data.id));
            } catch {
                setError("网络错误");
            } finally {
                setLoading(false);
            }
        };
    }

    function generateHandlePin(id: number, pin: boolean): React.MouseEventHandler<HTMLButtonElement> {
        return async (e) => {
            e.preventDefault();
            setError("");
            setLoading(true);

            try {
                const response = await fetch(`/api/security/modifyChat`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "same-origin",
                    body: JSON.stringify({ mode: "update", id, pin }),
                });
                const data = await response.json();
                if (!response.ok) {
                    setError(data.error ?? "Internal Error");
                    return;
                }

                setTotalChat(totalChat.map((chat) => {
                    if (chat.id === data.id) {
                        chat.pin = pin;
                    }
                    return chat;
                }));
                const chatData = totalChat.find((chat) => chat.id === id);
                if (chatData) {
                    chatData.pin = pin;
                    if (chatData.pin) {
                        setPinChatList(pinChatList.concat([chatData]).toSorted((a, b) => a.id < b.id ? (a.id > b.id ? 1 : 0) : -1));
                    }
                    else {
                        setPinChatList(pinChatList.filter((chat) => chat.id !== id));
                    }
                }
            } catch {
                setError("网络错误");
            } finally {
                setLoading(false);
            }
        };
    }

    const getChat = useCallback(async ({ reverse, clear = false }: { reverse: boolean, clear?: boolean }) => {
        if (!currentAccount) return;

        try {
            let thread: string = "null";
            if (isGlobal) {
                if (discuss !== undefined) {
                    thread = discuss.id.toString();
                }
                else if (resource !== undefined) {
                    thread = `~${resource.id}`;
                }
            }
            else {
                if (sender === null) {
                    thread = currentAccount ? `.${currentAccount.id}` : "null";
                }
                else {
                    thread = currentAccount ? (currentAccount.id < sender ? `${currentAccount.id},${sender}` : `${sender},${currentAccount.id}`) : "null";
                }
            }

            const response = await fetch(`/api/data/chat/${thread}/${reverse}/${(!clear && totalChat.length) ? totalChat.at(reverse ? 0 : -1)!.id : "null"}`, {
                method: "GET",
                credentials: "same-origin"
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error ?? "Internal Error");
                return;
            }

            if (clear) {
                if (!(!isGlobal && sender === null)) {
                    const pinResponse = await fetch(`/api/data/chat/${thread}/${reverse}/pin`, {
                        method: "GET",
                        credentials: "same-origin"
                    });
                    const pinData = await pinResponse.json();
                    if (!pinResponse.ok) {
                        setError(data.error ?? "Internal Error");
                        return;
                    }
                    setPinChatList(pinData);
                } else {
                    setPinChatList([]);
                }
                setTotalChat(data);
                setHasEarlier(true);
                init.current = false;
            }
            else {
                if (!reverse && !data.length) setHasEarlier(false);
                setTotalChat(reverse ? data.concat(totalChat) : totalChat.concat(data));
            }
        } catch (e) {
            console.error(e);
            setError("网络错误");
        } finally {
            setLoading(false);
        }
    }, [totalChat, discuss, resource, sender, isGlobal, currentAccount]);

    const savedGetChat = useRef(getChat);

    useEffect(() => {
        savedGetChat.current = getChat;
    }, [getChat]);

    useEffect(() => {
        if (scrollId !== null) {
            if ((totalChat.at(-1)?.id ?? 0) > scrollId) {
                (() => savedGetChat.current({ reverse: false }))();
            }
            else {
                const timer = setTimeout(() => {
                    savedChatList.current.get(scrollId)?.scrollIntoView({ behavior: "smooth", block: "center" });
                    setScrollId(null);
                }, 0);

                return () => clearTimeout(timer);
            }
        }
    }, [scrollId, totalChat]);

    useEffect(() => {
        if (!pause) {
            const intervalId = setInterval(() => {
                savedGetChat.current({ clear: init.current, reverse: true });
            }, 3000);
            return () => clearInterval(intervalId);
        }
    }, [pause]);

    useEffect(() => {
        const handlePause = () => setPause(document.hidden);
        document.addEventListener("visibilitychange", handlePause);
        return () => document.removeEventListener("visibilitychange", handlePause);
    }, []);

    return (
        <Fragment>
            {currentAccount && (accountAll ?
                <div className="p-3">
                    {!discuss?.lock && 
                        <div className="bg-[#FFFFFFB3] w-full p-4">
                            <form onSubmit={handleSubmit} className="w-full space-y-3">
                                <textarea
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    placeholder=""
                                    className="w-full h-[5lh] px-[.5rem] py-[.5lh] border border-[#BFBFBF] rounded-xs font-mono"
                                    maxLength={constants.limits.chat.content.max}
                                />
                                <div className="w-full flex flex-row justify-between items-center space-x-2 font-mono">
                                    <label className="flex flex-row items-center">
                                        <input
                                            ref={(el) => {
                                                if (el) el.checked = getPreferMarkdown();
                                            }}
                                            type="checkbox"
                                            onChange={(e) => setPreferMarkdown(e.currentTarget.checked)}
                                            className="mx-1"
                                        />
                                        <Markdown />
                                    </label>
                                    <div>{content.length} / {constants.limits.chat.content.max} 字</div>
                                </div>
                                {messageRefer &&
                                    <div className="mx-1 border border-[#BFBFBF] opacity-50 hover:opacity-100 pointer-coarse:opacity-100">
                                        <div className="flex flex-row justify-between items-center bg-[#F8F8F8] px-4 py-3 space-x-3 text-xs text-[#999999]">
                                            <AccountDisplay id={messageRefer.sender} />
                                            <div className="flex-shrink min-w-0 flex flex-row items-center">
                                                <span className="text-[#000000] truncate">
                                                    {messageRefer.content}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setScrollId(messageRefer.id)}
                                                    title="定位聊天"
                                                    className="link mx-1"
                                                    disabled={loading}
                                                >
                                                    <Chain />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="link"
                                                    onClick={() => setMessageRefer(null)}
                                                    disabled={loading}
                                                >
                                                    <Cross />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                }
                                <div className="sm:flex sm:flex-row justify-between items-center space-x-2">
                                    <div className="flex-shrink min-w-0 font-mono leading-[1.5]">
                                        {(!resource && !discuss) &&
                                            <div className="flex flex-row space-x-1">
                                                <div className="p-1">
                                                    <select
                                                        value={isGlobal ? "discuss" : "message"}
                                                        onChange={(e) => {
                                                            setIsGlobal(e.target.value === "discuss");
                                                            setSender(null);
                                                            init.current = true;
                                                            handleReset();
                                                        }}
                                                        className="p-1 btn"
                                                    >
                                                        <option value="discuss">公聊</option>
                                                        <option value="message">私信</option>
                                                    </select>
                                                </div>
                                                {!isGlobal &&
                                                    <div className="flex-shrink flex-basis-0 min-w-0 flex flex-row p-1 space-x-1 relative border border-[#BFBFBF] rounded-xs">
                                                        {sender !== null ? "@" : "\u200B"}
                                                        <input
                                                            value={sender ?? ""}
                                                            type="text"
                                                            onChange={(e) => {
                                                                if (constants.format.account.id.test(e.target.value)) {
                                                                    setSender(e.target.value);
                                                                }
                                                                else if (e.target.value === "") {
                                                                    setSender(null);
                                                                }
                                                                init.current = true;
                                                                handleReset();
                                                            }}
                                                            placeholder="接收所有私信"
                                                            className="flex-shrink min-w-0"
                                                            maxLength={constants.limits.account.id.max}
                                                        />
                                                        {sender !== null &&
                                                            <span className="text-xs">
                                                                <AccountDisplay id={sender} />
                                                            </span>
                                                        }
                                                        <select
                                                            value={sender ?? ""}
                                                            onChange={(e) => {
                                                                setSender(e.target.value === "" ? null : e.target.value);
                                                                init.current = true;
                                                            }}
                                                            className="w-[1em] opacity-0 cursor-pointer"
                                                        >
                                                            <option value=""></option>
                                                            {accountAll.map((account) => {
                                                                return (
                                                                    <option
                                                                        key={account.id}
                                                                        value={account.id}
                                                                        className="text-[#000000]"
                                                                    >
                                                                        {account.name}
                                                                    </option>
                                                                );
                                                            })}
                                                        </select>
                                                        <span className="absolute right-1 pointer-events-none">
                                                            <DownArrow />
                                                        </span>
                                                    </div>
                                                }
                                            </div>
                                        }
                                    </div>
                                    <div className="inline-flex flex-row justify-between items-center space-x-2 m-1">
                                        <button
                                            type="button"
                                            onClick={handleReset}
                                            disabled={loading}
                                            className="bg-[#DD514C] text-white py-1 px-3 rounded-sm hover:opacity-90 active:brightness-80 disabled:opacity-65 cursor-pointer"
                                        >
                                            清空
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="bg-[#3498DB] text-white py-1 px-3 rounded-sm hover:opacity-90 active:brightness-80 disabled:opacity-65 cursor-pointer"
                                        >
                                            发送
                                        </button>
                                    </div>
                                </div>
                            </form>
                            {error && <p className="w-full text-red-500">{error}</p>}
                        </div>
                    }
                    <div className="space-y-3 p-5" >
                        {pinChatList.map((chat) => {
                            return (
                                <div key={chat.id}>
                                    <div className="border border-[#BFBFBF] opacity-50 hover:opacity-100 pointer-coarse:opacity-100">
                                        <div className="flex flex-row justify-between items-center bg-[#F8F8F8] px-4 py-3 space-x-3 text-xs">
                                            <AccountDisplay id={chat.sender} />
                                            <div className="flex-shrink min-w-0 flex flex-row items-center space-x-1">
                                                <span className="truncate">
                                                    {chat.content}
                                                </span>
                                                <div className="flex flex-row space-x-1">
                                                    <Pin />
                                                    <button
                                                        onClick={() => setScrollId(chat.id)}
                                                        title="定位聊天"
                                                        disabled={loading}
                                                        className="link"
                                                    >
                                                        <Chain />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        {totalChat.map((chat) => {
                            return (
                                <div
                                    key={chat.id}
                                    ref={(el) => {
                                        if (el) {
                                            savedChatList.current.set(chat.id, el);
                                        } else {
                                            savedChatList.current.delete(chat.id);
                                        }
                                    }} 
                                >
                                    <div className="border border-[#0E90D2]">
                                        <div className={`flex justify-between items-center  ${(isGlobal || sender !== null) && currentAccount.id === chat.sender ? "flex-row-reverse before:border-t before:border-r before:right-0 before:translate-x-[calc(50%+1px)]" : "flex-row before:border-b before:border-l before:left-0 before:-translate-x-[calc(50%+1px)]"} justify-between relative bg-[#F8F8F8] px-4 py-3 text-xs text-[#999999] before:w-3 before:h-3 before:rotate-45 before:bg-inherit before:absolute before:border-[#0E90D2] before:top-1/2 before:-translate-y-1/2`}>
                                            <div className={`flex flex-col space-y-1 ${(isGlobal || sender !== null) && currentAccount.id === chat.sender ? "items-end" : "items-start"}`}>
                                                <AccountDisplay className="text-sm" id={chat.sender} />
                                                <span className="text-xs font-mono font-semibold">
                                                    <TimeDisplay sqliteCurrentTimestamp={chat.timestamp} />
                                                </span>
                                            </div>
                                            <div className="space-x-1">
                                                {!discuss?.lock &&
                                                    <button
                                                        className="link"
                                                        onClick={() => setMessageRefer(chat)}
                                                        title="回复消息"
                                                        disabled={loading}
                                                    >
                                                        <HookLeftArrow />
                                                    </button>
                                                }
                                                {(currentAccount.admin || currentAccount.id === chat.sender) &&
                                                    <Fragment>
                                                        <button
                                                            className="link"
                                                            popoverTarget={`deleteChat-${chat.id}`}
                                                            title="删除消息"
                                                            disabled={loading}
                                                        >
                                                            <Trashcan />
                                                        </button>
                                                        <div id={`deleteChat-${chat.id}`} popover="auto" className="fixed left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 bg-white rounded shadow text-base font-normal">
                                                            <div className="max-w-sm mx-auto px-10 py-5 space-y-3 bg-white rounded shadow flex flex-col items-center text-base">
                                                                <h2 className="text-2xl font-mono font-bold break-all">删除消息</h2>
                                                                <form onSubmit={generateHandleDelete(chat.id)} className="w-full space-y-3">
                                                                    {error && <p className="w-full text-red-500">{error}</p>}
                                                                    <div className="flex flex-row justify-center items-center space-x-3">
                                                                        <button
                                                                            type="button"
                                                                            onClick={(e) => (e.currentTarget.closest("[popover]") as HTMLElement)?.hidePopover()}
                                                                            disabled={loading}
                                                                            className="inline-block flex-auto bg-[#BFBFBF] border border-[#BFBFBF] text-white py-1 rounded-xs hover:opacity-90 active:brightness-80 disabled:opacity-65 cursor-pointer text-sm"
                                                                        >
                                                                            取消
                                                                        </button>
                                                                        <button
                                                                            type="submit"
                                                                            disabled={loading}
                                                                            className="inline-block flex-auto bg-[#3498DB] border border-[#3498DB] text-white py-1 rounded-xs hover:opacity-90 active:brightness-80 disabled:opacity-65 cursor-pointer text-sm"
                                                                        >
                                                                            确定
                                                                        </button>
                                                                    </div>
                                                                </form>
                                                            </div>
                                                        </div>
                                                    </Fragment>
                                                }
                                                {((currentAccount.admin || currentAccount.id === discuss?.owner) && !(!isGlobal && sender === null)) &&
                                                    <button
                                                        onClick={chat.pin ? generateHandlePin(chat.id, false) : generateHandlePin(chat.id, true)}
                                                        disabled={loading}
                                                        title={chat.pin ? "取消置顶" : "置顶"}
                                                        className="link"
                                                    >
                                                        {chat.pin ? <BarDownArrow /> : <BarUpArrow />}
                                                    </button>
                                                }
                                            </div>
                                        </div>
                                        <div className="bg-[#FFFFFF] p-4">
                                            {chat.markdown ?
                                                <MarkdownRenderer className="inline-block">{chat.content}</MarkdownRenderer> :
                                                <div className="whitespace-pre-wrap break-all">{chat.content}</div>
                                            }
                                        </div>
                                    </div>
                                    {chat.refer !== undefined &&
                                        <div className="mx-1 border border-[#BFBFBF] opacity-50 hover:opacity-100 pointer-coarse:opacity-100">
                                            <div className="flex flex-row justify-between items-center bg-[#F8F8F8] px-4 py-3 space-x-3 text-xs text-[#999999]">
                                                {chat.refer !== null ?
                                                    <Fragment>
                                                        <AccountDisplay id={chat.refer.sender} />
                                                        <div className="flex-shrink min-w-0 flex flex-row items-center">
                                                            <span className="text-[#000000] truncate">
                                                                {chat.refer.content}
                                                            </span>
                                                            <button
                                                                onClick={() => setScrollId(chat.refer?.id ?? null)}
                                                                title="定位聊天"
                                                                disabled={loading}
                                                                className="link mx-1"
                                                            >
                                                                <Chain />
                                                            </button>
                                                        </div>
                                                    </Fragment> : "消息不存在"
                                                }
                                            </div>
                                        </div>
                                    }
                                </div>
                            );
                        })}
                        <div className="text-sm text-center text-[#BBBBBB] hover:text-[#333333]">
                            {loading ? "加载中..." : (totalChat.length ? (hasEarlier ? <button onClick={() => savedGetChat.current({ reverse: false })} disabled={loading}>加载更多</button> : "没有更多了") : "暂无消息")}
                        </div>
                    </div>
                </div> : <div className="text-center text-red-500">Internal Error</div>
            )}
        </Fragment>
    );
}
