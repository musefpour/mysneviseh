import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import dts from 'vite-plugin-dts'

const buildLib = process.env.BUILD_LIB === '1'

// https://vite.dev/config/
export default defineConfig({
  publicDir: buildLib ? false : 'public',
  plugins: [
    react(),
    buildLib &&
      dts({
        tsconfigPath: './tsconfig.app.json',
        rollupTypes: false,
        insertTypesEntry: false,
        include: ['src/index.ts', 'src/components/**/*', 'src/lib/**/*'],
        exclude: ['src/**/*.test.*', 'src/App.tsx', 'src/main.tsx'],
      }),
  ].filter(Boolean),
  build: buildLib
    ? {
        outDir: 'dist',
        lib: {
          entry: path.resolve(__dirname, 'src/index.ts'),
          name: 'MYsNevise',
          formats: ['es', 'cjs'],
          fileName: (format) =>
            format === 'es' ? 'mysnevise.js' : 'mysnevise.cjs',
        },
        rollupOptions: {
          external: [
            'react',
            'react-dom',
            'react/jsx-runtime',
            'lucide-react',
            'html2canvas',
            'jspdf',
            /^emojibase($|\/)/,
            /^emojibase-data($|\/)/,
          ],
          output: {
            globals: {
              react: 'React',
              'react-dom': 'ReactDOM',
            },
          },
        },
        sourcemap: true,
        cssCodeSplit: false,
      }
    : {
        outDir: 'dist-demo',
      },
})
