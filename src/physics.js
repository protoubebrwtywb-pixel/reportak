export const lengths = [20,30,40,50,60]
export const manualLengths = [100,90,80,70,60,50]
export const cycles = 10
export const example = [[9.11,8.79],[10.96,10.94],[12.31,11.44],[14.45,14.21],[15.40,15.20]]
const factor = 4*Math.PI**2
const mean = a => a.reduce((s,x)=>s+x,0)/a.length
export const digits = s => String(s).replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)&15)).replace(/[٫,،]/g,'.')
export function parseTime(input){
  const s=digits(input).trim()
  if (!/^\d{1,3}(\.\d{1,4})?$/.test(s)||Number(s)<=0) throw Error('أدخل زمناً موجباً بالثواني، حتى ٤ منازل عشرية.')
  return Number(s)
}
export const maxRows=20
export function parseLength(input){
  const s=digits(input).trim()
  if(!/^\d{1,4}(\.\d{1,3})?$/.test(s)||Number(s)<=0)throw Error('أدخل طولاً موجباً بالسنتيمتر، حتى ٤ أرقام و٣ منازل عشرية.')
  return Number(s)
}
export function parseCycles(value){
  const s=digits(value).trim()
  if(!/^\d{1,3}$/.test(s)||Number(s)<1)throw Error('أدخل عدد الذبذبات الكاملة من 1 إلى 999.')
  return Number(s)
}
export function compute(times,ls=lengths,count=cycles){
  const N=parseCycles(count)
  if (!times) return null
  if (!ls.length||ls.length>maxRows||ls.some(l=>!Number.isFinite(l)||l<=0))throw Error('راجع أطوال الجدول.')
  if (times.length!==ls.length||times.some(a=>a.length!==2||a.some(t=>!Number.isFinite(t)||t<=0))) throw Error('أكمل القراءتين لكل طول.')
  const rows=ls.map((L,i)=>{
    const [a,b]=times[i], t=(a+b)/2, T=t/N, q=T*T
    return {L,a,b,t,T,q,g:factor*L/q}
  })
  const avg=mean(rows.map(r=>r.g))
  // Descriptive variance of these determinations, divisor n as in the manual.
  const variance=mean(rows.map(r=>(r.g-avg)**2))
  const X=mean(ls), Y=mean(rows.map(r=>r.q))
  const xx=mean(ls.map(x=>(x-X)**2))
  const xy=mean(rows.map(r=>(r.L-X)*(r.q-Y)))
  const yy=mean(rows.map(r=>(r.q-Y)**2))
  const spread={cycles:N,rows,avg,variance,sd:Math.sqrt(variance)}
  if(Math.max(...ls)===Math.min(...ls))return {...spread,m:null,intercept:null,bySlope:null,r2:null}
  const m=yy===0||rows.every(r=>r.q===rows[0].q)?0:xy/xx, intercept=Y-m*X
  const valid=m>Number.EPSILON*Y
  const r2=yy>0?Math.min(1,xy*xy/(xx*yy)):null
  return {...spread,m,intercept,bySlope:valid?factor/m:null,r2}
}
export const fmt=(n,k=2)=>n==null?'N/A':(Math.abs(n)>=1e5||n!==0&&Math.abs(n)<0.5*10**(-k))?n.toExponential(3):n.toFixed(k)
export function rowLengths(data,blank=lengths){return data?data.rows.map(r=>r.L):blank}
export function cells(data,blank){
  return rowLengths(data,blank).map((l,i)=>{
    const r=data?.rows[i]
    return r?[l,r.a,r.b,Number(r.t.toFixed(5)),Number(fmt(r.T,6)),fmt(r.q,6)].map(String):[String(l),'','','','','']
  })
}

// Use the same visible section of the fitted line for the triangle and the worked slope.
export function slopeInterval(a,ls){
  const first=Math.min(...ls),hi=Math.max(...ls)
  if(!a?.bySlope||a.m*first+a.intercept>=0)return {lo:first,hi}
  const zero=-a.intercept/a.m
  const candidates=ls.filter(l=>l>zero&&l<hi)
  const lo=candidates.length?Math.min(...candidates):zero+(hi-zero)/4
  return {lo,hi}
}
