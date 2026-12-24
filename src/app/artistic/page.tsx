import { pageMetadata } from "@/shared/seo";
import { StylePage } from "@/components/Styles";
import { Journey } from "@/components/Journey";
export const metadata = pageMetadata("/artistic");
export default function Page() {
  return (
    <>
      <StylePage index={0} />
      <Journey />
    </>
  );
}
