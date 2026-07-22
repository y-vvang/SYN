import { cookies } from "next/headers";
import { verifyToken, COOKIE_NAME, type AuthPayload } from "@/lib/auth/jwt";

export async function getCurrentAccount(): Promise<AuthPayload | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifyToken(token);
}