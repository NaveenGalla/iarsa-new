import type { NextConfig } from "next";
import { basePath } from "./src/shared/site-url";

const nextConfig: NextConfig = {
  output: "export",
  devIndicators: false,
  basePath,
  assetPrefix: basePath,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
