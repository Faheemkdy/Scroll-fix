import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PCFIX IT Solutions',
    short_name: 'PCFIX',
    description: 'Professional IT Repairs and Solutions',
    start_url: '/',
    display: 'standalone',
    background_color: '#0A0A0A',
    theme_color: '#7B2FBE',
    icons: [
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
