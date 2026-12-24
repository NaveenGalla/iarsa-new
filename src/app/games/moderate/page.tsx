import type { Metadata } from "next";
import Moderate from "./Moderate";

// Left out of src/shared/seo.ts on purpose, so it is not in the sitemap.
export const metadata: Metadata = {
  title: "Arcade moderation",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <div className="page arcadePageWrap">
      <Moderate />
    </div>
  );
}
