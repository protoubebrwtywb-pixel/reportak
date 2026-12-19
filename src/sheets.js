import {cycles,manualLengths,parseCycles,cells,lengths,example,compute,parseTime,parseLength,maxRows} from './physics.js'
import {icon} from './icons.js'

const $=id=>document.getElementById(id)
const practice=()=>({...fresh(0),rows:lengths.map((l,i)=>[String(l),...example[i].map(t=>t.toFixed(2))])})
const emptyRows=ls=>ls.map(l=>[String(l),'',''])
const fresh=id=>({id,preset:String(cycles),custom:'',rows:emptyRows(lengths)})

// Only the selected sheet feeds the preview. Blank mode masks times without erasing them.
export function sheetEditor(onChange){
  let sheets,active,seq,mode,training
  const current=()=>mode==='example'?training:active
  const tbody=$('times'),picker=$('sheet')
  const modes=document.querySelectorAll('[data-mode]')
  function reset(){
    mode='own';training=practice()
    active=fresh(seq=1)
    sheets=[active]
    draw()
  }
  function draw(){
    const demo=mode==='example', blank=mode==='empty'
    const {rows,preset,custom,removed}=current()
    $('cycles').value=preset
    $('customCycles').hidden=preset!=='custom'
    $('customCycles').value=custom
    $('customCycles').removeAttribute('aria-invalid')
    modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
    $('modeHint').hidden=mode==='own'
    $('modeHint').textContent=demo?'تقدر تعدّل هذا المثال للتدريب. ستبقى الملفات موسومة بالتدريب. لتقريرك الفعلي اختر «قراءاتي».':'عدّل الأطوال لطباعة جدول فارغ. تبقى أزمنتك محفوظة في «قراءاتي» ما دمت في هذه الصفحة.'
    $('sheets').hidden=demo
    $('restoreExample').hidden=!demo
    picker.replaceChildren(...sheets.map(s=>new Option('جدول '+s.id,String(s.id),false,s===active)))
    $('sheetHint').textContent=sheets.length>1?'التقرير والدليل للجدول المحدد فقط. تبقى الجداول هنا حتى تغلق الصفحة أو تبدأ تقريراً جديداً.':'عدّل الطول بالسنتيمتر أو أضف صفاً لكل قياس جديد.'
    $('rowCount').textContent=rows.length+' من '+maxRows
    $('addRow').disabled=rows.length>=maxRows
    $('undoRow').hidden=!removed
    tbody.replaceChildren()
    rows.forEach((values,i)=>{
      const tr=tbody.insertRow()
      values.forEach((val,j)=>{
        const field=document.createElement('input')
        field.dir='ltr';field.inputMode='decimal';field.placeholder='—'
        field.className=j?'time':'length'
        field.enterKeyHint=i===rows.length-1&&j===2?'done':'next'
        field.disabled=blank&&j>0
        field.value=blank&&j?'':val
        field.setAttribute('aria-label',['الطول بالسنتيمتر','الزمن الأول بالثواني','الزمن الثاني بالثواني'][j]+'، الصف '+(i+1))
        field.oninput=()=>{values[j]=field.value}
        tr.insertCell().append(field)
      })
      const del=document.createElement('button')
      del.type='button';del.disabled=rows.length===1
      del.title='حذف الصف '+(i+1);del.setAttribute('aria-label',del.title)
      del.innerHTML='<i>'+icon('trash')+'</i>'
      del.onclick=()=>{
        current().removed={i,values:rows.splice(i,1)[0]}
        update()
      }
      tr.insertCell().append(del)
    })
  }
  function update(){draw();onChange(true)}
  modes.forEach(b=>b.onclick=()=>{mode=b.dataset.mode;update()})
  $('restoreExample').onclick=()=>{training=practice();update()}
  $('cycles').onchange=()=>{
    const sheet=current()
    sheet.preset=$('cycles').value
    // Only replace untouched defaults. Never reinterpret a length by moving its times to a different row.
    if(!sheet.removed&&[lengths,manualLengths].some(ls=>JSON.stringify(sheet.rows)===JSON.stringify(emptyRows(ls)))){
      if(sheet.preset!=='custom')sheet.rows=emptyRows(sheet.preset==='20'?manualLengths:lengths)
    }
    update()
    if(sheet.preset==='custom')$('customCycles').focus()
  }
  $('customCycles').oninput=()=>{current().custom=$('customCycles').value}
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
    current().rows.push(['','',''])
    if(current().rows.length===maxRows)delete current().removed
    update();tbody.lastElementChild.querySelector('input').focus()
  }
  $('undoRow').onclick=()=>{
    const {i,values}=current().removed
    current().rows.splice(i,0,values);delete current().removed;update()
  }
  function read(validate=false){
    let count
    const {rows,preset,custom}=current()
    try{count=parseCycles(preset==='custom'?custom:preset)}
    catch(e){
      $('timingHint').textContent='حدّد عدد الذبذبات لكل محاولة.'
      if(validate){$('customCycles').setAttribute('aria-invalid','true');$('customCycles').focus()}
      throw e
    }
    $('timingHint').textContent='سجّل الوقت الكلي بالثواني لعدد '+count+' من الذبذبات الكاملة، مرتين لكل طول. الموقع يقسم المتوسط على '+count+'.'
    const hasTimes=mode!=='empty'&&rows.some(([,a,b])=>a.trim()||b.trim())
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
      try{data=compute(rows.map((_,i)=>[parse(i,1),parse(i,2)]),ls,count)}
      catch(e){if(validate)throw e;partial=true}
    }
    return {cycles:count,lengths:ls,data,partial,training:mode==='example'&&!!data,sheetId:mode!=='example'&&sheets.length>1?active.id:null}
  }
  function showResults(data){
    const body=$('calculated')
    body.replaceChildren()
    for(const values of cells(data)){
      const row=body.insertRow()
      for(const v of values)row.insertCell().textContent=v
    }
    $('formula').textContent='t avg = (t₁ + t₂) / 2      ·      T = t avg / '+data.cycles
    $('results').hidden=false
  }
  reset()
  return {reset,read,showResults}
}
