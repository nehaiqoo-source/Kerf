import {spawnSync,execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,copyFileSync,cpSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const mobile=resolve(dirname(fileURLToPath(import.meta.url)),'..'),android=resolve(mobile,'android');
const env={...process.env};
if(!env.JAVA_HOME&&process.platform==='darwin')env.JAVA_HOME=execFileSync('/usr/libexec/java_home',{encoding:'utf8'}).trim();
if(!env.ANDROID_HOME)env.ANDROID_HOME=env.ANDROID_SDK_ROOT||(process.platform==='darwin'?resolve(homedir(),'Library/Android/sdk'):resolve(homedir(),'Android/Sdk'));
if(!existsSync(env.ANDROID_HOME))throw Error('Android SDK not found. Run npm run doctor and set ANDROID_HOME.');
function run(cmd,args,cwd){const p=spawnSync(cmd,args,{cwd,env,stdio:'inherit'});if(p.status!==0)process.exit(p.status??1);}
run('npm',['run','build'],resolve(mobile,'../prototypes/risk-grid'));
const assets=resolve(android,'app/src/main/assets');
rmSync(assets,{recursive:true,force:true});mkdirSync(assets,{recursive:true});
cpSync(resolve(mobile,'../prototypes/risk-grid/dist'),assets,{recursive:true});
if(!existsSync(resolve(assets,'index.html')))throw Error('Bundled web build is missing.');
run(process.platform==='win32'?'gradlew.bat':'./gradlew',[':app:assembleDebug',':app:lintDebug','--console=plain'],android);
const input=resolve(android,'app/build/outputs/apk/debug/app-debug.apk'),output=resolve(mobile,'artifacts/kerf-pocket.apk');
mkdirSync(dirname(output),{recursive:true});copyFileSync(input,output);
const sha=createHash('sha256').update(readFileSync(output)).digest('hex');writeFileSync(output+'.sha256',sha+'  kerf-pocket.apk\n');
// Keep earlier download links useful: both names now contain the standalone build.
const legacy=resolve(mobile,'artifacts/kerf-pocket-local.apk');copyFileSync(output,legacy);writeFileSync(legacy+'.sha256',sha+'  kerf-pocket-local.apk\n');
console.log('\nBuilt standalone Android APK: '+output+'\nBundled standalone APK: Home and Easy game work without a laptop or USB. Live services need a configured HTTPS backend. This is a debug-signed APK, not a store release.');
