import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root. Without this Next walks up looking for a lockfile
  // and can settle on a parent directory, which changes how files are traced.
  turbopack: {
    root: path.resolve(import.meta.dirname),
  },

  // sharp ships prebuilt native binaries. Bundling it breaks the resolution of
  // the platform-specific `.node` file at runtime, so leave it external and
  // let the serverless function require it from node_modules.
  serverExternalPackages: ["sharp"],
};

export default nextConfig;
