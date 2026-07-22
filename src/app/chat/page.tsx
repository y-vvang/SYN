import type { Metadata } from "next";
import { ChatDisplay } from "@/components/interactive/ChatDisplay";

export const dynamic = "force-static";

export const metadata: Metadata = {
    title: "聊天"
};

export default async function ChatPage() {
    return (
        <ChatDisplay />
    );
}