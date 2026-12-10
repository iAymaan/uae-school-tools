import {$,t,e,shell,panel,btn,field,area,select,statusLine,status,copy,save} from './ui.js';
import {whatsappDrafts} from './templates.js';
const meta={
  name:['رسائل أولياء الأمور','Parent Letters'],
  description:['حوّل ملاحظاتك إلى مسودة مدرسية واضحة بالعربية والإنجليزية.','Turn your classroom notes into clear, editable drafts in Arabic and English.'],
  cta:['إنشاء المسودة','Compose drafts'],icon:'mail',accent:'#176b63',
  sections:[['compose','mail','بيانات الرسالة','Message details'],['drafts','exam','المسودات','Drafts']]
};
const topics={
  progress:['متابعة التقدّم الدراسي','Learning progress'],
  attendance:['متابعة الحضور','Attendance follow-up'],
  meeting:['دعوة لاجتماع','Meeting invitation'],
  praise:['إشادة بجهد الطالب','Student recognition']
};
let form={student:'نور',studentEn:'Noor',teacher:'سارة أحمد',teacherEn:'Sara Ahmed',school:'مدرسة السدر النموذجية',schoolEn:'Al Sidr Model School',topic:'progress',format:'formal',note:'تُظهر نور فهمًا جيدًا للمفاهيم. نرجو مراجعة المفردات الجديدة لمدة عشر دقائق يوميًا.',noteEn:'Noor has a good grasp of the concepts. Please review the new vocabulary for ten minutes each day.'};
let drafts={ar:'',en:''};
function compose() {
  if (!form.student.trim()||!form.studentEn.trim()||!form.note.trim()||!form.noteEn.trim()) {
    throw Error(t('أدخل اسم الطالب والملاحظات بالعربية والإنجليزية.','Enter the student name and notes in Arabic and English.'));
  }
  const greeting={
    progress:['نود مشاركتكم مستجدات التقدّم الدراسي للطالب/ة','We would like to share an update on the learning progress of'],
    attendance:['نتواصل معكم لمتابعة حضور الطالب/ة','We are getting in touch about the attendance of'],
    meeting:['يسعدنا دعوتكم لمناقشة تقدّم الطالب/ة','We would like to invite you to discuss the progress of'],
    praise:['يسرّنا أن نشيد بجهد الطالب/ة','We are delighted to recognize the effort of']
  }[form.topic];
  if (form.format==='whatsapp') {
    drafts=whatsappDrafts(form,topics[form.topic],greeting);
    return;
  }
  drafts.ar=`الموضوع: ${topics[form.topic][0]}\n\nولي الأمر الكريم،\n\n${greeting[0]} ${form.student}.\n\n${form.note.trim()}\n\nشكرًا لتعاونكم. يسعدنا الرد على استفساراتكم.\n\nمع خالص التقدير،\n${form.teacher}\n${form.school}`;
  drafts.en=`Subject: ${topics[form.topic][1]}\n\nDear parent or guardian,\n\n${greeting[1]} ${form.studentEn}.\n\n${form.noteEn.trim()}\n\nThank you for your support. Please feel free to contact us with any questions.\n\nKind regards,\n${form.teacherEn}\n${form.schoolEn}`;
}
function render() {
  const fields=[
    ['student','اسم الطالب بالعربية','Student name (Arabic)'],['studentEn','اسم الطالب بالإنجليزية','Student name (English)'],
    ['teacher','اسم المعلّم بالعربية','Teacher name (Arabic)'],['teacherEn','اسم المعلّم بالإنجليزية','Teacher name (English)'],
    ['school','اسم المدرسة بالعربية','School name (Arabic)'],['schoolEn','اسم المدرسة بالإنجليزية','School name (English)']
  ];
  $('view').innerHTML=panel('compose','mail',t('بيانات الرسالة','Message details'),`<div class="fields">${fields.map(([key,...label])=>field(key,t(...label),form[key])).join('')}${select('topic',t('نوع الرسالة','Message type'),Object.entries(topics).map(([id,labels])=>[id,t(...labels)]),form.topic)}${select('format',t('صيغة الرسالة','Message format'),[['formal',t('رسالة رسمية','Formal letter')],['whatsapp',t('رسالة واتساب قصيرة','Short WhatsApp message')]],form.format)}</div><div class="fields">${area('note',t('ملاحظات بالعربية','Arabic notes'),form.note)}${area('noteEn',t('ملاحظات بالإنجليزية','English notes'),form.noteEn)}</div><p class="hint">${t('المسودات قابلة للتعديل لكل لغة. صيغة واتساب للنسخ فقط، ولا ترسل أي رسالة.','Each language has an editable draft. The WhatsApp format is for copying only and never sends a message.')}</p><div class="actions">${btn('hero',t(...meta.cta),'spark',true)}</div>${statusLine}`)
    +panel('drafts','exam',t('المسودات','Drafts'),`<div class="fields"><div dir="rtl">${area('outAr','العربية',drafts.ar)}<div class="actions">${btn('copy-ar','نسخ العربية','check')}${btn('save-ar','تنزيل TXT','download')}</div></div><div dir="ltr">${area('outEn','English',drafts.en)}<div class="actions">${btn('copy-en','Copy English','check')}${btn('save-en','Download TXT','download')}</div></div></div>`);
  for(const key of Object.keys(form)) $(key).oninput=()=>{form[key]=$(key).value;};
  $('outAr').oninput=()=>{drafts.ar=$('outAr').value;};
  $('outEn').oninput=()=>{drafts.en=$('outEn').value;};
}
compose();
shell(meta,render,{
  hero:()=>{compose();render();$('drafts').scrollIntoView();},
  'copy-ar':()=>copy(drafts.ar),'copy-en':()=>copy(drafts.en),
  'save-ar':()=>save('letter-ar.txt',drafts.ar),'save-en':()=>save('letter-en.txt',drafts.en)
});
