import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccount } from "@/lib/auth";
import { COOKIE_NAME } from "@/lib/auth/jwt";

const PROTECTED_PREFIXES = ["/account/", "/discuss/", "/chat", "/contribution"];
const AUTH_PAGES = ["/auth/login", "/auth/register"];

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const token = request.cookies.get(COOKIE_NAME)?.value;

    let isAuthenticated = false;
    if (token) {
        const payload = await getCurrentAccount();
        if (payload) {
            isAuthenticated = true;
        }
    }

    const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
    const isAuthPage = AUTH_PAGES.includes(pathname);

    if (isAuthenticated && isAuthPage) {
        return NextResponse.redirect(new URL("/", request.url));
    }

    if (!isAuthenticated && isProtected) {
        const loginUrl = new URL("/auth/login", request.url);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(loginUrl);
    }

    if (!isAuthenticated && token) {
        const response = NextResponse.next();
        response.cookies.delete(COOKIE_NAME);
        return response;
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|icon.png).*)"],
};