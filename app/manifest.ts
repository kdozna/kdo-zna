import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Popravi.si – Sosedska pomoč in mojstri',
    short_name: 'Popravi.si',
    description: 'AI diagnostika težav, sosedska pomoč in preverjeni mojstri v Sloveniji.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fafafa',
    theme_color: '#18181b',
    icons: [
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  };
}