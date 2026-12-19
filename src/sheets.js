import {lengths,example,compute,parseTime,parseLength,maxRows} from './physics.js'
import {icon} from './icons.js'

const $=id=>document.getElementById(id)
const practice=lengths.map((l,i)=>[l,...example[i]].map(String))
const fresh=id=>({id,rows:lengths.map(l=>[String(l),'',''])})

// Only the selected sheet feeds the preview. Blank mode masks times without erasing them.
export function sheetEditor(onChange){
  let sheets,active,seq,mode
  const tbody=$('times'),picker=$('sheet')
  const modes=document.querySelectorAll('[data-mode]')
  function reset(){
    mode='own'
    active=fresh(seq=1)
    sheets=[active]
    draw()
  }
  function draw(){
    const demo=mode==='example', blank=mode==='empty'
    const rows=demo?practice:active.rows
    modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
    $('modeHint').hidden=mode==='own'
    $('modeHint').textContent=demo?'هذه أزمنة تدريبية من التقرير النموذجي. ستظهر كذلك في الملفين.':'عدّل الأطوال لطباعة جدول فارغ. تبقى أزمنتك محفوظة في «قراءاتي» ما دمت في هذه الصفحة.'
    for(const id of ['sheets','deleteColumn','rowTools'])$(id).hidden=demo
    picker.replaceChildren(...sheets.map(s=>new Option('جدول '+s.id,String(s.id),false,s===active)))
    $('sheetHint').textContent=sheets.length>1?'التقرير والدليل للجدول المحدد فقط. تبقى الجداول هنا حتى تغلق الصفحة أو تبدأ تقريراً جديداً.':'عدّل الطول بالسنتيمتر أو أضف صفاً لكل قياس جديد.'
    $('rowCount').textContent=rows.length+' من '+maxRows
    $('addRow').disabled=rows.length>=maxRows
    $('undoRow').hidden=!active.removed
    tbody.replaceChildren()
    rows.forEach((values,i)=>{
      const tr=tbody.insertRow()
      values.forEach((val,j)=>{
        const field=document.createElement('input')
        field.dir='ltr';field.inputMode='decimal';field.placeholder='—'
        field.className=j?'time':'length'
        field.enterKeyHint=i===rows.length-1&&j===2?'done':'next'
        field.disabled=demo||(blank&&j>0)
        field.value=blank&&j?'':val
        field.setAttribute('aria-label',['الطول بالسنتيمتر','الزمن الأول بالثواني','الزمن الثاني بالثواني'][j]+'، الصف '+(i+1))
        field.oninput=()=>{values[j]=field.value}
        tr.insertCell().append(field)
      })
      if(demo)return
      const del=document.createElement('button')
      del.type='button';del.disabled=rows.length===1
      del.title='حذف الصف '+(i+1);del.setAttribute('aria-label',del.title)
      del.innerHTML='<i>'+icon('trash')+'</i>'
      del.onclick=()=>{
        active.removed={i,values:rows.splice(i,1)[0]}
        update()
      }
      tr.insertCell().append(del)
    })
  }
  function update(){draw();onChange(true)}
  modes.forEach(b=>b.onclick=()=>{mode=b.dataset.mode;update()})
  picker.onchange=()=>{active=sheets.find(s=>s.id===Number(picker.value));update()}
  $('addSheet').onclick=()=>{
    active=fresh(++seq);sheets.push(active);update()
  }
  $('removeSheet').onclick=()=>{
    const i=sheets.indexOf(active)
    if(!confirm('حذف جدول '+active.id+' بكل أطواله وأزمنته؟'+(sheets.length===1?' سيُفتح جدول جديد فارغ.':'')))return
    sheets.splice(i,1)
    if(!sheets.length)sheets.push(fresh(++seq))
    active=sheets[Math.max(0,i-1)];update()
  }
  $('addRow').onclick=()=>{
    active.rows.push(['','',''])
    if(active.rows.length===maxRows)delete active.removed
    update();tbody.lastElementChild.querySelector('input').focus()
  }
  $('undoRow').onclick=()=>{
    const {i,values}=active.removed
    active.rows.splice(i,0,values);delete active.removed;update()
  }
  function read(validate=false){
    if(mode==='example')return {data:compute(example),training:true,lengths}
    const rows=active.rows
    const hasTimes=mode==='own'&&rows.some(([,a,b])=>a.trim()||b.trim())
    function parse(i,j){
      const value=rows[i][j]
      try{return j?parseTime(value):parseLength(value)}
      catch(e){
        if(validate){
          const field=tbody.rows[i].cells[j].firstChild
          field.setAttribute('aria-invalid','true');field.focus()
        }
        throw Error('الصف '+(i+1)+' — '+(j&&!value.trim()?'أكمل الزمنين أو احذف الصف.':e.message))
      }
    }
    const ls=rows.map((_,i)=>parse(i,0))
    let data=null,partial=false
    if(hasTimes){
      try{data=compute(rows.map((_,i)=>[parse(i,1),parse(i,2)]),ls)}
      catch(e){if(validate)throw e;partial=true}
    }
    return {lengths:ls,data,partial,training:false,sheetId:sheets.length>1?active.id:null}
  }
  reset()
  return {reset,read}
}
