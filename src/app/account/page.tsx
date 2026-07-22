import type { Metadata } from "next";
import AccountListDisplay from "@/components/interactive/AccountListDisplay";

export const dynamic = "force-static";

export const metadata: Metadata = {
    title: "用户列表"
};

export default async function AccountPage() {
    return (
        <AccountListDisplay />
    );
}