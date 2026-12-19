import {printer,W,H} from './pdf.js'
import {order,academic,content,sectionNames,title,modeText,stages,enrichment} from './pendulum.js'
import {paginate,fingerprint} from './design.js'
import {apparatus,graph,table,normal,bold} from './illustrations.js'
const coord=(side,w)=>side==='left'?0:side==='right'?w:w/2

function cover(p,d,info,a,training){
  const page=p.page(), margin=d.margin+5, w=W-2*margin
  const main=d.heading+'700', body=d.body+'400'
  const logo=info.logo!==false
  function compose(scale){
    const group=()=>({items:[],h:0})
    function line(g,str,key,size,align,color=false,width=w,offset=0){
      size*=scale
      const lines=p.wrap(str,key,size,width)
      for(const t of lines){
        p.text(g.items,t,key,size,offset,g.h+size,width,align,color);g.h+=size*1.42
      }
    }
    const organisation=group(), heading=group(), persons=group(), details=group()
    const side=logo&&!d.logoAbove&&d.emblem!=='center', emblem=d.logo*scale
    const cols=side?w-emblem-22:w
    if(logo&&!side)organisation.h=emblem+15
    const names=academic(info)
    names.forEach((name,i)=>line(organisation,name,i?body:main,[20,16,14][i],logo&&!side?d.emblem:d.affiliation,i===0&&!!(d.accent&1),cols,side&&d.emblem==='left'?emblem+22:0))
    if(side&&organisation.h<emblem){
      for(const item of organisation.items)item.y+=(emblem-organisation.h)/2
    }
    if(logo){
      organisation.items.push({kind:'logo',x:coord(d.emblem,w-emblem),y:side?Math.max(0,(organisation.h-emblem)/2):0,w:emblem})
      organisation.h=Math.max(organisation.h,emblem)
    }
    line(heading,'MEDICAL PHYSICS LABORATORY',bold,11.5,d.titleAlign,!(d.accent&2))
    heading.h+=7
    line(heading,title,main,Math.min(d.title,(w-2)/p.width(title,main,1)),d.titleAlign,!!(d.accent&2))
    if(d.rule!==0){
      const length=d.rule===1?w:Math.min(w,heading.items.at(-1).w)
      const x=coord(d.titleAlign,w-length)
      p.line(heading.items,x,heading.h+4,x+length,heading.h+4,1,d.rule===1)
      heading.h+=8
    }
    if(training||!a){heading.h+=7;line(heading,training?'PRACTICE DATA ONLY  /  NOT STUDENT MEASUREMENTS':'BLANK LABORATORY WORKSHEET',bold,10.5,d.titleAlign,true)}
    const pair=d.pair&&[info.student,info.supervisor].every(t=>!t||p.wrap(t,body,16*scale,w/2-15).length<=3)
    const blocks=[['Student',info.student],['Supervisor',info.supervisor]]
    if(pair&&d.yearFirst)blocks.reverse()
    for(const [index,[label,val]] of blocks.entries()){
      const g=group(), span=pair?w/2-15:w
      line(g,label,bold,11.5,d.people,!!(d.accent&4),span)
      g.h+=5
      line(g,val||'__________________',body,16,d.people,false,span)
      p.place(persons.items,g.items,pair?index*(span+30):0,pair?0:persons.h)
      persons.h=pair?Math.max(persons.h,g.h):persons.h+g.h+(index?0:20)
    }
    const meta=['Stage  /  '+(stages[info.stage]||stages[0])+(info.group?'      Group  /  '+info.group:''),'Academic year  /  '+info.year]
    if(d.yearFirst)meta.reverse()
    for(const str of meta)line(details,str,body,13.5,d.people,!!(d.accent&8))
    return [...(d.titleFirst?[heading,organisation]:[organisation,heading]),persons,details]
  }
  let groups,free
  for(let s=1;s>=0.6;s-=0.05){
    groups=compose(s)
    free=H-2*d.top-groups.reduce((sum,g)=>sum+g.h,0)
    if(free>72)break
  }
  if(free<55)throw Error('اختصر أسماء الجهات في الغلاف قليلاً.')
  let y=d.top+free*0.13
  groups.forEach((g,i)=>{p.place(page,g.items,margin,y);y+=g.h+free*[0.24,0.30,0.20,0][i]})
}

function typeset(p,d,sections,data,only){
  const width=W-2*d.margin, key=d.body+'400',hkey=d.heading+'700'
  const blocks=[]
  for(const id of order(d)){
    if(only&&id!==only)continue
    const parts=id==='readings'?[id,'calculation']:id==='discussion'?[id,'errors']:[id]
    for(const part of parts){
      const items=[]
      let h=0
      function paragraph(t,font,size,align='left',red=false,leading=d.lead){
        const lines=p.wrap(t,font,size,width)
        for(const s of lines){p.text(items,s,font,size,0,h+size,width,align,red);h+=size*leading}
      }
      if(part===id){
        const name=sectionNames[id][0]
        paragraph(name,hkey,d.head,d.section===2?'center':'left',d.section!==1,1.28)
        if(d.section===1)p.line(items,0,h+1,width,h+1,0.85,true)
        h+=d.gap
      }
      for(const [i,item] of sections[part].entries()){
        if(i)h+=item.sub?d.gap:Math.max(4,d.gap*0.61)
        if(typeof item==='string')paragraph(item,key,id==='refs'?Math.min(11,d.size):d.size)
        else if(item.sub)paragraph(item.sub,hkey,d.size+0.65,'left',d.section===1)
        else if(item.math){
          const size=Math.min(d.size+0.3,(width-2)/p.width(item.math,normal,1))
          p.text(items,item.math,normal,size,0,h+size,width,'center',!!(d.accent&4));h+=size*1.47
        }else{
          const fig=[]
          const height=item.apparatus?apparatus(p,fig,d,item.apparatus,width):item.table?table(p,fig,d,data,width,item.ls,item.count):graph(p,fig,d,data,width,item.ls)
          p.place(items,fig,0,h+2);h+=height+5
        }
      }
      blocks.push({id,items,h,continuation:part!==id,keep:part==='conclusion',gap:d.gap+7})
    }
  }
  return blocks
}
export async function renderReport({design,info,data,training=false,lengths,cycles}){
  const p=await printer([design.body+'400',design.heading+'700'],title,info.logo!==false)
  const sections=content(design,data,training,lengths,data?.cycles??cycles)
  let d={...design},pages,capacity
  for(let attempt=0;attempt<=5;attempt++){
    capacity=H-d.top-55
    pages=paginate(typeset(p,d,sections,data),capacity)
    if(pages.length<=5)break
    d={...d,size:Math.max(10.5,d.size-0.45),lead:Math.max(1.29,d.lead-0.04),gap:Math.max(6,d.gap-1),row:Math.max(22,d.row-2)}
  }
  if(pages.length>5||pages.length<2)throw Error('تعذر ضبط عدد الصفحات.')
  cover(p,d,info,data,training)
  const pageMap={}
  pages.forEach((blocks,index)=>{
    const page=p.page(),w=W-2*d.margin
    p.text(page,title,bold,9.5,d.margin,d.top-24,w)
    p.text(page,modeText(data,training),normal,9.5,d.margin,d.top-24,w,'right',training)
    let used=blocks.reduce((s,b,i)=>s+b.h+(i?b.gap:0),0)
    // Expand a short page with a complete derivation or an actual measurement check.
    for(const b of blocks){
      if(capacity-used<120||!enrichment[b.id]||b.continuation)continue
      const extended={...sections,[b.id]:[...sections[b.id],...enrichment[b.id]]}
      const proposed=typeset(p,d,extended,data,b.id)[0]
      if(proposed.h-b.h<capacity-used-12){
        used+=proposed.h-b.h
        Object.assign(b,proposed)
      }
    }
    // Increase cell height before leaving a deep blank area below a table.
    const tab=blocks.find(b=>b.id==='readings'&&!b.continuation)
    if(tab&&capacity-used>84){
      const row=Math.min(39,d.row+Math.floor((capacity-used-32)/(sections.readings.find(item=>item.table).ls.length+1)))
      const expanded=typeset(p,{...d,row},sections,data,'readings')[0]
      used+=expanded.h-tab.h
      Object.assign(tab,expanded)
    }
    // A graph on a short page gets additional plotting area, with the same scales and points.
    const plot=blocks.find(b=>b.id==='graph')
    let consumed=0
    if(plot&&capacity-used>46){
      const larger=typeset(p,{...d,graph:d.graph+Math.floor(Math.min(128,capacity-used-15))},sections,data,'graph')[0]
      consumed=larger.h-plot.h
      Object.assign(plot,larger)
    }
    const extra=Math.min(27,(capacity-used-consumed)/Math.max(1,blocks.length-1))
    let y=d.top
    blocks.forEach((b,i)=>{
      if(i)y+=b.gap+extra
      pageMap[b.id]??=index+2
      p.place(page,b.items,d.margin,y)
      y+=b.h
    })
    p.text(page,(index+2)+' / '+(pages.length+1),normal,10,d.margin,H-29,w,d.section===2?'center':'right')
  })
  return {...await p.finish(),pageMap,design:d,fingerprint:fingerprint(d)}
}
