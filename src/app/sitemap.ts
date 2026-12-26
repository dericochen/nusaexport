import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://nusaexport.vercel.app';
  const now = new Date();
  return [
    { url: base, lastModified: now, priority: 1.0 },
    { url: `${base}/marketplace`, lastModified: now, priority: 0.9 },
    { url: `${base}/login`, lastModified: now, priority: 0.5 },
    { url: `${base}/register`, lastModified: now, priority: 0.6 },
  ];
}
