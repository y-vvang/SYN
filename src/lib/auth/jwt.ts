import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { constants } from "@/lib/constants";

const SECRET = new TextEncoder().encode(constants.config.jwt.key);

export interface AuthPayload extends JWTPayload {
    id: string
};

export async function signToken(payload: Omit<AuthPayload, keyof JWTPayload>): Promise<string> {
    return new SignJWT({ ...payload })
        .setProtectedHeader({ alg: "HS256", typ: "JWT" })
        .setIssuedAt()
        .setIssuer("app")
        .setAudience("app")
        .setExpirationTime(`${constants.config.jwt.expire}s`)
        .sign(SECRET);
}

export async function verifyToken(token: string): Promise<AuthPayload | null> {
    try {
        const { payload } = await jwtVerify(token, SECRET, {
            issuer: "app",
            audience: "app",
        });
        return payload as AuthPayload;
    } catch {
        return null;
    }
}

export const COOKIE_NAME = "auth-token";