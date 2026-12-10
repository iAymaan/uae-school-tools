import {$, t, e, shell, panel, btn, field, select, stat, days, table, row, csv, save, status, statusLine, copy} from './ui.js';
import {demo,modes} from './demo.js';
import {solve} from './solver.js';

const meta={
  name:['بديل المعلّم','Teacher Cover'],
  description:['حدّد المعلّم الغائب واطّلع على البدلاء المتاحين حسب التخصص والعبء الأسبوعي.','Find available cover teachers ranked by subject match and timetable workload.'],
  cta:['اقتراح البدلاء','Find cover'],icon:'cover',accent:'#175c9f',
  sections:[['absence','people','تسجيل غياب','Record absence'],['recommendations','cover','البدلاء المقترحون','Cover recommendations'],['import','download','استيراد الجدول','Import timetable']]
};
const name=(item)=>t(item?.ar,item?.en)||item?.en||item?.ar||'';
let schedule={...demo,...solve({...demo,...modes.regular,days:5}),version:1,periods:7};
let teacher='mariam', day=0, max=24, proposed=false, choices={}, archived=new Map(), message='';
const dayLessons=()=>schedule.lessons.filter((item)=>item.day===day&&item.teacher===teacher).sort((a,b)=>a.period-b.period);
const workload=(id)=>schedule.lessons.filter((item)=>item.teacher===id).length;
const key=(item)=>`${item.day}:${item.period}|${item.teacher}|${item.group}`;
const lookup=(type,id)=>schedule[type].find((item)=>item.id===id);
const booked=(id,lesson)=>[...archived.values(),...Object.values(choices)].some((item)=>item.id===id&&item.day===lesson.day&&item.period===lesson.period&&key(item)!==key(lesson));
function ranked(lesson) {
  return schedule.teachers.filter((person)=>person.id!==teacher
      && !person.unavailable.includes(`${day}:${lesson.period}`)
      && !schedule.lessons.some((item)=>item.teacher===person.id&&item.day===day&&item.period===lesson.period)
      && !booked(person.id,lesson))
    .map((person)=>({
      person, match:person.skills.includes(lesson.subject),
      load:workload(person.id)+[...archived.values()].filter((item)=>item.id===person.id&&key(item)!==key(lesson)).length+
        Object.values(choices).filter((item)=>item.id===person.id&&key(item)!==key(lesson)&&!archived.has(key(item))).length
    })).filter((item)=>item.load<max)
    .sort((a,b)=>Number(b.match)-Number(a.match)||a.load-b.load||name(a.person).localeCompare(name(b.person)));
}
function read() {
  const nextTeacher=$('teacher').value, nextDay=Number($('day').value);
  const limit=Number($('max').value);
  if (!Number.isInteger(limit)||limit<1||limit>60) throw Error(t('أدخل حدًّا أسبوعيًا من 1 إلى 60.','Enter a weekly limit from 1 to 60.'));
  teacher=nextTeacher; day=nextDay; max=limit; choices={};
  for (const lesson of dayLessons()) if (archived.has(key(lesson))) choices[key(lesson)]=archived.get(key(lesson));
}
function render() {
  const lessons=dayLessons();
  const body=proposed&&lessons.length?table([t('الحصة','Period'),t('الصف','Class'),t('المادة','Subject'),t('البديل','Cover teacher')],lessons.map((lesson,i)=>{
    const options=ranked(lesson);
    const chosen=choices[key(lesson)]?.id||'';
    return `<tr><td>${lesson.period+1}</td><td>${e(name(lookup('classes',lesson.group)))}</td><td>${e(name(lookup('subjects',lesson.subject)))}</td><td>${options.length?
      select('pick'+i,t('المرشّح','Candidate'),[['',t('اختر معلّمًا','Select a teacher')],...options.map(({person,match,load})=>[person.id,`${name(person)} · ${match?t('نفس التخصص','Subject match'):t('تغطية عامة','General cover')} · ${load}/${max}`])],chosen):
      `<span class="review">${t('لا يوجد بديل متاح','No available cover')}</span>`}</td></tr>`;
  })):`<p class="hint note">${proposed?t('لا توجد حصص لهذا المعلّم في اليوم المحدد.','This teacher has no lessons on the selected day.'):t('اختر المعلّم واليوم ثم اضغط اقتراح البدلاء.','Choose the teacher and day, then select Find cover.')}</p>`;
  $('view').innerHTML=`<div class="stats">${stat(schedule.teachers.length,'people',t('المعلمون','Teachers'))}${stat(lessons.length,'calendar',t('حصص اليوم المحدد','Lessons on selected day'))}${stat(archived.size,'check',t('تغطيات معتمدة','Confirmed cover assignments'))}</div>`+
    panel('absence','people',t('تسجيل غياب','Record absence'),`<div class="fields">${select('teacher',t('المعلّم الغائب','Absent teacher'),schedule.teachers.map((item)=>[item.id,name(item)]),teacher)}${select('day',t('اليوم','Day'),days().map((label,index)=>[index,label]),day)}${field('max',t('الحد الأسبوعي للحصص','Weekly period limit'),max,'number','min="1" max="60"')}</div><div class="actions">${btn('hero',t(...meta.cta),'spark',true)}</div>${statusLine}`)+
    panel('recommendations','cover',t('البدلاء المقترحون','Cover recommendations'),body+(proposed&&lessons.length?`<div class="actions">${btn('confirm',t('اعتماد التغطية','Confirm cover'),'check',true)}${btn('notice',t('نسخ مسودة الإشعار','Copy notification draft'),'mail')}${btn('export',t('تصدير التغطيات','Export cover assignments'),'download')}</div>`:''))
    +panel('import','download',t('استيراد جدول المدرسة','Import school timetable'),`<p class="hint">${t('نزّل «ملف لبديل المعلّم» من مولّد الجدول ثم افتحه هنا. يبدأ العرض بجدول تجريبي.','Download the Teacher Cover file from School Timetable and open it here. A sample timetable is preloaded.')}</p><label class="file-picker field">${t('ملف الجدول JSON','Timetable JSON file')}<input id="json-file" type="file" accept=".json,application/json"></label>`);
  for(const id of ['teacher','day','max']) $(id).onchange=()=>{
    try{read();proposed=false;message='';render();}catch(error){status(error.message,true);}
  };
  lessons.forEach((lesson,i)=>{
    const input=$('pick'+i);
    if (!input) return;
    input.onchange=()=>{
      if(input.value) choices[key(lesson)]={...lesson,id:input.value};
      else delete choices[key(lesson)];
      render();
    };
  });
  $('json-file').onchange=async()=>{
    const file=$('json-file').files[0];
    if (!file) return;
    try {
      if (file.size>2_000_000) throw Error();
      const imported=JSON.parse(await file.text());
      if (!valid(imported)) throw Error();
      schedule=imported;teacher=imported.teachers[0].id;day=0;proposed=false;choices={};archived=new Map();
      message=t('تم تحميل الجدول.','Timetable imported.');render();$('absence').scrollIntoView();
    } catch { status(t('اختر ملف JSON صادر من مولّد الجدول.','Choose a JSON file exported by School Timetable.'),true);$('absence').scrollIntoView(); }
  };
  status(message);
}
function valid(input) {
  if (!input||input.version!==1||!Number.isInteger(input.periods)||input.periods<1||input.periods>10) return false;
  for (const type of ['teachers','subjects','classes']) {
    if (!Array.isArray(input[type])||!input[type].length||!input[type].every((item)=>item&&typeof item.id==='string'&&typeof item.ar==='string'&&typeof item.en==='string')) return false;
  }
  return input.teachers.every((item)=>Array.isArray(item.skills)&&Array.isArray(item.unavailable)) &&
    Array.isArray(input.lessons)&&input.lessons.every((item)=>item&&Number.isInteger(item.day)&&item.day>=0&&item.day<5&&Number.isInteger(item.period)&&item.period>=0&&item.period<input.periods&&
      [['teachers','teacher'],['subjects','subject'],['classes','group']].every(([type,key])=>input[type].some((record)=>record.id===item[key])));
}
shell(meta,render,{
  languageChanged:()=>{message='';},
  hero:()=>{read();proposed=true;message='';render();$('recommendations').scrollIntoView();},
  confirm:()=>{
    if (!Object.keys(choices).length) throw Error(t('اختر بديلًا أولًا.','Select a cover teacher first.'));
    for(const lesson of dayLessons()) archived.delete(key(lesson));
    for(const [id,item] of Object.entries(choices)) archived.set(id,item);
    message=t('تم اعتماد التغطيات لهذا اليوم.','Cover assignments confirmed for this day.');render();
  },
  notice:async()=>{
    const text=Object.values(choices).map((item)=>t(
      `الأستاذ/ة ${name(lookup('teachers',item.id))}، التغطية المطلوبة يوم ${days()[item.day]}، الحصة ${item.period+1}، ${name(lookup('classes',item.group))}، مادة ${name(lookup('subjects',item.subject))}.`,
      `Dear ${name(lookup('teachers',item.id))}, please cover ${name(lookup('subjects',item.subject))} for ${name(lookup('classes',item.group))} on ${days()[item.day]}, period ${item.period+1}.`
    )).join('\n\n');
    if (!text) throw Error(t('اختر بديلًا أولًا.','Select a cover teacher first.'));
    await copy(text);
  },
  export:()=>save('cover-assignments.csv',csv([['day','period','class','subject','absent teacher','cover teacher'],...[...archived.values()].map((item)=>[days()[item.day],item.period+1,name(lookup('classes',item.group)),name(lookup('subjects',item.subject)),name(lookup('teachers',item.teacher)),name(lookup('teachers',item.id))])]),'text/csv;charset=utf-8')
});
