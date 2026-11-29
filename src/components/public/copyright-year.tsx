"use client";

import * as React from "react";

const emptySubscribe = () => () => {};
const getYearSnapshot = () => new Date().getFullYear();
const getServerYearSnapshot = () => null;

export function CopyrightYear({ siteTitle }: { siteTitle: string }) {
  const year = React.useSyncExternalStore(
    emptySubscribe,
    getYearSnapshot,
    getServerYearSnapshot
  );

  return (
    <p className="text-xs text-muted-foreground" suppressHydrationWarning>
      © {year ? `${year} ` : ""}
      {siteTitle}
    </p>
  );
}
