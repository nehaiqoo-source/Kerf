import {spawnSync,execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {delimiter,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const mobile=resolve(dirname(fileURLToPath(import.meta.url)),'..'),sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT||resolve(homedir(),'Library/Android/sdk'),adb=resolve(sdk,'platform-tools',process.platform==='win32'?'adb.exe':'adb'),apk=resolve(mobile,'artifacts/kerf-pocket.apk');
if(!existsSync(apk))throw Error('Build the APK first: npm run build:android');
const env={...process.env,ANDROID_HOME:sdk,PATH:dirname(adb)+delimiter+(process.env.PATH||'')};
const devices=execFileSync(adb,['devices'],{encoding:'utf8'}).split('\n').filter(l=>/\tdevice\s*$/.test(l)).map(l=>l.split('\t')[0]);
const serial=process.argv[2]||devices.length===1&&devices[0];
if(!serial||!devices.includes(serial))throw Error('Connect and authorize one Android device, or pass its serial: npm run install:android -- SERIAL');
for(const [cmd,args] of [['npx',['--yes','solana-mobile@latest','device','install',apk,'--device',serial]],['npx',['--yes','solana-mobile@latest','device','open','kerf://open','--device',serial]]]){const p=spawnSync(cmd,args,{stdio:'inherit',env});if(p.status!==0)process.exit(p.status??1);}
console.log('Installed and opened standalone Kerf Pocket. No laptop server or USB forwarding is required to play Easy mode.');
