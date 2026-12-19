import {printer,W,H} from './pdf.js'
import {guideTitle,sectionNames} from './pendulum.js'
import {lesson} from './lesson.js'
import {graph} from './illustrations.js'
import {paginate} from './design.js'

export async function renderGuide({info,training,data,lengths,cycles},report){
  const p=await printer([],guideTitle)
  const m=48,w=W-2*m,ar='vazirmatn400',strong='vazirmatn700'
  const blocks=[]
  for(const section of lesson(report.design,data,training,lengths,data?.cycles??cycles)){
    const {id,start}=section
    const items=[]
    let h=0
    function para(s,size=12.6,key=ar,color=false){
      for(const line of p.wrap(s,key,size,w)){
        p.text(items,line,key,size,0,h+size,w,'right',color)
        h+=size*1.66
      }
    }
    if(!blocks.length){
      para(guideTitle,20,strong,true)
      if(info.student)para(info.student,13,strong)
      para(training?'بيانات تدريبية قابلة للتعديل، لا تمثّل قياسات الطالب.':data?'هذا الشرح مبني على القراءات المدخلة في جدولك.':'نسخة بجدول فارغ من دون نتائج تجريبية.',12,ar,training)
      h+=10
    }
    if(start){
      const [en,arab]=sectionNames[id]
      p.text(items,arab+'   |   صفحة '+report.pageMap[id]+' من التقرير',strong,15,0,h+16,w,'right',true)
      p.text(items,en,'arimo700',10,0,h+16,w)
      h+=29
    }
    for(const item of section.items){
      if(typeof item==='string')para(item)
      else if(item.sub)para(item.sub,14,strong,true)
      else {
        const key='arimo400', size=Math.min(12.1,(w-1)/p.width(item.math,key,1))
        p.text(items,item.math,key,size,0,h+size+1,w,'center')
        h+=size*1.6
      }
      h+=3.5
    }
    blocks.push({items,h,gap:14,id})
  }
  const pages=paginate(blocks,H-105)
  pages.forEach((b,i)=>{
    const page=p.page()
    p.text(page,'The Simple Pendulum','arimo700',9.5,m,32,w)
    p.text(page,training?'دليل المناقشة   |   بيانات تدريبية':data?'دليل المناقشة   |   القياسات المختبرية':'دليل المناقشة   |   جدول فارغ',strong,10,m,32,w,'right',true)
    const used=b.reduce((t,v)=>t+v.h,0)
    const space=H-105-used
    const chart=b.some(block=>block.id==='graph')&&space>213?Math.min(276,space-28):0
    const gap=Math.min(32,(space-chart)/Math.max(1,b.length-1))
    let y=54
    for(const block of b){
      p.place(page,block.items,m,y)
      y+=block.h
      if(block.id==='graph'&&chart){
        const plot=[]
        graph(p,plot,{...report.design,graphAlign:'center',graphWidth:0.91,graph:chart-10},data,w,lengths)
        p.place(page,plot,m,y+8)
        y+=chart
      }
      y+=gap
    }
    p.text(page,(i+1)+' / '+pages.length,'arimo400',10,m,H-28,w,'center')
  })
  return p.finish()
}
