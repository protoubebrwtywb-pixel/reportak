export const lengths = [100,90,80,70,60,50]
export const cycles = 20
export const example = [[40.1,40.2],[38,38.1],[35.9,36],[33.5,33.6],[31.1,31.2],[28.3,28.4]]
const factor = 4*Math.PI**2
const mean = a => a.reduce((s,x)=>s+x,0)/a.length
export const digits = s => String(s).replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)&15)).replace(/[٫,،]/g,'.')
export function parseTime(input){
  const s=digits(input).trim()
  if (!/^\d{1,3}(\.\d{1,4})?$/.test(s)||Number(s)<=0) throw Error('أدخل زمناً موجباً بالثواني، حتى ٤ منازل عشرية.')
  return Number(s)
}
export function compute(times){
  if (!times) return null
  if (times.length!==6||times.some(a=>a.length!==2||a.some(t=>!Number.isFinite(t)||t<=0))) throw Error('أكمل القراءتين لكل طول.')
  const rows=lengths.map((L,i)=>{
    const [a,b]=times[i], t=(a+b)/2, T=t/cycles, q=T*T
    return {L,a,b,t,T,q,g:factor*L/q}
  })
  const avg=mean(rows.map(r=>r.g))
  // Descriptive variance of these six determinations, divisor n as in the manual.
  const variance=mean(rows.map(r=>(r.g-avg)**2))
  const X=mean(lengths), Y=mean(rows.map(r=>r.q))
  const xx=mean(lengths.map(x=>(x-X)**2))
  const xy=mean(rows.map(r=>(r.L-X)*(r.q-Y)))
  const yy=mean(rows.map(r=>(r.q-Y)**2))
  const m=xy/xx, intercept=Y-m*X
  const valid=m>Number.EPSILON*Y
  const r2=yy>0?Math.min(1,xy*xy/(xx*yy)):null
  return {rows,avg,variance,sd:Math.sqrt(variance),m,intercept,bySlope:valid?factor/m:null,r2}
}
export const fmt=(n,k=2)=>n==null?'N/A':(Math.abs(n)>=1e5||n!==0&&Math.abs(n)<0.5*10**(-k))?n.toExponential(3):n.toFixed(k)
export function cells(data){
  return lengths.map((l,i)=>{
    const r=data?.rows[i]
    return r?[l,r.a,r.b,Number(r.t.toFixed(5)),fmt(r.T,5),fmt(r.q,5),fmt(r.g)].map(String):[String(l),'','','','','','']
  })
}
