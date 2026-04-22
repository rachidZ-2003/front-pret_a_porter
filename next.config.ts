import type { NextConfig } from "next";

/** @type {import('next').NextConfig} */





const nextConfig: NextConfig = {
  reactStrictMode: false, 
  /* config options here */
};
module.exports = nextConfig;
export default nextConfig;

module.exports = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/**',
      },
    ],
  },
};