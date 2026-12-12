import {spawnSync,execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const mobile=resolve(dirname(fileURLToPath(import.meta.url)),'..'),native=resolve(mobile,'native'),env={...process.env};
if(!env.JAVA_HOME&&process.platform==='darwin')env.JAVA_HOME=execFileSync('/usr/libexec/java_home',{encoding:'utf8'}).trim();
env.ANDROID_HOME||=env.ANDROID_SDK_ROOT||resolve(homedir(),process.platform==='darwin'?'Library/Android/sdk':'Android/Sdk');
const mode=process.argv[2]||'build';
if(!['build','test'].includes(mode))throw Error('Use build or test');
if(mode==='test'){
 const adb=resolve(env.ANDROID_HOME,'platform-tools/adb');
 const devices=execFileSync(adb,['devices'],{encoding:'utf8'}).split('\n').filter(x=>/\tdevice\s*$/.test(x)).map(x=>x.split('\t')[0]);
 if(devices.length!==1||!devices[0].startsWith('emulator-'))throw Error('Use exactly one test emulator with official Fake Wallet installed. This test approves only Fake Wallet and signs a harmless receipt.');
}
const tasks=mode==='test'?[':app:connectedDebugAndroidTest']:[':app:assembleDebug',':app:testDebugUnitTest',':app:lintDebug'];
const result=spawnSync(process.platform==='win32'?'gradlew.bat':'./gradlew',[...tasks,'--console=plain'],{cwd:native,env,stdio:'inherit'});
if(result.status!==0)process.exit(result.status??1);
if(mode==='build'){
 const output=resolve(mobile,'artifacts/kerf-native.apk');mkdirSync(dirname(output),{recursive:true});copyFileSync(resolve(native,'app/build/outputs/apk/debug/app-debug.apk'),output);
 const sha=createHash('sha256').update(readFileSync(output)).digest('hex');writeFileSync(output+'.sha256',sha+'  kerf-native.apk\n');
 console.log('Native Kerf APK: '+output+' (debug signed; devnet test rewards only, no mainnet payouts).');
}
