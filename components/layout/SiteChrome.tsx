"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export default function SiteChrome({
  header,
  navigation,
  footer,
  children,
}: {
  header: ReactNode;
  navigation: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="sticky top-0 z-40 w-full">
        {header}
        {navigation}
      </div>
      <div className="flex-1">{children}</div>
      {footer}
    </>
  );
}
