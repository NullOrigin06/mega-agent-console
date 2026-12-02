# PNG palette compression for review sheets. Raw metric inputs stay untouched.
import struct,zlib,collections,json
from pathlib import Path
root=Path('docs/auth-scene-match')
def chunk(t,b):return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b)&0xffffffff)
for p in root.glob('*.png'):
 b=p.read_bytes();pos=8;data=b''
 while pos<len(b):
  n=struct.unpack('>I',b[pos:pos+4])[0];t=b[pos+4:pos+8];v=b[pos+8:pos+8+n];pos+=12+n
  if t==b'IHDR':w,h,depth,color,*_=struct.unpack('>IIBBBBB',v)
  if t==b'IDAT':data+=v
 raw=zlib.decompress(data);stride=w*4;rows=[];prev=bytearray(stride)
 for y in range(h):
  f=raw[y*(stride+1)];r=bytearray(raw[y*(stride+1)+1:(y+1)*(stride+1)])
  for x in range(stride):
   a=r[x-4] if x>=4 else 0;c=prev[x-4] if x>=4 else 0;up=prev[x]
   if f==1:q=a
   elif f==2:q=up
   elif f==3:q=(a+up)//2
   elif f==4:
    v=a+up-c;pa=abs(v-a);pb=abs(v-up);pc=abs(v-c);q=a if pa<=pb and pa<=pc else up if pb<=pc else c
   else:q=0
   r[x]=(r[x]+q)&255
  rows.append(r);prev=r
 hist=collections.Counter(tuple(r[x:x+3]) for r in rows for x in range(0,stride,4))
 boxes=[list(hist)]
 while len(boxes)<256:
  best=max(range(len(boxes)),key=lambda i:max(max(c[k] for c in boxes[i])-min(c[k] for c in boxes[i]) for k in range(3))*sum(hist[c] for c in boxes[i]) if len(boxes[i])>1 else -1)
  box=boxes.pop(best);axis=max(range(3),key=lambda k:max(c[k] for c in box)-min(c[k] for c in box));box.sort(key=lambda c:c[axis]);half=sum(hist[c] for c in box)/2;total=0;cut=1
  for j,c in enumerate(box[:-1]):
   total+=hist[c]
   if total>=half:cut=j+1;break
  boxes.extend([box[:cut],box[cut:]])
 palette=[];mapping={}
 for i,box in enumerate(boxes):
  n=sum(hist[c] for c in box);palette.extend(round(sum(c[k]*hist[c] for c in box)/n) for k in range(3));mapping.update((c,i) for c in box)
 indexed=b''.join(b'\0'+bytes(mapping[tuple(r[x:x+3])] for x in range(0,stride,4)) for r in rows)
 p.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,3,0,0,0))+chunk(b'PLTE',bytes(palette))+chunk(b'IDAT',zlib.compress(indexed,9))+chunk(b'IEND',b''))
 print(p.name,p.stat().st_size)
metrics=json.loads((root/'metrics.json').read_text());metrics['method']+=' Contact sheets additionally use an adaptive 256-color PNG palette; full-resolution inputs are not quantized.'
for row in metrics['rows']:row['bytes']=(root/(row['size']+'.png')).stat().st_size
(root/'metrics.json').write_text(json.dumps(metrics,indent=2))
