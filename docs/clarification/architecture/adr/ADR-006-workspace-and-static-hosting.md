# ADR-006 · npm workspaces, Vite and static hosting

**Status:** Proposed  
**Scope:** R6.1, R12.1–R12.4

## Context

The repo already separates the app, DSP and tools. Hosting needs HTTPS microphone access and a single static artifact. Tech steering names Node 26, npm workspaces and Vercel. **DOC:** [Tech steering](../../../../.kiro/steering/tech.md), [infra notes](../../../../infra/README.md).

## Options

- Vite, strict TS, named npm workspaces, Vercel static build.
- pnpm workspace tooling or a custom `tsc` and asset pipeline.
- GitHub Pages static hosting now or S3 with CloudFront after the hackathon.

## Decision

Use Node 26.x, npm workspaces, one root lockfile and independently run `tsc --noEmit` for each type boundary. Use one public ESM `@vj/dsp` source entry linked through npm workspaces. Verify direct Node and Vite resolution together during scaffolding. Build `apps/web/dist` with Vite. The owner deploys that static entry on Vercel over HTTPS with sibling DSP source access and the root lockfile. Consider private S3 plus CloudFront with OAC after the deadline if the owner approves migration. **DOC:** [Vite TS](https://vite.dev/guide/features.html#typescript), [Node type stripping](https://nodejs.org/api/typescript.html#type-stripping), [Vercel monorepos](https://vercel.com/docs/monorepos), [CloudFront OAC](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html).

## Consequences

The deployed browser receives static files and build tooling can stay dev-only. Task 1 must check the workspace import, TypeScript versions and real build, including the proposed Node test type dependency. If source entry compatibility fails, review a shared precompiled ESM entry before using it. Test the CSP, public URL and microphone path in the deployed preview. [Stack build contract](../STACK.md#shared-build-contract).
