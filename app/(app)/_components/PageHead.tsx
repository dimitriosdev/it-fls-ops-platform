import Link from "next/link";
import type { ReactNode } from "react";
import TopbarTitle from "./TopbarTitle";

export default function PageHead({
  title,
  sub,
  back,
  action,
}: {
  title: ReactNode;
  sub?: ReactNode;
  back?: { href: string; label: string };
  action?: ReactNode;
}) {
  return (
    <>
      {back && (
        <Link className="backlink" href={back.href}>
          ← {back.label}
        </Link>
      )}
      <div className="pagehead no-title">
        <TopbarTitle title={title} sub={sub} />
        {action}
      </div>
    </>
  );
}
