import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // F-T5a-1: .worktrees/ berisi checkout lane lain — test dari root
    // worktree ini hanya milik worktree ini. Daftar di bawah = default
    // exclude Vitest + '.worktrees/**' (exclude custom menggantikan default,
    // jadi default wajib ditulis ulang).
    exclude: [
      '.worktrees/**',
      '**/node_modules/**',
      '**/dist/**',
      '**/cypress/**',
      '**/.{idea,git,cache,output,temp}/**',
      '**/{karma,rollup,webpack,vite,vitest,jest,ava,babel,nyc,cypress,tsup,build,eslint,prettier}.config.*',
    ],
  },
})
