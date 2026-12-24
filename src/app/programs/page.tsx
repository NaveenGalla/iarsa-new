import { pageMetadata } from "@/shared/seo";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Weekly } from "./Weekly";
export const metadata = pageMetadata("/programs");
export default function Classes() {
  return (
    <div className="page">
      <section className="wrap schedule">
        <div className="lineTitle">
          <h1>Class schedule.</h1>
          <Link className="textLink" href="/contact#visit">
            <MapPin size={16} />
            Shivaji Park · MVP Colony
          </Link>
        </div>
        <Weekly />
        <Link className="textLink" href="/contact?program=Slalom">
          Ask about slalom availability <ArrowUpRight />
        </Link>
      </section>
    </div>
  );
}
