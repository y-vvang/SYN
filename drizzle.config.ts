import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";
import { constants } from "@/lib/constants";

config({ path: ".env.local" });

export default defineConfig({
    schema: "./src/lib/db/schema.ts",
    out: "./drizzle",
    dialect: "turso",
    dbCredentials: {
        url: constants.config.database.url,
        authToken: constants.config.database.token,
    },
});
