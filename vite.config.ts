import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { articlesPlugin } from './vite-plugin-articles'

export default defineConfig({
  plugins: [
    react(),
    articlesPlugin({
      siteUrl: 'https://david-garcia-romero.com',
      contentDir: 'src/content/articles',
    }),
  ],
})
