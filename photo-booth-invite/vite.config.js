import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  plugins: [{
    // The cut-out library reports usage to Google. This site promises that nothing leaves the phone, so the address is removed.
    name: 'no-usage-reports', enforce: 'pre',
    transform: (code, id) => id.includes('tasks-vision') ? code.replaceAll('https://odml.pa.googleapis.com/v1/log', 'data:,') : null
  }]
})
