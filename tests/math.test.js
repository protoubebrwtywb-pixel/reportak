import test from 'node:test'
import assert from 'node:assert/strict'
import {compute,example,lengths,parseTime} from '../src/physics.js'
import {design,choose,distance,fingerprint,paginate} from '../src/design.js'
const close=(x,y,e=1e-8)=>assert.ok(Math.abs(x-y)<e,`${x} != ${y}`)
test('ideal pendulum at 981 cm/s²',()=>{
 const result=compute(lengths.map(l=>Array(2).fill(40*Math.PI*Math.sqrt(l/981))))
 close(result.avg,981);close(result.m,4*Math.PI**2/981);close(result.bySlope,981)
 close(result.sd,0);close(result.intercept,0);close(result.r2,1)
})
test('closed-form spread for identical times and invalid slope',()=>{
 const result=compute(lengths.map(()=>[39,41]))
 close(result.rows[0].T,2);close(result.avg,75*Math.PI**2)
 close(result.variance,1750/6*Math.PI**4);close(result.sd,Math.sqrt(result.variance))
 assert.equal(result.bySlope,null)
 assert.equal(compute(example.toReversed()).bySlope,null)
 assert.equal(compute(null),null)
 assert.throws(()=>compute([[1,2]]))
})
test('manual times and input locales',()=>{
 const {rows}=compute(example)
 close(rows[0].t,40.15);close(rows[0].q,4.03005625)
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
