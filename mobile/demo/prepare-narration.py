from pathlib import Path
import json,subprocess,sys,os
root=Path(__file__).resolve().parents[1]
english='--hinglish' not in sys.argv
work=root/('artifacts/demo-v04-en' if english else 'artifacts/demo-v04');work.mkdir(parents=True,exist_ok=True)
stages=json.loads((root/('demo/narration.en.json' if english else 'demo/narration.json')).read_text())
voice='Samantha (English (US))' if english else 'Lekha (Hindi (India))'
for s in stages:
 text=work/(s['id']+'.txt');text.write_text(s['text'])
 subprocess.run(['say','-v',voice,'-r','185','-f',str(text),'-o',str(text.with_suffix('.aiff'))],check=True)
 s['audioSeconds']=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(text.with_suffix('.aiff'))],text=True))
if english:
 for stage in stages:
  target=work/(stage['id']+'-raw.mp4');source=root/'artifacts/demo-v04'/(stage['id']+'-raw.mp4')
  if not target.exists():os.link(source,target)
(work/'stages.json').write_text(json.dumps(stages,ensure_ascii=False,indent=2))
print('Narration seconds:',sum(s['audioSeconds'] for s in stages))
