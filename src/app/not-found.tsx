import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import "./not-found.css";

export const metadata: Metadata = { title: "Page not found | IARSA" };

export default function NotFound() {
  return (
    <div className="page">
      <section className="wrap notFound">
        <span className="kicker">
          <i />
          Error 404
        </span>
        <h1>Page not found.</h1>
        <p>
          This page may have moved, or the link may be wrong. Try one of these
          instead.
        </p>
        <div className="notFoundLinks">
          <Link className="btn" href="/programs">
            See classes <ArrowUpRight />
          </Link>
          <Link className="textLink" href="/contact">
            Contact us <ArrowRight />
          </Link>
          <Link className="textLink" href="/">
            Go to homepage <ArrowRight />
          </Link>
        </div>
      </section>
    </div>
  );
}
