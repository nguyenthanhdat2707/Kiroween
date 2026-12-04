from PIL import Image
import json
from pathlib import Path
p=Path(__file__).parent
def bounds(name,colour):
 im=Image.open(p/name).convert('RGB');coords=[]
 for y in range(100,800):
  for x in range(200,1200):
   r,g,b=im.getpixel((x,y))
   yes=(r>220 and g<60 and b>220) if colour=='magenta' else (r<60 and g>220 and b<60)
   if yes: coords.append((x,y))
 if not coords:return None
 xs,ys=zip(*coords);return {'bounds':[min(xs),min(ys),max(xs),max(ys)],'size':[max(xs)-min(xs)+1,max(ys)-min(ys)+1],'center':[(min(xs)+max(xs))/2,(min(ys)+max(ys))/2],'pixelCount':len(coords)}
r=json.loads((p/'results-codex-r2.json').read_text())
r['pixelMeasurement']={'method':'Pillow RGB threshold within x=200..1199, y=100..799; opaque green/magenta stroke pixels; bounding box includes stroke thickness.','zoomBeforePanGreen':bounds('zoom-before-pan-r2.png','green'),'zoomAfterPanGreen':bounds('zoom-after-pan-r2.png','green'),'zoomPasteMagenta':bounds('zoom-paste-A-r2.png','magenta')}
(p/'results-codex-r2.json').write_text(json.dumps(r,indent=2)+'\n')
print(json.dumps(r['pixelMeasurement'],indent=2))
print('undo',r['workingMethod'],'concurrent',r['concurrent']['localPasteRemoved'],r['concurrent']['remoteShapePreserved'],'zoom',r['zoom']['label'])
print('zoom button',r['zoom']['buttonHTML'])
print('errors',r['errors'],r.get('fatal'))
