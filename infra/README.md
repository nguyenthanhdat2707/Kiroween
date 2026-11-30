# Infra

- **Now — Vercel:** static build of `apps/web` (Vite). Vercel project root directory: `apps/web`; build `npm run build`; output `dist`. Deploys via the Vercel GitHub integration (set up by the repo owner). HTTPS is required for microphone access.
- **Later — AWS (`aws/`):** S3 + CloudFront static hosting with Terraform, once the app is stable. Not started.
