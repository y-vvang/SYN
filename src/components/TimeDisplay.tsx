"use client";

import { useSyncExternalStore } from "react";

export default function TimeDisplay({ sqliteCurrentTimestamp }: { sqliteCurrentTimestamp: string }) {
    const iso = sqliteCurrentTimestamp.replace(" ", "T") + "Z";
    
    const timeString = useSyncExternalStore(
        () => () => { },
        () => new Date(iso).toLocaleString(),
        () => iso,
    );

    return timeString;
}
