import type { Metadata } from "next";
import { ClientLayout } from "@/components/ClientLayout";
import { constants } from "@/lib/constants";
import "./globals.css";

export const metadata: Metadata = {
    title: {
        default: constants.config.app.name,
        template: `%s | ${constants.config.app.name}`,
    }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <ClientLayout>{children}</ClientLayout>
    );
}