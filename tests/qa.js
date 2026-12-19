import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import {defaults,order,sectionNames,title} from '../src/pendulum.js'
import {choose,distance} from '../src/design.js'
import {example,compute,cells,lengths,maxRows,fmt} from '../src/physics.js'
import {renderGuide} from '../src/guide.js'
import {renderReport} from '../src/report.js'

globalThis.fetch=async path=>new Response(await fs.readFile('public/'+path))
const recent=[],counts={},times=[]
const arabic='زينب محمّد حسن عبد الله علي المياحي '.repeat(3).slice(0,96).trim()
const english='Alexander Abdullah Al-Hassan Al-Mousawi '.repeat(3).slice(0,96).trim()
const long='W'.repeat(96)
await fs.mkdir('qa/batch',{recursive:true})
function inspect(pages){
  for(const page of pages){
    const ts=page.filter(x=>x.kind==='text')
    for(const [i,x] of ts.entries()){
      assert.doesNotMatch(x.str,/فرقان|5orlu|تقريرك|reportak|Exp\.?\s*1|Experiment 1/i)
      assert.ok(x.y>16+x.size*0.7&&x.y<822&&x.x>=22&&x.x+x.w<574,JSON.stringify(x))
      for(const z of ts.slice(i+1)){
        const overlap=Math.min(x.x+x.w,z.x+z.w)-Math.max(x.x,z.x)
        if(overlap>0.5&&Math.abs(x.y-z.y)<Math.min(x.size,z.size)*0.8)throw Error('Overlapping text '+JSON.stringify([x,z]))
      }
    }
  }
}
const min=[],count=Number(process.argv[2]||100)
for(let i=0;i<count;i++){
  const info={...defaults,stage:i%6,group:i%3===0?'أ':'B',year:'2026–2027',
    student:i===5?long:i%10===1?arabic:i%10===2?english:'نور أحمد علي',supervisor:i%10===1?english:'د. سارة خالد'}
  if(i===5)Object.assign(info,{department:long,university:long,college:long,supervisor:long,group:'W'.repeat(14)})
  const variable=i>=20
  const ls=!variable?lengths:i===21?[18.5,141.2]:i===22?[72,72,72]:i===23?[9999.998,9999.999]:i===24?[0.001,0.002]:Array.from({length:i%maxRows+1},(_,j)=>11.125+6.75*j)
  const cycles=variable?[10,20,15,999,1][i%5]:10
  const data=variable?(i%13===0?null:compute(ls.map(l=>[cycles*.2*Math.sqrt(l),cycles*.2*Math.sqrt(l)+0.1].map(t=>+t.toFixed(4))),ls,cycles)):i%12===3?null:compute(i===9?example.toReversed():i===12?example.map(()=>[40,40]):i===16?example.map(()=>[0.0001,0.0001]):i===17?example.map(()=>[999.9999,999.9999]):example)
  const d=choose(recent,313905+i*7507)
  const args={info,cycles,training:!variable&&!!data&&![9,12,16,17].includes(i),lengths:ls,data,design:d}
  const before=performance.now()
  try{
    const rep=await renderReport(args), guide=await renderGuide(args,rep)
    times.push(performance.now()-before)
    if(i)min.push(Math.min(...recent.map(f=>distance(f,rep.fingerprint))))
    recent.push(rep.fingerprint)
    const num=rep.pages.length
    counts[num]=(counts[num]||0)+1
    assert.ok(num>=3&&num<=6)
    inspect(rep.pages);inspect(guide.pages)
    assert.ok(rep.pages[0].some(c=>c.str===title))
    assert.equal(rep.pages[0].filter(c=>c.kind==='logo').length,1)
    assert.equal(rep.pages.flat().filter(c=>c.kind==='logo').length,1)
    const headingIds=order(d)
    for(const id of headingIds)assert.ok(rep.pages[rep.pageMap[id]-1].some(c=>c.str===sectionNames[id][0]))
    const gs=guide.pages.flat().filter(c=>c.kind==='text').map(c=>c.str)
    const indexes=headingIds.map(id=>gs.indexOf(sectionNames[id][0]))
    assert.ok(indexes.every((x,i)=>x>=0&&(!i||x>indexes[i-1])))
    assert.ok(rep.pages.flat().some(c=>c.str?.endsWith('n = '+ls.length)))
    assert.ok(gs.some(t=>t.endsWith('n = '+ls.length)))
    if(data)assert.ok(gs.includes('g = 4π² × '+ls[0]+' / T² ≈ '+fmt(data.rows[0].g)+' cm/s²'))
    const table=rep.pages[rep.pageMap.readings-1]
    assert.ok(table.some(c=>c.str==='T = t avg / '+cycles))
    assert.ok(gs.some(t=>t.endsWith('T = t avg / '+cycles)))
    assert.ok(rep.pages.flat().some(c=>c.str?.includes('Count '+cycles+' complete')))
    for(const val of cells(data,ls).flat().filter(Boolean))assert.ok(table.some(c=>c.str===val))
    for(const [suffix,doc] of [['en',rep],['ar',guide]])await fs.writeFile('qa/batch/'+i+'-'+suffix+'.pdf',doc.bytes)
    if((i+1)%10===0)console.log(i+1,counts)
  }catch(e){console.error(i,d);throw e}
}
assert.equal(new Set(recent.map(f=>JSON.stringify(f))).size,count)
const result={count,counts,minimumDistance:Math.min(...min),medianMs:Math.round(times.sort((a,b)=>a-b)[Math.floor(count/2)])}
console.log(result)
await fs.writeFile('qa/metrics.json',JSON.stringify(result))
