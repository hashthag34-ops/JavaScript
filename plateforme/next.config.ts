/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    //turbo: false, // désactive Turbopack au niveau config
  },
  allowedDevOrigins: [
    'http://192.168.137.1:3000', // ton PC
    'http://192.168.137.241:3000', // remplace xxx par l'IP de ton téléphone si tu accèdes depuis le tel
  ],
};

module.exports = nextConfig;
