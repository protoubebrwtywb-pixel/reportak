// Integer PRNG. A saved seed regenerates a design independently of navigation.
function random(seed){
  return ()=>{
    seed=(seed+0x6D2B79F5)|0
    let n=Math.imul(seed^seed>>>15,1|seed)
    n^=n+Math.imul(n^n>>>7,61|n)
    return ((n^n>>>14)>>>0)/4294967296
  }
}
export const nextSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const align=['left','center','right']
const type=['ptserif','lora','arimo']
export function design(seed){
  const rand=random(seed), pick=a=>a[Math.floor(rand()*a.length)]
  const n=(min,max)=>min+Math.floor(rand()*(max-min+1))
  const body=pick(type), heading=pick(type)
  const density=rand()
  const size=+(10.6+density*3.1+(body==='ptserif'?0.2:0)).toFixed(2)
  const mix=(lo,hi)=>Math.round(lo+(hi-lo)*(0.74*density+0.26*rand()))
  return {seed,body,heading,margin:mix(41,64),top:n(48,66),size,lead:mix(120,154)/100,
    title:n(29,40),head:mix(15,21),gap:mix(4,13),logo:n(75,112),emblem:pick(align),
    affiliation:pick(align),titleAlign:pick(align),people:pick(align),pair:n(0,1),
    titleFirst:n(0,1),yearFirst:n(0,1),logoAbove:n(0,1),rule:n(0,2),
    accent:n(1,14),table:n(0,3),row:mix(20,33),figure:mix(108,158),figureSide:n(0,1),
    graph:mix(150,259),graphWidth:n(79,100)/100,graphAlign:pick(align),
    section:n(0,2),order:n(0,3),explain:n(0,1),words:Array.from({length:8},()=>n(0,2))}
}
const features=['body','heading','emblem','affiliation','titleAlign','people','pair','titleFirst','yearFirst','logoAbove','rule','accent','table','figureSide','graphAlign','section','order']
const numeric={margin:23,top:18,size:3.3,lead:0.34,title:11,head:6,gap:9,logo:37,figure:50,graph:109,row:13,graphWidth:0.21}
export function fingerprint(d){return [...features,...Object.keys(numeric)].map(k=>d[k])}
export function distance(a,b){
  let total=0
  for(let i=0;i<features.length;i++) total+=(a[i]!==b[i])*(i<8?2:1)
  Object.values(numeric).forEach((span,i)=>{const j=i+features.length;total+=Math.abs(a[j]-b[j])/span})
  return total/(a.length+8)
}
// Maximise the minimum distance to recent designs. No names, data, or global tracking.
export function choose(recent,seed=nextSeed()){
  let best,score=-1
  for(let i=0;i<(recent.length?48:1);i++){
    const d=design((seed+i*2654435761)>>>0), f=fingerprint(d)
    const s=Math.min(1,...recent.map(x=>distance(f,x)))
    if(s>score){score=s;best=d}
  }
  return best
}
export function paginate(blocks,capacity){
  // Optimal contiguous partition with indivisible blocks and preferred section breaks.
  const count=blocks.length, dp=Array(count+1).fill(Infinity), prev=[]
  dp[0]=0
  for(let i=0;i<count;i++){
    let used=0
    for(let j=i;j<count;j++){
      used+=blocks[j].h+(j>i?blocks[j].gap:0)
      if(used>capacity) break
      if(blocks[j].keep&&j<count-1) continue
      const cost=dp[i]+1.4+6*(1-used/capacity)**2+(blocks[j+1]?.continuation?0.11:0)
      if(cost<dp[j+1]){dp[j+1]=cost;prev[j+1]=i}
    }
  }
  if(!isFinite(dp[count])) throw Error('تعذر توزيع المحتوى على الصفحات.')
  const pages=[]
  for(let i=count;i>0;i=prev[i]) pages.unshift(blocks.slice(prev[i],i))
  return pages
}
