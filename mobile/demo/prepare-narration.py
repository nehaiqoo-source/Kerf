from pathlib import Path
import json,subprocess
root=Path(__file__).resolve().parents[1]
work=root/'artifacts/demo-v04';work.mkdir(parents=True,exist_ok=True)
stages=json.loads((root/'demo/narration.json').read_text())
for s in stages:
 text=work/(s['id']+'.txt');text.write_text(s['text'])
 subprocess.run(['say','-v','Lekha (Hindi (India))','-r','185','-f',str(text),'-o',str(text.with_suffix('.aiff'))],check=True)
 s['audioSeconds']=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(text.with_suffix('.aiff'))],text=True))
(work/'stages.json').write_text(json.dumps(stages,ensure_ascii=False,indent=2))
print('Narration seconds:',sum(s['audioSeconds'] for s in stages))
