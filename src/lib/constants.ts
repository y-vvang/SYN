/**
 * Loads a server-side environment variable for use in the Next.js
 * project's `constants` object.
 *
 * Must be called lazily from a property getter so the variable is only
 * resolved (and validated) at access time, and always on the server.
 *
 * Resolution order:
 * - In production (`NODE_ENV === "production"`), reads `mainKey`.
 * - Otherwise, reads `devKey` if provided, falling back to `mainKey`.
 * - If the resolved key is unset, uses `fallbackValue`.
 *
 * Safety behavior:
 * - Throws immediately when invoked on the client, since server-side env
 *   vars are not available in the browser bundle.
 * - If no value can be resolved, sets `process.exitCode = 1` and throws,
 *   so missing configuration fails loudly at runtime.
 *
 * Do NOT use this for `NEXT_PUBLIC_*` variables — those are inlined into
 * the client bundle at build time and should be read directly.
 *
 * @param mainKey - The environment variable name to read in production.
 * @param devKey - Optional alternative variable name to read outside of
 *   production (e.g. a local development override). Defaults to `mainKey`.
 * @param fallbackValue - Optional value used when the resolved variable
 *   is not set.
 * @returns The resolved environment variable value.
 * @throws {Error} `ERR_ENV_VAR_USED_IN_CLIENT` if called on the client.
 * @throws {Error} `ERR_ENV_VAR_MISSING: ${key}` if the variable is unset
 *   and no fallback value was provided.
 *
 * @example
 * export const constants = {
 *   get databaseUrl() {
 *     return requireEnv("DATABASE_URL", "LOCAL_DATABASE_URL");
 *   },
 *   get stripeKey() {
 *     return requireEnv("STRIPE_SECRET_KEY", undefined, "sk_test_local");
 *   },
 * };
*/
function requireEnv(mainKey: string, devKey?: string, fallbackValue?: string) {
    const key = process.env.NODE_ENV === "production" ? mainKey : (devKey ?? mainKey);
    if (typeof window !== "undefined") throw new Error(`ERR_ENV_VAR_USED_IN_CLIENT: ${key}`);
    const value = process.env[key] ?? fallbackValue;
    if (value === undefined) {
        process.exitCode = 1;
        throw new Error(`ERR_ENV_VAR_MISSING: ${key}`);
    };
    return value;
}

export const constants = {
    config: {
        app: {
            name: process.env.NEXT_PUBLIC_APP_NAME ?? "App",
            score: process.env.NEXT_PUBLIC_SCORE_NAME ?? "score",
            get register() { return !requireEnv("DISABLE_REGISTER", undefined, "") },
        },
        jwt: {
            get key() { return requireEnv("JWT_SECRET_KEY") },
            get expire() {
                const key = "JWT_EXPIRE_SECONDS";
                const data = Number(requireEnv(key, undefined, ""));
                if (data > 0) return data;
                process.exitCode = 1;
                throw new Error(`ERR_ENV_VAR_INVALID: ${key}`);
            },
        },
        database: {
            get url() { return requireEnv("TURSO_DATABASE_URL", "DEV_DATABASE_URL") },
            get token() { return requireEnv("TURSO_AUTH_TOKEN", undefined, "") || undefined }
        }
    },
    limits: {
        news: {
            title: { min: 1, max: 20 },
            content: { bytesmin: 0, bytesmax: 1048576 },
        },
        link: {
            tag: { min: 0, max: 10 },
            label: { min: 1, max: 15 },
            href: { min: 0, max: 200 },
        },
        account: {
            id: { min: 1, max: 5 },
            name: { min: 2, max: 10 },
            password: { min: 0, max: 20 },
            tag: { min: 0, max: 10 },
            slogan: { min: 0, max: 50 },
        },
        contribution: {
            label: { min: 1, max: 20 },
        },
        discuss: {
            title: { min: 1, max: 30 },
            content: { bytesmin: 1, bytesmax: 10240 },
        },
        chat: {
            content: { min: 1, max: 500 },
        },
        resource: {
            title: { min: 1, max: 30 },
            tag: { min: 0, max: 10 },
            content: { bytesmin: 1, bytesmax: 1048576 },
            score: { min: 0, max: 7 }
        },
        party: {
            name: { min: 1, max: 30 },
            content: { bytesmin: 1, bytesmax: 1048576 },
        },
    },
    breakpoints: {
        nameColor: {
            grayBlue: 0,
            blueGreen: 20,
            greenOrange: 70,
            orangeRed: 130,
        },
    },
    pageSize: {
        news: 1,
        account: 10,
        discuss: 10,
        chat: 10,
        resource: 10,
        party: 10,
    },
    format: {
        N: /^\d+$/,
        account: {
            id: /^[A-Za-z0-9_-]+$/,
        },
    },
} as const;