import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    /* config options here */
    reactCompiler: true,
    experimental: {
        staleTimes: {
            static: 30,
            dynamic: 0
        }
    }
};

export default nextConfig;