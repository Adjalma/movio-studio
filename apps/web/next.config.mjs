/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@movio-studio/ui",
    "@movio-studio/video-types",
    "@movio-studio/video-compositions",
    "@movio-studio/database",
    "@movio-studio/config",
  ],
  webpack: (config) => {
    // Our workspace packages import relative modules with an explicit ".js"
    // extension (required by their own NodeNext/tsx runtime resolution) even
    // though the source is .ts/.tsx — teach webpack the same alias so it can
    // bundle them through transpilePackages.
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      ".js": [".js", ".ts", ".tsx"],
    };
    return config;
  },
};

export default nextConfig;
