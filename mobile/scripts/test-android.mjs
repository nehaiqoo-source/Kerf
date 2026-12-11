import {spawnSync,execFileSync} from 'node:child_process';
import {resolve,dirname,delimiter} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
const mobile=resolve(dirname(fileURLToPath(import.meta.url)),'..'),env={...process.env};
if(!env.JAVA_HOME&&process.platform==='darwin')env.JAVA_HOME=execFileSync('/usr/libexec/java_home',{encoding:'utf8'}).trim();
env.ANDROID_HOME||=env.ANDROID_SDK_ROOT||resolve(homedir(),'Library/Android/sdk');
const adb=resolve(env.ANDROID_HOME,'platform-tools/adb');env.PATH=dirname(adb)+delimiter+env.PATH;
const devices=execFileSync(adb,['devices'],{encoding:'utf8'}).split('\n').filter(l=>/\tdevice\s*$/.test(l)).map(l=>l.split('\t')[0]);
if(devices.length!==1||!devices[0].startsWith('emulator-'))throw Error('Boot exactly one test emulator. This smoke test writes screenshots only to test-emulator storage, not a personal phone.');
// Test with forwarding removed and emulator connectivity disabled. Never target a personal phone.
spawnSync(adb,['-s',devices[0],'reverse','--remove','tcp:3002'],{stdio:'ignore'});
for(const service of ['wifi','data'])execFileSync(adb,['-s',devices[0],'shell','svc',service,'disable']);
let code=1;
try{const p=spawnSync('./gradlew',[':app:connectedDebugAndroidTest','--console=plain'],{cwd:resolve(mobile,'android'),env,stdio:'inherit'});code=p.status??1;}
finally{for(const service of ['wifi','data'])execFileSync(adb,['-s',devices[0],'shell','svc',service,'enable']);}
if(code!==0)process.exit(code);
console.log('Standalone Android offline smoke test passed without USB forwarding. No wallet was authorized and no funds moved.');
