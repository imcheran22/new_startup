import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root. Without this Next walks up looking for a lockfile
  // and can settle on a parent directory, which changes how files are traced.
  turbopack: {
    root: path.resolve(import.meta.dirname),
  },
};

export default nextConfig;
