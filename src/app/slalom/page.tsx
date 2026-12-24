import { pageMetadata } from "@/shared/seo";
import { StylePage } from "@/components/Styles";
export const metadata = pageMetadata("/slalom");
export default function Page() {
  return <StylePage index={1} />;
}
