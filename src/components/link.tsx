"use client";

import { AnchorHTMLAttributes, useState } from "react";
import NextLink, { LinkProps } from "next/link";

export default function Link({ prefetch, children, ...props }: { prefetch?: boolean, children: React.ReactNode } &
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & LinkProps
) {
    const [active, setActive] = useState(false);

    return (
        <NextLink
            prefetch={prefetch ?? active}
            onMouseEnter={() => setActive(true)}
            onMouseLeave={() => setActive(false)}
            {...props}
        >
            {children}
        </NextLink>
    );
}
