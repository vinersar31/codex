/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  basePath: "/omnibus/codex",
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
