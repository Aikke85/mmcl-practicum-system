/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // Requirement uploads go through server actions (default limit is 1 MB).
    serverActions: { bodySizeLimit: "11mb" },
  },
};

export default nextConfig;
