import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export", // plain files, so any static host can serve them
  trailingSlash: true,
  devIndicators: false,
  experimental: { globalNotFound: true },
};
export default config;
