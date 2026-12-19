"""Inspect the actual PDF files produced by pnpm qa. Requires pymupdf and numpy."""
from pathlib import Path
import json, itertools, re, hashlib
import pymupdf as pdf
import numpy as np

folder = Path('qa/batch')
logo_digest = hashlib.sha256(Path('public/university.jpg').read_bytes()).digest()
stats = json.loads(Path('qa/metrics.json').read_text())
vectors = []
fills = []
total = 0
for i in range(stats['count']):
    for lang in ['en','ar']:
        doc = pdf.open(folder/f'{i}-{lang}.pdf')
        text = ' '.join(page.get_text() for page in doc)
        assert not re.search('فرقان|5orlu|تقريرك|reportak|\ufffd',text+str(doc.metadata),re.I), (i,lang)
        assert not any(page.get_links() for page in doc)
        if lang=='en':
            assert 3<=len(doc)<=6
            assert 'The Simple Pendulum' in doc[0].get_text()
            assert 'Readings and Calculations' in text
            assert 'Discussion' in text and 'Conclusion' in text
            images = doc[0].get_images()
            assert len(images)==1
            assert hashlib.sha256(doc.extract_image(images[0][0])['image']).digest()==logo_digest
        else:
            assert 'دليل فهم ومناقشة تقرير البندول البسيط' in text
            assert 'التباين' in text
        emb={font[0] for page in doc for font in page.get_fonts()}
        assert all(len(doc.extract_font(font)[3])>0 for font in emb)
        signature=[]
        for j,page in enumerate(doc):
            total+=1
            assert abs(page.rect.width - 595.276)<.05 and abs(page.rect.height-841.89)<.05
            pix=page.get_pixmap(matrix=pdf.Matrix(.50,.50),colorspace=pdf.csGRAY)
            ink=255-np.frombuffer(pix.samples,dtype=np.uint8).reshape(pix.height,pix.width)
            y,x = np.where(ink>12)
            assert min(y.min(),x.min(),pix.height-1-y.max(),pix.width-1-x.max())>=8,(i,lang,j)
            assert len(y)>600
            if lang=='en':
                if j:
                    yy,xx=np.where(ink[32:396]>12)
                    fills.append((round((yy.max()+32)/396,3),i,j+1))
                # Same A4 raster size for every page. Average ink in 6 x 6 pixel cells.
                v=ink[:420,:294].reshape(70,6,49,6).mean(axis=(1,3)).flatten()
                signature.append(v/np.linalg.norm(v))
        if lang=='en':
            vectors.append(np.concatenate(signature+[np.zeros(3430)]*(6-len(signature)))/np.sqrt(len(signature)))
        doc.close()
v=np.array(vectors)
scores=v @ v.T
inds=np.triu_indices(len(v),1)
pairs=scores[inds]
worst=pairs.argmax()
result=dict(totalPages=total,pairs=int(len(pairs)),median=round(float(np.median(pairs)),4),
            max=round(float(pairs[worst]),4),nearest=[int(a[worst]) for a in inds])
print(result)
print('Shortest pages',sorted(fills)[:10])
assert result['max']<.98
Path('qa/visual.json').write_text(json.dumps(result,indent=2))
