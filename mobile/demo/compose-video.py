"""Compose genuine Android captures with synthetic narration and English cards."""
from pathlib import Path
import subprocess, json, math, sys, textwrap
root=Path(__file__).resolve().parents[1]
english='--english' in sys.argv
voice_name='English' if english else 'Hinglish'
work=root/('artifacts/demo-v04-en' if english else 'artifacts/demo-v04')
stages=json.loads((work/'stages.json').read_text())
def run(args):subprocess.run(args,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
def duration(p):return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(p)],text=True))
segments=[];chapters=[];cursor=0
for n,s in enumerate(stages):
 source=work/(s['id']+'-raw.mp4')
 if not source.exists() and '--partial' in sys.argv: break
 raw=duration(source); target=math.ceil((s['audioSeconds']+.6)*30)/30
 offset=min(.5,max(0,raw-target)); ratio=target/(raw-offset)
 out=work/(s['id']+'-final.mp4')
 vf=f'[1:v]trim=start={offset},setpts=(PTS-STARTPTS)*{ratio},scale=486:1080:flags=lanczos,tpad=stop_mode=clone:stop_duration={target},trim=duration={target},fps=30[phone];[0:v][phone]overlay=1333:0:shortest=1,format=yuv420p[v];[2:a]apad,atrim=0:{target},asetpts=PTS-STARTPTS[a]'
 if not out.exists():run(['ffmpeg','-y','-loop','1','-i',str(work/(s['id']+'-card.png')),'-i',str(source),'-i',str(work/(s['id']+'.aiff')),'-filter_complex',vf,'-map','[v]','-map','[a]','-t',str(target),'-c:v','libx264','-threads','2','-preset','fast','-crf','20','-c:a','aac','-b:a','128k','-ar','48000','-ac','2','-movflags','+faststart',str(out)])
 segments.append(out);chapters.append((cursor,target,s));cursor+=target
 print(s['id'],f'{raw:.2f}s source -> {target:.2f}s narrated',flush=True)
if len(segments)!=len(stages):
 print('Partial render ready:',len(segments),'chapters',flush=True);sys.exit(0)
(work/'concat.txt').write_text(''.join("file '"+str(p)+"'\n" for p in segments))
output=root/('artifacts/kerf-v04-full-demo-english.mp4' if english else 'artifacts/kerf-v04-full-demo-hinglish.mp4')
run(['ffmpeg','-y','-f','concat','-safe','0','-i',str(work/'concat.txt'),'-c:v','copy','-af','loudnorm=I=-16:TP=-1.5:LRA=11','-c:a','aac','-b:a','128k','-ar','48000','-movflags','+faststart','-metadata','title=Kerf Pocket — full native Android walkthrough','-metadata',f'comment=Actual Android emulator capture. Synthetic {voice_name} narration. Live CoinGecko/RPC. Official Fake Wallet. Hard gameplay uses real automated moves. Actual devnet token/NFT claim; no USD value. Edited and paced under three minutes.',str(output)])
def stamp(seconds):
 ms=round(seconds*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
srt='';md=f'# Kerf v0.4 narrated demo\n\nActual native Android emulator footage, edited and paced for a demo under 3 minutes. Synthetic {voice_name} voice; English chapter labels. All live market/chain data comes from the deployed service. The Easy demo board is synthetic. Hard gameplay uses automated real moves, not an injected score. Official Fake Wallet approves an actual devnet claim.\n\n'
cue=0
for i,(start,length,s) in enumerate(chapters):
 if english:
  words=s['text'].split();spoken=length-.6
  for at in range(0,len(words),12):
   cue+=1;end=min(at+12,len(words));caption=textwrap.fill(' '.join(words[at:end]),width=48)
   srt+=f'{cue}\n{stamp(start+spoken*at/len(words))} --> {stamp(start+spoken*end/len(words))}\n{caption}\n\n'
 else:
  srt+=f'{i+1}\n{stamp(start)} --> {stamp(start+length-.2)}\n{s["title"]}\n{s["caption"]}\n\n'
 md+=f'## {int(start)//60}:{int(start)%60:02} — {s["title"]}\n\n{s["label"]}\n\n{s["text"]}\n\n'
(root/('artifacts/kerf-v04-full-demo-english.en.srt' if english else 'artifacts/kerf-v04-full-demo.en.srt')).write_text(srt.rstrip()+"\n")
(root/('demo/TRANSCRIPT.en.md' if english else 'demo/TRANSCRIPT.md')).write_text(md.rstrip()+"\n")
print('OUTPUT',output,'seconds',duration(output),flush=True)
