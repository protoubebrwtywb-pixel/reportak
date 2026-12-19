import {PDFDocument,rgb,beginText,endText,setFontAndSize,setTextMatrix,showText,PDFHexString,setFillingColor} from 'pdf-lib'
import kit from '@pdf-lib/fontkit'
import bidiFactory from 'bidi-js'

export const W=595.276, H=841.89
const bidi=bidiFactory(), red=rgb(0.68,0,0), black=rgb(0,0,0)
const resources=new Map()
function asset(key){
  if(!resources.has(key)) resources.set(key,fetch('./'+key).then(r=>{
    if(!r.ok) throw Error('تعذر تحميل أحد ملفات الطباعة.')
    return r.arrayBuffer()
  }).catch(e=>{resources.delete(key);throw e}))
  return resources.get(key)
}
const cache=new Map()
async function loadFont(name){
  if(!cache.has(name)) {
    const data=await asset('fonts/'+name+'.ttf')
    cache.set(name,{data,face:kit.create(new Uint8Array(data))})
  }
  return cache.get(name)
}

const arabic=/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/
function runs(str,requested){
  str=str.replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)&15))
  const weight=requested.slice(-3)
  if(!arabic.test(str)) return [{text:str,key:requested,rtl:false}]
  const embedding=bidi.getEmbeddingLevels(str)
  const indices=bidi.getReorderedIndices(str,embedding)
  const result=[]
  for(const i of indices){
    const rtl=!!(embedding.levels[i]%2)
    const key=(rtl||arabic.test(str[i]))?'vazirmatn'+weight:requested
    const last=result.at(-1)
    if(!last||last.key!==key||last.rtl!==rtl) result.push({key,rtl,text:''})
    const part=result.at(-1)
    part.text=rtl?str[i]+part.text:part.text+str[i]
  }
  return result
}

// Measured A4 display lists. Coordinates are in points from the top left.
export async function printer(keys,title,logo=false){
  const doc=await PDFDocument.create({updateMetadata:false})
  doc.registerFontkit(kit);doc.setTitle(title)
  const fonts={}, metrics=new Map(), pages=[]
  const needed=new Set([...keys,'arimo400','arimo700','vazirmatn400','vazirmatn700'])
  await Promise.all([...needed].map(async k=>{fonts[k]=await loadFont(k)}))
  const image=logo?await doc.embedJpg(await asset('university.jpg')):null
  function shape(str,key){
    const id=key+'|'+str
    if(metrics.has(id))return metrics.get(id)
    const chunks=runs(str,key).map(part=>{
      let {key:k,text}=part
      let face=fonts[k].face
      if([...text].some(c=>!face.hasGlyphForCodePoint(c.codePointAt(0)))&&!part.rtl){
        const fallback='arimo'+key.slice(-3)
        if([...text].every(c=>fonts[fallback].face.hasGlyphForCodePoint(c.codePointAt(0)))){k=fallback;face=fonts[k].face}
      }
      const layout=face.layout(text)
      if(layout.glyphs.some(g=>g.id===0))throw Error('هناك رمز لا تدعمه خطوط الطباعة. استخدم حروفاً عربية أو إنكليزية وأرقاماً.')
      const precise=arabic.test(text)
      const width=(precise?layout.positions.reduce((s,g)=>s+g.xAdvance,0):layout.glyphs.reduce((s,g)=>s+g.advanceWidth,0))/face.unitsPerEm
      return {key:k,text,width,positions:precise?layout.positions:null}
    })
    const result={chunks,width:chunks.reduce((s,c)=>s+c.width,0)}
    metrics.set(id,result)
    return result
  }
  const width=(t,key,size)=>shape(t,key).width*size
  function wrap(str,key,size,w){
    const lines=[]
    let line=''
    for(const word of str.trim().split(/\s+/)){
      const trial=line?line+' '+word:word
      if(width(trial,key,size)<=w){line=trial;continue}
      if(line)lines.push(line)
      line=''
      for(const c of word){
        if(width(line+c,key,size)>w){lines.push(line);line=''}
        line+=c
      }
    }
    if(line)lines.push(line)
    return lines
  }
  function page(){const p=[];pages.push(p);return p}
  function text(p,str,key,size,x,y,w,align='left',accent=false){
    if(!str)return
    const tw=width(str,key,size)
    if(tw>w+0.1)throw Error('Text exceeds bounds '+str+' '+tw+' / '+w)
    const start=x+(align==='center'?(w-tw)/2:align==='right'?w-tw:0)
    p.push({kind:'text',str,key,size,x:start,y,w:tw,accent})
  }
  function place(p,items,x,y){
    for(const c of items)p.push({...c,x:c.x+x,y:c.y+y})
  }
  const line=(p,x,y,x2,y2,thick=0.7,accent=false,dashed=false)=>p.push({kind:'line',x,y,dx:x2-x,dy:y2-y,thick,accent,dashed})
  const dot=(p,x,y,r,accent=false,hollow=false)=>p.push({kind:'dot',x,y,r,accent,hollow})
  async function finish(){
    const used=new Set()
    for(const p of pages)for(const c of p)if(c.kind==='text'){
      for(const a of shape(c.str,c.key).chunks)used.add(a.key)
    }
    const embedded={}
    for(const k of used)embedded[k]=await doc.embedFont(fonts[k].data,{subset:k.startsWith('vazirmatn')})
    for(const list of pages){
      const p=doc.addPage([W,H])
      const refs={}
      for(const c of list){
        const {kind,x,w,size}=c, y=H-c.y, color=c.accent?red:black
        if(x<15||x+(w||0)>W-15||y<14||y>H-14)throw Error('Page boundary '+JSON.stringify(c))
        if(kind==='text'){
          let pen=x
          for(const a of shape(c.str,c.key).chunks){
            const font=embedded[a.key]
            if(!a.positions) p.drawText(a.text,{font,size,x:pen,y,color})
            else{
              // Keep shaped glyph IDs and their mark offsets, including vowel marks.
              const ref=refs[a.key]??=p.node.newFontDictionary(font.name,font.ref)
              const code=font.encodeText(a.text).asString(), scale=size/fonts[a.key].face.unitsPerEm
              const ops=[beginText(),setFillingColor(color),setFontAndSize(ref,size)]
              let xx=pen
              a.positions.forEach(({xOffset,yOffset,xAdvance},i)=>{
                ops.push(setTextMatrix(1,0,0,1,xx+xOffset*scale,y+yOffset*scale),showText(PDFHexString.of(code.slice(i*4,i*4+4))))
                xx+=xAdvance*scale
              })
              p.pushOperators(...ops,endText())
            }
            pen+=a.width*size
          }
        }else if(kind==='line')p.drawLine({start:{x,y},end:{x:x+c.dx,y:y-c.dy},thickness:c.thick,color,dashArray:c.dashed?[3,3]:undefined})
        else if(kind==='logo')p.drawImage(image,{x,y:y-w,width:w,height:w})
        else if(kind==='dot')p.drawCircle({x,y,size:c.r,...(c.hollow?{borderColor:color,borderWidth:0.9}:{color})})
      }
    }
    return {bytes:await doc.save({objectsPerTick:200}),pages}
  }
  return {page,place,text,wrap,width,line,dot,finish,pages}
}

