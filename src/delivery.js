import {zipSync} from 'fflate'
import {fmt} from './physics.js'
export function delivery({info,data,training,sheetId},report,guide){
  const base=info.student.replace(/[^\p{L}\p{N}\p{M}-]+/gu,'_').replace(/^_+|_+$/g,'').slice(0,68)||'student'
  const suffix=(sheetId?'_table_'+sheetId:'')+(training?'_practice':!data?'_blank':'')
  const file=(name,bytes,type='application/pdf')=>({url:URL.createObjectURL(new Blob([bytes],{type})),name:base+'_'+name+suffix+(type==='application/pdf'?'.pdf':'.zip')})
  const english=file('Simple_Pendulum',report.bytes), arabic=file('دليل_المناقشة',guide.bytes)
  const archive=file('Pendulum_Files',zipSync({[english.name]:report.bytes,[arabic.name]:guide.bytes},{level:0}),'application/zip')
  const mode=!data?'الجدول فارغ، ولا توجد نتائج تجريبية حتى تكتمل القراءات.':
   (training?'الأزمنة أمثلة تدريبية فقط. ':'اعتمد الحساب على قراءاتك. ')+
   'حُسب متوسط زمن المحاولتين لكل طول وقُسم على '+data.cycles+'، ثم استُخدم مربع الزمن الدوري لحساب التعجيل. متوسط التعجيل '+fmt(data.avg)+' سم/ث²'+
   (data.bySlope?'، ومن الميل '+fmt(data.bySlope)+' سم/ث².':data.m===null?'، ويلزم طولان مختلفان لحساب الميل.':'، والميل غير موجب. راجع القياسات قبل الاعتماد عليها.')
  const message='تقرير البندول البسيط بالإنكليزية يضم النظرية وخطوات التجربة والجدول والرسم والمناقشة. '+mode+
   ' يتوفر التقرير ودليل الشرح العربي بصيغة PDF، ويمكن تنزيلهما معاً بصيغة ZIP. اقرأ الدليل قبل المناقشة لتشرح القوانين والنتائج بأسلوبك.'
  return {files:{english,arabic,archive},message,release(){for(const f of [english,arabic,archive])URL.revokeObjectURL(f.url)}}
}
