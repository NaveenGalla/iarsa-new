import { pageMetadata } from "@/shared/seo";
import { Suspense } from "react";
import Games from "./games";

export const metadata = pageMetadata("/games");

export default function Page() {
  return (
    <div className="page arcadePageWrap">
      <Suspense>
        <Games />
      </Suspense>
    </div>
  );
}
