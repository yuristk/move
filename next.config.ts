import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // NEXT_DIST_DIR permite um segundo servidor de teste sem brigar pela pasta .next
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  poweredByHeader: false,
  // o selo do Next no modo dev cobre a barra inferior do celular
  devIndicators: false,
  // demonstração: o lint roda à parte (npm run lint) e não trava a publicação na Vercel
  eslint: { ignoreDuringBuilds: true },
  // as fotos já vêm otimizadas em /public/fotos; usamos <img> como nos desenhos
  images: { unoptimized: true },
  async headers() {
    return [
      {
        // com e sem os atalhos do toque longo (src/lib/icone.ts troca o link conforme "Atalhos no ícone")
        source: '/:arquivo(manifest(?:-sem-atalhos)?\\.webmanifest)',
        headers: [{ key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' }],
      },
      {
        // ninguém de fora indexa a demonstração
        source: '/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ]
  },
}

export default nextConfig
