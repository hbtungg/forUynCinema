export default function manifest() {
  return {
    name: 'Uynflix',
    short_name: 'Uynflix',
    description: 'Khám phá phim mới, phim lẻ và phim bộ trên Uynflix.',
    start_url: '/home',
    display: 'standalone',
    background_color: '#050505',
    theme_color: '#050505',
    lang: 'vi',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
