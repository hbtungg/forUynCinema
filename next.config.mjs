/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 3600,
    remotePatterns: [
      { protocol: 'https', hostname: 'phim.nguonc.com', port: '', pathname: '/**', search: '' },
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
    ],
  },
};

export default nextConfig;