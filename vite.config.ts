import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'
import { instantBuilderApiPlugin } from './scripts/vite-instant-builder-api.mjs'

function exportRuntimePlugin() {
  const urlPath = '/scripts/export-runtime/site.js'
  const sourceFile = path.resolve(__dirname, 'scripts/export-runtime/site.js')

  function readSource(): string {
    return fs.readFileSync(sourceFile, 'utf8')
  }

  return {
    name: 'nb-export-runtime',
    configureServer(server: any) {
      server.middlewares.use(urlPath, (req: any, res: any, next: any) => {
        try {
          const code = readSource()
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(code)
          return
        } catch (e) {
          next(e)
        }
      })
    },
    closeBundle() {
      // Copy runtime into dist so production can fetch it as static file
      try {
        const outFile = path.resolve(__dirname, 'dist/scripts/export-runtime/site.js')
        fs.mkdirSync(path.dirname(outFile), { recursive: true })
        fs.copyFileSync(sourceFile, outFile)

        // Fallback path used by some exports
        const outFileAlt = path.resolve(__dirname, 'dist/export-runtime/site.js')
        fs.mkdirSync(path.dirname(outFileAlt), { recursive: true })
        fs.copyFileSync(sourceFile, outFileAlt)
      } catch {
        // no-op
      }
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const offlineOnly = String(env.VITE_OFFLINE_ONLY || '') === '1'
  const enableOnlineFonts = !offlineOnly && process.env.NB_ENABLE_GOOGLE_FONTS !== '0'

  return {
    define: {
      __NB_ENABLE_GOOGLE_FONTS__: JSON.stringify(enableOnlineFonts),
      __NB_GOOGLE_FONTS_CSS2_ORIGIN__: JSON.stringify(enableOnlineFonts ? 'https://fonts.googleapis.com' : ''),
      __NB_GOOGLE_FONTS_STATIC_ORIGIN__: JSON.stringify(enableOnlineFonts ? 'https://fonts.gstatic.com' : ''),
    },
    plugins: [react(), exportRuntimePlugin(), instantBuilderApiPlugin({ rootDir: __dirname, env })],
    root: './frontend',
    publicDir: '../fotos',
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './frontend/src'),
        '@components': path.resolve(__dirname, './frontend/src/components'),
        '@blocks': path.resolve(__dirname, './frontend/src/blocks'),
        '@core': path.resolve(__dirname, './frontend/src/core'),
        '@services': path.resolve(__dirname, './frontend/src/services'),
        '@store': path.resolve(__dirname, './frontend/src/store'),
        '@utils': path.resolve(__dirname, './frontend/src/utils'),
        '@types': path.resolve(__dirname, './frontend/src/types'),
      },
    },
    server: {
      port: 8080,
      host: '0.0.0.0', // Слушаем на всех интерфейсах
      strictPort: false,
      fs: {
        allow: ['..'], // Разрешаем доступ к blocks-library
      },
      watch: {
        ignored: (p: string) => {
          const s = String(p || '').replace(/\\/g, '/')
          // Vite root is ./frontend, but we allow fs access to ..
          // In this repo WEBROOT == ROOT_DIR and deploy writes prerendered routes
          // into top-level folders, plus we have large static/media dirs.
          // Watching them slows down HMR and is unnecessary for day-to-day UI edits.
          if (s.includes('/.git/')) return true
          if (s.includes('/node_modules/')) return true
          if (s.includes('/dist/')) return true
          if (s.includes('/deploy-backups/')) return true
          if (s.includes('/exports/')) return true
          if (s.includes('/project-backups/')) return true
          if (s.includes('/server-data/')) return true
          if (s.includes('/admin-data/')) return true
          if (s.includes('/admin-previews/')) return true
          if (s.includes('/screenshots/')) return true
          if (s.includes('/_backups/')) return true
          if (s.includes('/_wip/')) return true
          if (s.includes('/fotos/')) return true

          // Prerender outputs into top-level dirs (HTML-only) — ignore them.
          // Matches: ../<slug>/index.html and ../ui-examples/*.html
          if (/\/[^/]+\/index\.html$/i.test(s) && !s.includes('/frontend/')) return true
          if (s.includes('/ui-examples/')) return true

          return false
        },
      },
    },
    build: {
      outDir: '../dist',
      emptyOutDir: true,
      // Never inline font files as `data:` URIs.
      // Some environments (CSP, sandboxed iframes, export runtimes) may block/behave differently with data fonts,
      // which looks like "font-family applied but font not changing".
      assetsInlineLimit(filePath, content) {
        const p = String(filePath || '').toLowerCase()
        if (p.endsWith('.woff2') || p.endsWith('.woff') || p.endsWith('.ttf') || p.endsWith('.otf')) return false
        return content.length < 4096
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return

            if (id.includes('@tiptap/')) return 'vendor-tiptap'
            if (id.includes('@dnd-kit/')) return 'vendor-dnd'
            if (id.includes('react-router-dom')) return 'vendor-router'
            if (
              id.includes('react-dom') ||
              id.includes('/react/') ||
              id.includes('scheduler') ||
              id.includes('use-sync-external-store') ||
              id.includes('loose-envify') ||
              id.includes('object-assign')
            )
              return 'vendor-react'
            if (id.includes('zustand')) return 'vendor-zustand'
            if (id.includes('jszip')) return 'vendor-jszip'
            if (id.includes('html2canvas')) return 'vendor-html2canvas'

            // Остальное пусть разруливает Rollup автоматически
            return
          },
        },
      },
    },
  }
})
