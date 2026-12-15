import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**', // This allows any path under the hostname
      },
    ],
  },
  output: 'standalone',
  // SEO: the raw game files (/games/<category>/<game>/index.html) are iframe content.
  // Keep them out of search results so the real game page /games/<category>/<game> ranks.
  async headers() {
    return [
      {
        source: '/games/:category/:game/:file(.*\\.html)',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
    ];
  },
  transpilePackages: ['motion', '@base-ui/react', '@base-ui/utils'],
};

export default nextConfig;
