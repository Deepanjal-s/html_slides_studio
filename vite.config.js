import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import {createAppVersion,buildVersionPlugin} from './build/appVersion.js'

const appVersion=createAppVersion()

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  define: {__APP_VERSION__:JSON.stringify(appVersion)},
  plugins: [react(), buildVersionPlugin(appVersion), VitePWA({
    registerType: 'prompt',
    injectRegister: false,
    manifest: {
      name: 'Slide Studio', short_name: 'Slide Studio',
      description: 'Create, learn and present — even offline.',
      start_url: '/', scope: '/', display: 'standalone',
      theme_color: '#7654b6', background_color: '#fbfaf7',
      icons: [192,512].map(size=>({src:`/icons/app-${size}.png`,sizes:`${size}x${size}`,type:'image/png',purpose:'any maskable'})),
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,woff2}'],
      clientsClaim: true,
      cleanupOutdatedCaches: true,
      additionalManifestEntries: [{url:'version.json',revision:appVersion}],
      navigateFallback: 'index.html',
      navigateFallbackDenylist: [/^\/present\.html/],
      ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^local$/, /^start$/, /^pin$/, /^id$/],
    },
  })],
  build: {
    rollupOptions: {input: {studio:'index.html',present:'present.html'}},
  },
})
