import fs from 'node:fs/promises'
import {design} from '../src/design.js'
import {compute,example} from '../src/physics.js'
import {renderReport} from '../src/report.js'
import {defaults} from '../src/pendulum.js'
globalThis.fetch=async path=>new Response(await fs.readFile('public/'+path))
const info={...defaults,year:'2026–2027',student:'نور محمّد أحمد عبد الله',supervisor:'Dr. Layla Ahmed',group:'B',stage:0}
const args={info,data:compute(example),training:true,design:design(58)}
await fs.mkdir('qa',{recursive:true})
const doc=await renderReport(args)
console.log(doc.bytes.length,doc.pageMap)
await fs.writeFile('qa/sample.pdf',doc.bytes)
import {renderGuide} from '../src/guide.js'
const lesson=await renderGuide(args,doc)
console.log(lesson.bytes.length,lesson.pages.length)
await fs.writeFile('qa/guide.pdf',lesson.bytes)
