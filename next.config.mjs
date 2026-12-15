/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    optimizePackageImports: ['lucide-react', '@ui-sdk/react', '@ui-sdk/core'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 86400,
    remotePatterns: [
      { protocol: 'https', hostname: 'phim.nguonc.com', port: '', pathname: '/**', search: '' },
      { protocol: 'https', hostname: 'phimimg.com', port: '', pathname: '/**', search: '' },
      { protocol: 'https', hostname: 'img.phimapi.com', port: '', pathname: '/**', search: '' },
      {
        protocol: 'https',
        hostname: 'scontent.fdad3-1.fna.fbcdn.net',
        pathname: '/**', // Cho phép tất cả các thư mục con bên trong
      },
      {
        protocol: 'https',
        hostname: 'scontent.fdad3-8.fna.fbcdn.net',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'image.tmdb.org',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;