import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    resolve: {
      alias: {
        '@shared': resolve('src/shared')
      }
    },
    build: {
      rollupOptions: {
        external: ['node:sqlite']
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    resolve: {
      alias: {
        '@shared': resolve('src/shared')
      }
    }
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
        '@shared': resolve('src/shared')
      }
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: (id: string) => {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules\\react\\') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules\\react-dom\\')
            ) {
              return 'vendor-react'
            }
            if (id.includes('node_modules/lucide-react') || id.includes('node_modules\\lucide-react')) {
              return 'vendor-icons'
            }
            if (id.includes('node_modules/katex') || id.includes('node_modules\\katex')) {
              return 'vendor-katex'
            }
            if (
              id.includes('node_modules/react-markdown') ||
              id.includes('node_modules\\react-markdown') ||
              id.includes('node_modules/remark-gfm') ||
              id.includes('node_modules\\remark-gfm') ||
              id.includes('node_modules/unified') ||
              id.includes('node_modules\\unified')
            ) {
              return 'vendor-markdown'
            }
            return undefined
          }
        }
      }
    },
    plugins: [react(), tailwindcss()]
  }
})
