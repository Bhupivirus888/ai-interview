import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The floating dev badge sits on top of the interview status line.
  devIndicators: false,
  // Keep native/CommonJS parsers out of the server bundle.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist", "@napi-rs/canvas", "mammoth"],
};

export default nextConfig;
