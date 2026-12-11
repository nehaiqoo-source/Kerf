import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';
const env={KERF_DATA_DIR:resolve('test-results/monitor-db'),KERF_POLL_INTERVAL_MS:'3000',KERF_MODEL_API_KEY:'',OPENAI_API_KEY:'',KERF_MODEL_NAME:''};
export default defineConfig({testDir:'./tests/e2e',use:{baseURL:'http://127.0.0.1:3001',viewport:{width:1440,height:1100}},webServer:[
 {command:'npm run start -- --hostname 127.0.0.1 --port 3001',url:'http://127.0.0.1:3001',reuseExistingServer:false,env,gracefulShutdown:{signal:'SIGTERM',timeout:10000}},
 {command:'npm run worker',url:'http://127.0.0.1:3001/api/health',reuseExistingServer:false,env,gracefulShutdown:{signal:'SIGTERM',timeout:10000}}
],workers:1});
