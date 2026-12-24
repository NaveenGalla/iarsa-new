import { pageMetadata } from "@/shared/seo";
import { Contact } from "@/components/sections/Contact";
export const metadata = pageMetadata("/contact");
export default function Page() {
  return (
    <div className="page">
      <Contact />
    </div>
  );
}
