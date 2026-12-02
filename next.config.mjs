/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  // Stripe webhook'ları raw body gerektirir — Next.js 14 App Router'da
  // route handler'larda bodyParser varsayılan olarak kapalıdır, ek ayar gerekmez.
};

export default nextConfig;
