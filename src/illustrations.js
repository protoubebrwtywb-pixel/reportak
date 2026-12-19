import {cells,fmt} from './physics.js'
export const normal='arimo400', bold='arimo700'
export function apparatus(p,out,d,items,w){
  const fw=d.figure, tx=d.figureSide?0:fw+15, left=d.figureSide?w-fw:0
  const key=d.body+'400', size=d.size, lead=size*d.lead
  const lines=items.map(t=>p.wrap(t,key,size,w-fw-16))
  const th=lines.flat().length*lead+2*d.gap, h=Math.max(fw,th)
  let y=(h-th)/2
  for(const list of lines){
    for(const line of list){p.text(out,line,key,size,tx,y+size,w-fw-16);y+=lead}
    y+=d.gap
  }
  const cx=left+fw*0.49, top=(h-fw)/2+9, len=fw*0.72, angle=0.44
  const dx=len*Math.sin(angle), dy=len*Math.cos(angle)
  const line=(a,b,c,e,dash=false)=>p.line(out,cx+a,top+b,cx+c,top+e,dash?0.65:1.15,false,dash)
  line(-24,0,24,0)
  for(let i=-23;i<23;i+=6)line(i,0,i+5,-5)
  line(0,0,0,len+5,true);line(0,0,-dx,dy,true);line(0,0,dx,dy)
  for(let j=-10;j<10;j++){
    const a=angle*j/10,b=a+angle/10
    line(len*Math.sin(a),len*Math.cos(a),len*Math.sin(b),len*Math.cos(b),true)
    if(j>=0)line(25*Math.sin(a),25*Math.cos(a),25*Math.sin(b),25*Math.cos(b))
  }
  p.dot(out,cx,top,2.5);p.dot(out,cx+dx,top+dy,7,true);p.dot(out,cx-dx,top+dy,6,false,true)
  p.text(out,'L',bold,11,cx+dx/2+5,top+dy/2,12)
  p.text(out,'θ',normal,10,cx+3,top+36,10)
  p.text(out,'Small angular swing',normal,9,left,top+fw-10,fw,'center')
  return h+2
}

export function table(p,out,d,a,w){
  const labels=['L','t₁','t₂','t mean','T','T²','g'],units=['cm','s','s','s','s','s²','cm/s²']
  const vals=cells(a),rh=d.row,hh=rh+10
  let size=Math.min(11.5,d.size-0.4)
  function widths(){
    return labels.map((v,i)=>Math.max(p.width(v,bold,size),p.width(units[i],normal,9),
      ...vals.map(row=>p.width(row[i],normal,size)))+10)
  }
  while(widths().reduce((s,n)=>s+n,0)>w&&size>8)size-=0.25
  const ws=widths(),spare=(w-ws.reduce((s,n)=>s+n))/7
  const height=hh+6*rh, grid=d.table===0||d.table===2
  let x=0
  for(let i=0;i<7;i++){
    const col=ws[i]+spare
    if(grid||i===1||i===4)p.line(out,x,0,x,height,0.55)
    p.text(out,labels[i],bold,size,x,hh/2-1,col,'center',d.table!==2)
    p.text(out,units[i],normal,9,x,hh/2+10,col,'center')
    for(let j=0;j<6;j++)p.text(out,vals[j][i],normal,size,x,hh+rh*(j+0.5)+size*0.34,col,'center',i===6&&d.table===2)
    x+=col
  }
  if(grid)p.line(out,w,0,w,height,0.55)
  p.line(out,0,0,w,0,1.1,d.table===1)
  for(let j=0;j<=6;j++){
    const y=hh+j*rh
    if(d.table!==3||!a||j%2===0)p.line(out,0,y,w,y,j===0||j===6?1:0.45,j===0&&d.table!==0)
  }
  return height
}
export function graph(p,out,d,a,w){
  const wide=w*d.graphWidth,h=d.graph, gap=w-wide
  const left=(d.graphAlign==='left'?0:d.graphAlign==='right'?gap:gap/2)+56
  const base=h-27, height=base-24, width=wide-84
  const x=v=>left+width*(v-40)/70
  const predicted=l=>a.m*l+a.intercept
  const max=a?Math.max(...a.rows.map(r=>r.q),predicted(50),predicted(100))*1.13:5
  const step=10**Math.floor(Math.log10(max)) / 2
  const cap=Math.ceil(max/step)*step
  const y=v=>base-height*v/cap
  p.line(out,left,base,left,18,1);p.line(out,left,base,left+width,base,1)
  p.text(out,'T² (s²)',bold,10,left-20,10,55)
  p.text(out,'L (cm)',bold,10,left+width-31,base+26,47)
  for(let i=0;i<=5;i++){
    const v=cap*i/5
    p.line(out,left-3,y(v),left+(i&&!a?width:0),y(v),a?0.7:0.38,false,!a)
    const label=v===0?'0':v<0.001||v>=10000?fmt(v,2).replace(/\.00e/,'e'):String(+v.toPrecision(4))
    p.text(out,label,normal,8.5,left-55,y(v)+3,49,'right')
  }
  for(let v=40;v<=110;v+=10){
    p.line(out,x(v),base+3,x(v),!a&&v>40?y(cap):base,a?0.6:0.4,false,!a)
    p.text(out,String(v),normal,9,x(v)-11,base+13,22,'center')
  }
  if(a){
    const low=predicted(50),high=predicted(100)
    const start=low<0?-a.intercept/a.m:50,end=high<0?-a.intercept/a.m:100
    p.line(out,x(start),y(Math.max(0,low)),x(end),y(Math.max(0,high)),1.25,true)
    for(const r of a.rows)p.dot(out,x(r.L),y(r.q),2.8)
    if(a.bySlope&&low>=0&&y(low)-y(high)>20){
      p.line(out,x(50),y(low),x(100),y(low),0.75,false,true)
      p.line(out,x(100),y(low),x(100),y(high),0.75,false,true)
      p.text(out,'C',bold,9,x(50)-13,y(low)+2,10)
      p.text(out,'A',bold,9,x(100)+6,y(high)-1,10)
      p.text(out,'B',bold,9,x(100)+6,y(low)+1,10)
    }
  }
  return h+1
}
