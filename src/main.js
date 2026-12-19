import './style.css'
import {iconsInit,icon} from './icons.js'
import {defaults} from './pendulum.js'
import {lengths,example,compute,parseTime,fmt} from './physics.js'
import {choose,fingerprint} from './design.js'
import {delivery} from './delivery.js'

const $=id=>document.getElementById(id), all=selector=>Array.from(document.querySelectorAll(selector))
iconsInit()
const form=$('form')
const now=new Date(),start=now.getFullYear()-(now.getMonth()<8?1:0)
for(const [k,v] of Object.entries({...defaults,year:start+'–'+(start+1)}))form.elements[k].defaultValue=v
$('times').innerHTML=lengths.map((l,i)=>'<tr><td>'+l+'</td>'+[0,1].map(j=>
  '<td><input dir="ltr" aria-label="الزمن '+(j?'الثاني':'الأول')+' لطول '+l+' سم" placeholder="—" inputmode="decimal" maxlength="8" enterkeyhint="'+(i===5&&j?'done':'next')+'"></td>').join('')+'</tr>').join('')
const inputs=all('#times input'), panels=all('.panel')
let step=0, mode='own',saved=[],selection,history=[],cache,packageLinks,active,page=1,drawId=0,revision=0,timer,locked=false
const generator=import('./report.js'),viewer=import('./viewer.js')
function newDesign(){
  selection=choose(history)
  history=[...history.slice(-63),fingerprint(selection)]
}
function identity(validate=false){
  const info={}
  for(const field of all('#identity input,#identity select')){
    const s=field.value.normalize().replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ')
    if(validate&&((!s&&field.required)||(s&&!/[\p{L}\p{N}]/u.test(s)))){
      field.setAttribute('aria-invalid','true');field.focus()
      throw Error('أكمل الحقل المحدد بحروف أو أرقام قبل المتابعة.')
    }
    info[field.name]=s
  }
  info.logo=!info.university||[defaults.university,'Al-Qasim Green University'].some(n=>n.toLowerCase()===info.university.toLowerCase())
  $('other').hidden=info.logo
  return info
}
function readings(validate=false){
  if(mode==='example')return compute(example)
  if(mode==='empty'||!inputs.some(i=>i.value.trim()))return null
  const times=[]
  for(const [i,field] of inputs.entries()){
    try{
      const val=parseTime(field.value)
      if(i%2===0)times.push([])
      times.at(-1).push(val)
    }catch(e){
      if(!validate)return null
      field.setAttribute('aria-invalid','true');field.focus()
      throw Error(field.value.trim()?e.message:'أكمل القراءتين لكل طول، أو اختر «جدول فارغ».')
    }
  }
  return compute(times)
}
function args(){return {info:identity(),data:readings(),training:mode==='example',design:selection}}
function problem(msg=''){$('problem').textContent=msg;$('problem').hidden=!msg}
function release(){
  packageLinks?.release();packageLinks=null
  for(const id of ['english','arabic','archive'])$(id).removeAttribute('href')
  $('manualCopy').hidden=true
}
function setMode(next){
  if(mode==='own')saved=inputs.map(f=>f.value)
  mode=next
  inputs.forEach((f,i)=>{
    f.value=mode==='example'?example.flat()[i]:mode==='own'?(saved[i]||''):''
    f.disabled=mode!=='own';f.removeAttribute('aria-invalid')
  })
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
  $('modeHint').hidden=mode==='own'
  $('modeHint').textContent=mode==='example'?'هذه أزمنة تدريبية من التقرير النموذجي. ستظهر كذلك في الملفين.':'ستحصل على جدول ومحاور فارغة دون نتائج تجريبية.'
  change(true)
}
function switchStep(n,scroll=true){
  problem();step=n
  all('[data-step]').forEach((b,i)=>{
    b.classList.toggle('complete',i<n)
    if(n===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
    b.firstElementChild.innerHTML=i<n?icon('check'):String(i+1)
  })
  panels.forEach((el,i)=>el.hidden=n!==i)
  $('next').hidden=n===2;$('back').hidden=n===0;$('reset').hidden=n!==2
  $('next').innerHTML=n===0?'إدخال القراءات <i>'+icon('arrow')+'</i>':'إنشاء التقرير والدليل <i>'+icon('file')+'</i>'
  if(scroll&&$('editor').getBoundingClientRect().top<0)$('editor').scrollIntoView({block:'start'})
}
function navigate(n){
  if(locked||n===step)return
  try{
    if(n>0)identity(true)
    if(n===2){
      if(step===0){switchStep(1);$('summary').textContent='اختر نوع البيانات أولاً ثم أنشئ الملفين.';return}
      readings(true)
      return prepare()
    }
    switchStep(n)
  }catch(e){problem(e.message)}
}
function getReport(){
  if(!cache){
    const input=args()
    cache={input,promise:generator.then(mod=>mod.renderReport(input))}
  }
  return cache
}
function applyControls(){
  const count=active?.id===revision?active.count:0
  all('.counter').forEach(el=>el.textContent=count?page+' / '+count:'—')
  all('[data-move]').forEach(b=>b.disabled=!count||page+(+b.dataset.move)<1||page+(+b.dataset.move)>count)
  $('show').disabled=$('enlarge').disabled=$('paper').disabled=!count
}
async function paint(){
  if(!active)return
  const id=++drawId
  const temp=await active.pdf.paint(page)
  if(id!==drawId){temp.width=0;return}
  for(const dest of [$('page'),$('large')]){
    dest.width=temp.width;dest.height=temp.height
    dest.getContext('2d').drawImage(temp,0,0)
  }
  temp.width=0;$('scroll').scrollTop=0
  $('busy').textContent=''
  applyControls()
}
async function refresh(){
  const id=revision
  try{
    const [doc,{openPdf}]=await Promise.all([getReport().promise,viewer])
    if(revision!==id)return
    const pdf=await openPdf(doc.bytes)
    if(revision!==id){pdf.close();return}
    const old=active
    active={pdf,count:doc.pages.length,id}
    page=Math.min(page,active.count)
    old?.pdf.close()
    await paint()
  }catch(e){
    if(id!==revision)return
    console.error(e);active?.pdf.close();active=null
    $('busy').textContent=/[\u0600-\u06ff]/.test(e.message)?e.message:'تعذرت المعاينة. تحقق من الاتصال وأعد تحميل الصفحة.'
    $('page').width=1;applyControls()
  }
}
function change(immediate=false){
  revision++;drawId++;applyControls();release();cache=null;clearTimeout(timer);problem()
  const a=readings()
  identity()
  const partial=mode==='own'&&inputs.some(f=>f.value)&&!a
  $('summary').textContent=a?(a.bySlope?'متوسط التعجيل '+fmt(a.avg)+' سم/ث²، ومن الميل '+fmt(a.bySlope)+' سم/ث².':'الميل غير موجب. راجع ترتيب الأطوال والأزمنة.'):(partial?'أكمل جميع القراءات لتحديث الجدول والحسابات.':'إذا تركت الخانات كلها فارغة، سيُنشأ جدول فارغ دون نتائج.')
  $('busy').textContent='جارٍ تحديث المعاينة…'
  timer=setTimeout(refresh,immediate?0:540)
}
async function prepare(){
  if(locked)return
  locked=true;problem()
  $('next').textContent='جارٍ تجهيز الملفين…'
  all('#editor button,#editor input,#editor select,#shuffle').forEach(b=>{if(!b.disabled){b.dataset.lock='';b.disabled=true}})
  try{
    const {input,promise}=getReport()
    const [report,{renderGuide}]=await Promise.all([promise,import('./guide.js')])
    const guide=await renderGuide(input,report)
    release()
    packageLinks=delivery(input,report,guide)
    for(const [id,f] of Object.entries(packageLinks.files)){
      $(id).href=f.url;$(id).download=f.name
    }
    $('message').textContent=packageLinks.message
    $('reportMeta').textContent='عدد الصفحات '+report.pages.length+'  ·  A4'
    $('lessonMeta').textContent='عدد الصفحات '+guide.pages.length+'  ·  شرح وأسئلة'
    switchStep(2)
  }catch(e){
    console.error(e);switchStep(1);cache=null
    problem(/[\u0600-\u06ff]/.test(e.message)?e.message:'تعذر توليد الملفات. أعد المحاولة بعد التأكد من الاتصال.')
  }finally{
    locked=false;all('[data-lock]').forEach(b=>{b.disabled=false;delete b.dataset.lock})
  }
}
all('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode))
all('[data-step]').forEach(b=>b.onclick=()=>navigate(+b.dataset.step))
form.oninput=e=>{e.target.removeAttribute('aria-invalid');change()}
form.onsubmit=e=>{e.preventDefault();if(step<2)navigate(step+1)}
form.onreset=()=>setTimeout(()=>{
  saved=[];mode='empty';newDesign();page=1;switchStep(0);setMode('own')
},0)
$('back').onclick=()=>navigate(step-1)
$('shuffle').onclick=()=>{
  const wasReady=step===2
  if(wasReady)switchStep(1,false)
  newDesign();page=1;change(true)
  if(wasReady)prepare()
}
all('[data-move]').forEach(b=>b.onclick=()=>{page+=Number(b.dataset.move);applyControls();paint().catch(()=>refresh())})
function zoom(){if(active?.id===revision){$('scroll').classList.remove('full');$('zoom').showModal()}}
$('enlarge').onclick=$('paper').onclick=$('show').onclick=zoom
$('magnify').onclick=()=>$('scroll').classList.toggle('full')
all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
all('dialog').forEach(d=>d.onclick=e=>{const b=d.getBoundingClientRect();if(e.target===d&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))d.close()})
$('copy').onclick=async()=>{
  if(!packageLinks)return
  const msg=packageLinks.message
  try{
    await navigator.clipboard.writeText(msg)
    $('copy').textContent='تم نسخ الرسالة'
    setTimeout(()=>$('copy').innerHTML='<i>'+icon('copy')+'</i>نسخ رسالة توضيحية',1800)
  }catch{
    const field=$('manualCopy');field.hidden=false;field.value=msg;field.focus();field.select()
  }
}
function explain(title,...lines){
  $('infoTitle').textContent=title
  $('explain').replaceChildren(...lines.map(t=>{const p=document.createElement('p');p.textContent=t;return p}))
  $('info').showModal()
}
$('help').onclick=()=>explain('كيف يعمل تقريرك؟',
  '1. اكتب اسمك واسم المشرف وراجع معلومات الجامعة والمرحلة. الأسماء التي تكتبها تبقى بلغتها الأصلية.',
  '2. أدخل زمن 20 ذبذبة مرتين لكل طول، أو اختر الجدول الفارغ أو مثال التدريب. الرسم يضع الطول على المحور الأفقي ومربع الزمن الدوري على العمودي.',
  '3. تصفّح المعاينة وغيّر التصميم إن رغبت. اختلاف التنسيق لا يغيّر النتائج ولا يثبت أصالة العمل العلمي. أنشئ الملفين واقرأ دليل المناقشة قبل التسليم.')
$('privacy').onclick=()=>explain('خصوصية البيانات',
  'يجري حساب القراءات وإنشاء ملفات PDF وZIP في متصفحك. لا يرسل الموقع اسمك أو قراءاتك إلى خادم، ولا يستخدم أدوات تتبّع أو تخزيناً دائماً لمدخلاتك.',
  'يطلب المتصفح ملفات الموقع والخطوط والشعار من الاستضافة. عند التنزيل تبقى الملفات على جهازك، ولا تُشارك إلا باختيارك.')
newDesign();applyControls();switchStep(0,false);change(true)
