const deployedSite = new URL(
  process.env.NEXT_PUBLIC_SITE_URL || "https://naveengalla.github.io/iarsa-new/",
);
const deployedPath = deployedSite.pathname.replace(/\/+$/, "");

export const basePath = process.env.NODE_ENV === "production" ? deployedPath : "";

export function siteUrl(path: `/${string}`): string {
  return `${deployedSite.origin}${deployedPath}${path}`;
}
