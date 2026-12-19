import test from 'node:test'
import assert from 'node:assert/strict'
import {compute,example,lengths,manualLengths,parseCycles,slopeInterval,parseTime,parseLength,cells} from '../src/physics.js'
import {lengthAxis} from '../src/illustrations.js'
import {design,choose,distance,fingerprint,paginate} from '../src/design.js'
const close=(x,y,e=1e-8)=>assert.ok(Math.abs(x-y)<e,`${x} != ${y}`)
test('ideal pendulum at 981 cm/s²',()=>{
 const result=compute(lengths.map(l=>Array(2).fill(20*Math.PI*Math.sqrt(l/981))))
 close(result.avg,981);close(result.m,4*Math.PI**2/981);close(result.bySlope,981)
 close(result.sd,0);close(result.intercept,0);close(result.r2,1)
})
test('closed-form spread for identical times and invalid slope',()=>{
 const result=compute(manualLengths.map(()=>[39,41]),manualLengths,20)
 close(result.rows[0].T,2);close(result.avg,75*Math.PI**2)
 close(result.variance,1750/6*Math.PI**4);close(result.sd,Math.sqrt(result.variance))
 assert.equal(result.bySlope,null)
 assert.equal(compute(example.toReversed()).bySlope,null)
 assert.equal(compute(null),null)
 assert.throws(()=>compute([[1,2]]))
})
test('manual times and input locales',()=>{
 const {rows}=compute(example)
 close(rows[0].t,8.95);close(rows[0].q,0.801025)
 close(parseTime('٤٠٫١٥'),40.15);close(parseTime('۳۱,۲'),31.2)
 for(const t of ['0','-2','1e4','Infinity','', '1.5.1']) assert.throws(()=>parseTime(t))
})
test('deterministic variation and packing',()=>{
 const a=design(19);assert.deepEqual(a,choose([],19))
 assert.ok(distance(fingerprint(a),fingerprint(choose([fingerprint(a)],19)))>0.4)
 const b=[22,33,24,28].map(h=>({h,gap:2}))
 assert.equal(paginate(b,60).length,2)
 assert.throws(()=>paginate(b,20))
})

test('custom lengths, arbitrary order, duplicate rows and a single point',()=>{
  const ls=[33.5,132.725,78,33.5]
  const a=compute(ls.map(l=>[4*Math.sqrt(l),4*Math.sqrt(l)]),ls,20)
  close(a.avg,100*Math.PI**2);close(a.bySlope,a.avg);close(a.m,.04)
  assert.deepEqual(cells(a).map(row=>+row[0]),ls)
  assert.deepEqual(cells(null,ls).map(row=>+row[0]),ls)
  for(const list of [[33.5],[80.2,80.2,80.2]]){
    const b=compute(list.map(()=>[22,23]),list)
    assert.equal(b.m,null);assert.equal(b.bySlope,null)
    assert.ok(Number.isFinite(b.avg))
  }
  close(parseLength('١٢٥٫٥'),125.5)
  for(const s of ['-1','0','1.2.3','','1.2222','12345'])assert.throws(()=>parseLength(s))
  assert.throws(()=>compute([[30,31]],[0]))
  assert.throws(()=>compute([],[]))
})
test('chart covers all editable lengths and has distinct ticks',()=>{
  for(const ls of [lengths,[0.001],[9999.998,9999.999],[1,500],[60.2,60.2],[110,35.7,75]]){
    const {min,max,ticks}=lengthAxis(ls)
    assert.ok(Math.min(...ls)>=min&&Math.max(...ls)<=max&&max>min)
    assert.equal(ticks.length,new Set(ticks).size)
  }
})

test('classroom measurements use full precision and the selected count',()=>{
 const a=compute(example)
 assert.equal(a.cycles,10)
 assert.deepEqual(lengths,[20,30,40,50,60])
 for(const [i,t] of [8.95,10.95,11.875,14.33,15.3].entries()){
   close(a.rows[i].t,t);close(a.rows[i].T,t/10);close(a.rows[i].q,(t/10)**2)
   assert.equal(cells(a)[i].length,6)
 }
 close(a.m,.03934214);close(a.bySlope,1003.4639092931252)
 for(const n of [1,15,20,999]){
   const b=compute(example,lengths,n)
   close(b.rows[0].T,8.95/n);close(b.avg/a.avg,(n/10)**2);close(b.bySlope/a.bySlope,(n/10)**2)
 }
 assert.equal(parseCycles('١٥'),15)
 for(const v of ['1.5',0,'-5',1000,''])assert.throws(()=>parseCycles(v))
})
test('triangle uses points on the visible fit when the intercept clips the line',()=>{
 const ls=[25,20,15,10,5]
 const a=compute([[10.03,9.47],[7.57,8.85],[5.38,6.03],[3.88,3.62],[1.48,1.25]],ls)
 const {lo,hi}=slopeInterval(a,ls)
 assert.equal(lo,10);assert.equal(hi,25)
 assert.ok(a.m*lo+a.intercept>0)
})
