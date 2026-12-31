"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function NewTicketBell({
  count,
  href,
  label,
}: {
  count: number;
  href: string;
  label: string;
}) {
  const [current, setCurrent] = useState(count);
  useEffect(() => {
    function update(event: Event) {
      if (event instanceof CustomEvent && typeof event.detail === "number") {
        setCurrent(event.detail);
      }
    }
    window.addEventListener("ticket-new-count", update);
    return () => window.removeEventListener("ticket-new-count", update);
  }, []);
  return (
    <Link
      className="bell"
      href={href}
      aria-label={label}
      style={{ textDecoration: "none" }}
    >
      🔔
      {current > 0 && (
        <span className="notification-count" style={{ display: "grid" }}>
          {current}
        </span>
      )}
    </Link>
  );
}
