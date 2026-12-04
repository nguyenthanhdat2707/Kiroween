import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, normalizePath } from 'vite';
import type { Plugin } from 'vite';
import { verifyBuildOutput, verifyVendorHashes, verifyVisionChunk } from '../../tools/vision-patch/build-checks.mjs';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const vendorRoot = fileURLToPath(new URL('./public/vendor/', import.meta.url));
const manifest = resolve(vendorRoot, 'SHA256SUMS');
const patchedBundle = normalizePath(resolve(vendorRoot, 'mediapipe/vision_bundle.mjs'));

function checkBuild(): Plugin {
  return {
    name: 'ghostbrush-vision-checks',
    apply: 'build',
    buildStart() {
      verifyVendorHashes(vendorRoot, manifest);
    },
    generateBundle(_options, output) {
      for (const chunk of Object.values(output)) {
        if (chunk.type !== 'chunk') continue;
        if (chunk.moduleIds.some((id) => normalizePath(id).includes('/node_modules/@mediapipe/tasks-vision/'))) {
          this.error(`Unvendored MediaPipe module in ${chunk.fileName}`);
        }
        if (chunk.moduleIds.includes(patchedBundle)) verifyVisionChunk(chunk.code, chunk.fileName);
      }
    },
    writeBundle({ dir }) {
      if (!dir) this.error('The build must emit a directory containing the MediaPipe vendor assets');
      verifyBuildOutput(resolve(dir, 'vendor'), manifest, repoRoot);
    },
  };
}

export default defineConfig({
  base: './',
  resolve: { alias: { '@mediapipe/tasks-vision': patchedBundle } },
  optimizeDeps: { exclude: ['@mediapipe/tasks-vision'] },
  preview: {
    headers: {
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' blob: https://api.telegram.org; img-src 'self' blob: data:; media-src 'self' blob: mediastream:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'",
    },
  },
  plugins: [checkBuild()],
});
