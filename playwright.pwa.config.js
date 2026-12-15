import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'tests',testMatch:'pwa.spec.js',
  use:{baseURL:'http://127.0.0.1:4174',channel:'chrome',viewport:{width:1440,height:1000}},
  webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4174 --strictPort',url:'http://127.0.0.1:4174',reuseExistingServer:false},
});
