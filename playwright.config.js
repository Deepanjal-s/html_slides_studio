import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir:'tests',
  testMatch:'*.spec.js',
  testIgnore:'pwa.spec.js',
  use:{baseURL:'http://127.0.0.1:5173',channel:'chrome',viewport:{width:1440,height:1000}},
  webServer:{command:'npm run dev -- --host 127.0.0.1',url:'http://127.0.0.1:5173',reuseExistingServer:!process.env.CI},
});
