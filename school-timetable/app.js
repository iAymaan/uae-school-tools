import {$, t, lang, e, shell, icon, panel, btn, field, area, select, stat, days, table, csv, parseCSV, save, status, statusLine} from './ui.js';
import {demo,modes,dayCount} from './demo.js';
import {fridayIsClosed,blockedSlots} from './friday.js';
import {solve as solveSync} from './solver.js';
import {sheetRows,workbookBlob} from './workbook.js';

const meta={
  name:['مولّد الجدول المدرسي','School Timetable'],
  description:['ولّد جداول الحصص حسب توافر المعلمين والقاعات، وراجعها واطبعها بهوية مدرستك.','Build class schedules around teacher and room availability, then review and print them with your school details.'],
  cta:['توليد الجدول','Generate timetable'], icon:'calendar', accent:'#543bd1',
  sections:[['result','calendar','الجدول الأسبوعي','Weekly timetable'],['school','school','بيانات المدرسة','School details'],['setup','settings','إعدادات الحصص','Period settings'],['data','list','المعلمون والمواد','Teachers and subjects']]
};
const label=(item)=>t(item?.ar,item?.en)||item?.en||item?.ar||'';
const config=Object.fromEntries(Object.entries(modes).map(([mode,current])=>[mode,{
  ...current, fridayLast:4, blocked:current.blocked.filter(slot=>!/^4:[4-9]$/.test(slot))
}]));
const solverConfig=()=>({...config[mode],blocked:blockedSlots(config[mode])});
const school={ar:'مدرسة السدر النموذجية',en:'Al Sidr Model School',addressAr:'دبي، الإمارات العربية المتحدة',addressEn:'Dubai, United Arab Emirates',principalAr:'أحمد سالم المنصوري',principalEn:'Ahmed Salem Al Mansoori',titleAr:'',titleEn:'',curriculum:'MOE',signature:true};
const schemas={
  teachers:['id','ar','en','skills','unavailable'],
  subjects:['id','ar','en','roomType'],
  rooms:['id','ar','en','type'],
  classes:['id','ar','en'],
  plan:['group','teacher','subject','count','double']
};
const names={teachers:['المعلمون','Teachers'], subjects:['المواد','Subjects'], rooms:['القاعات والمعامل','Rooms and labs'], classes:['الصفوف والشعب','Classes'], plan:['توزيع الحصص الأسبوعي','Weekly teaching assignments']};
const curricula=['MOE','British','American','IB','CBSE','Other'];
const colors=['#6349d2','#086d9e','#16785e','#a45b12','#934399','#3f55a6','#b04052'];
let mode='regular', selected='7a', activeData='plan', data=structuredClone(demo);
let solutions={regular:solveSync({...data,...solverConfig(),days:dayCount})};
let draft=entries(data), message='', failed=false, running=false;
function entries(source) {
  return Object.fromEntries(Object.entries(schemas).map(([key,columns])=>[key,
    csv([columns,...source[key].map((item)=>columns.map((column)=>{
      const value=item[column];
      return Array.isArray(value)?value.join('|'):value;
    }))],false).trimStart()]));
}
function parseData() {
  const output={};
  for (const [key,columns] of Object.entries(schemas)) {
    const [header,...records]=parseCSV(draft[key]);
    if (header?.join(',')!==columns.join(',') || records.some((record)=>record.length!==columns.length)) {
      throw Error(t('تحقق من الأعمدة في ','Check the columns in ')+t(...names[key]));
    }
    output[key]=records.map((values)=>Object.fromEntries(columns.map((column,index)=>[column,values[index]])));
    if (!records.length || records.length>160) throw Error(t('أدخل بين صف واحد و160 صفًا لكل قائمة.','Enter between 1 and 160 rows in each list.'));
    if (key!=='plan' && (output[key].some((item)=>!item.id || (!item.ar&&!item.en)) || new Set(output[key].map((item)=>item.id)).size!==records.length)) {
      throw Error(t('أدخل معرفات فريدة وأسماء لقائمة ','Enter unique IDs and names for ')+t(...names[key]));
    }
  }
  for (const teacher of output.teachers) {
    teacher.unavailable=teacher.unavailable.split('|').filter(Boolean);
    teacher.skills=teacher.skills.split('|').filter(Boolean);
    if (teacher.unavailable.some((item)=>!/^[0-4]:[0-9]$/.test(item)) || teacher.skills.some((skill)=>!output.subjects.some((subject)=>subject.id===skill))) {
      throw Error(t('تحقق من تخصصات المعلمين وفترات عدم التوفر.','Check the teacher skills and unavailable periods.'));
    }
  }
  let count=0;
  for (const assignment of output.plan) {
    for (const [key,field] of [['classes','group'],['subjects','subject'],['teachers','teacher']]) {
      if (!output[key].some((item)=>item.id===assignment[field])) throw Error(t('معرف غير موجود في توزيع الحصص.','Unknown ID in teaching assignments.'));
    }
    assignment.count=Number(assignment.count);
    assignment.double=Number(assignment.double);
    if (!Number.isInteger(assignment.count)||assignment.count<1||assignment.count>40||
        !Number.isInteger(assignment.double)||assignment.double<0||assignment.double*2>assignment.count) {
      throw Error(t('تحقق من عدد الحصص والأزواج في توزيع الحصص.','Check period and double-period counts in teaching assignments.'));
    }
    count+=assignment.count;
  }
  if (count>250) throw Error(t('هذه النسخة تقبل حتى 250 حصة أسبوعية.','This version accepts up to 250 weekly periods.'));
  return output;
}
function modeLabel() { return mode==='regular'?t('الجدول الأسبوعي','Weekly timetable'):t('جدول رمضان','Ramadan timetable'); }
function title() { return t(school.titleAr,school.titleEn)||modeLabel(); }
function by(byType,id) { return data[byType].find((item)=>item.id===id); }
function time(period) {
  const current=config[mode];
  const [hour,minute]=current.start.split(':').map(Number);
  const format=(minutes)=>`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
  const start=hour*60+minute+current.duration*period;
  return format(start)+' – '+format(start+current.duration);
}
function result() {
  const solution=solutions[mode];
  if (solution?.status!=='ok') return `<p class="hint note">${t('اضغط توليد الجدول بعد مراجعة الإعدادات.','Review the settings and generate a timetable.')}</p>`;
  const {periods,blocked,fridayLast}=config[mode];
  const rows=Array.from({length:periods},(_,p)=>{
    const cells=days().map((_,d)=>{
      if (fridayIsClosed(d,p,fridayLast)) return `<td><div class="break">${t('انتهى دوام الجمعة','Friday school day ended')}</div></td>`;
      if (blocked.includes(`${d}:${p}`)) return `<td><div class="break">${t('صلاة / توقف','Prayer / break')}</div></td>`;
      const current=solution.lessons.find((lesson)=>lesson.day===d&&lesson.period===p&&lesson.group===selected);
      if (!current) return '<td class="empty-cell">—</td>';
      const color=colors[data.subjects.findIndex((subject)=>subject.id===current.subject)%colors.length];
      return `<td><div class="lesson" style="--subject:${color}"><strong>${e(label(by('subjects',current.subject)))}</strong><small>${e(label(by('teachers',current.teacher)))} · ${e(label(by('rooms',current.room)))}</small></div></td>`;
    });
    return `<tr><th scope="row">${t('حصة','Period')} ${p+1}<br><small dir="ltr">${time(p)}</small></th>${cells.join('')}</tr>`;
  });
  return `<article class="sheet"><header class="sheet-heading"><div class="sheet-school"><span class="square">${icon('school',21)}</span><div><h3>${e(t(school.ar,school.en))}</h3><small>${e(t(school.addressAr,school.addressEn))}</small></div></div><div class="sheet-title"><h3>${e(title())}</h3><small>${e(label(by('classes',selected)))} · ${e(school.curriculum)}</small></div></header>${table([t('الحصة','Period'),...days()],rows,'timetable')}<footer class="sheet-sign"><div><small>${t('مدير المدرسة','School principal')}</small><strong>${e(t(school.principalAr,school.principalEn))}</strong></div>${school.signature?`<div><small>${t('التوقيع','Signature')}</small><div class="signature-line"></div></div>`:''}</footer></article>`;
}
function render() {
  const current=config[mode];
  const solution=solutions[mode];
  const settings=`<div class="fields">${field('start',t('بداية اليوم','Day start'),current.start,'time')}${field('duration',t('مدة الحصة بالدقائق','Minutes per period'),current.duration,'number','min="10" max="120"')}${field('periods',t('عدد الحصص في اليوم','Periods per day'),current.periods,'number','min="1" max="10"')}${select('friday-last',t('الجمعة المختصرة','Short Friday'),[[0,t('مثل باقي الأيام','Same as other days')],...Array.from({length:10},(_,i)=>[i+1,t(`حتى الحصة ${i+1}`,`Ends after period ${i+1}`)])],current.fridayLast)}${field('blocked',t('فترات الصلاة والتوقف','Prayer and break slots'),current.blocked.join(' '))}</div><p class="hint">${t('الجمعة المختصرة تمنع الجدولة بعد الحصة المحددة دون تغيير عدد الحصص المطلوبة. اكتب فترات التوقف الإضافية بصيغة اليوم:الحصة بدايةً من صفر.','Short Friday blocks later periods without reducing required lessons. Enter additional breaks as zero-based day:period.')}</p><div class="actions">${btn('apply-periods',t('حفظ إعدادات الفترة','Save period settings'),'check')}</div>`;
  const attributes=[
    ['ar','اسم المدرسة بالعربية','School name (Arabic)'],['en','اسم المدرسة بالإنجليزية','School name (English)'],
    ['addressAr','العنوان بالعربية','Address (Arabic)'],['addressEn','العنوان بالإنجليزية','Address (English)'],
    ['principalAr','اسم المدير بالعربية','Principal name (Arabic)'],['principalEn','اسم المدير بالإنجليزية','Principal name (English)'],
    ['titleAr','عنوان مخصص بالعربية','Custom title (Arabic)'],['titleEn','عنوان مخصص بالإنجليزية','Custom title (English)']
  ];
  const schoolBody=`<div class="fields">${attributes.map(([key,...words])=>field(key,t(...words),school[key])).join('')}${select('curriculum',t('المنهج','Curriculum'),curricula.map((id,i)=>[id,t(['وزارة التربية والتعليم','بريطاني','أمريكي','البكالوريا الدولية','هندي (CBSE)','آخر'][i],['Ministry of Education','British','American','International Baccalaureate','Indian (CBSE)','Other'][i])]),school.curriculum)}</div><label class="inline"><input id="signature" style="width:auto" type="checkbox" ${school.signature?'checked':''}>${t('إظهار مساحة التوقيع','Show signature line')}</label><div class="actions">${btn('apply-school',t('تحديث بيانات الجدول','Update school details'),'check')}</div>`;
  const dataBody=`<div class="fields">${select('dataset',t('القائمة','Dataset'),Object.keys(schemas).map((key)=>[key,t(...names[key])]),activeData)}</div>${area('editor',t('البيانات','Data'),draft[activeData],true)}<p class="hint">${t('استورد ورقة واحدة بنفس ترتيب الأعمدة. افصل القيم المتعددة في الخلية بالرمز |. في عمود double اكتب عدد أزواج الحصص المتتالية.','Import one sheet using the same columns. Separate multiple values in a cell with |. In double, enter the number of consecutive two-period blocks.')}</p><label class="file-picker field">${t('استيراد CSV أو Excel','Import CSV or Excel')}<input id="data-file" type="file" accept=".csv,.xlsx"></label><div class="actions">${btn('apply-data',t('حفظ القوائم وتوليد الجدول','Apply lists and generate'),'spark')}</div>`;
  const tools=`<div class="inline"><div class="segmented">${['regular','ramadan'].map((id)=>`<button data-action="mode" data-mode="${id}" aria-pressed="${id===mode}">${id==='regular'?t('العادي','Regular'):t('رمضان','Ramadan')}</button>`).join('')}</div>${solution?.status==='ok'?btn('print',t('طباعة / PDF','Print / PDF'),'print'):''}</div>`;
  $('view').innerHTML=`<div class="stats">${stat(data.classes.length,'school',t('الصفوف والشعب','Class groups'))}${stat(data.teachers.length,'people',t('المعلمون','Teachers'))}${stat(solution?.lessons.length??'—','calendar',t('الحصص المجدولة','Scheduled lessons'))}</div>`+
    panel('result','calendar',t('معاينة الجدول','Timetable preview'),`<div class="no-print actions" style="margin:0 0 14px">${select('group',t('الصف والشعبة','Class group'),data.classes.map((item)=>[item.id,label(item)]),selected)}${solution?.status==='ok'?btn('xlsx',t('تصدير Excel','Export Excel'),'download')+btn('csv',t('تصدير CSV','Export CSV'),'download')+btn('json',t('ملف لبديل المعلّم','File for Teacher Cover'),'cover'):''}</div><div class="no-print">${statusLine}</div>${result()}`,tools,true)+
    panel('school','school',t('بيانات المدرسة','School details'),schoolBody)+panel('setup','clock',t('الحصص وفترات التوقف','Periods and breaks'),settings)+panel('data','list',t('بيانات التوزيع','Scheduling data'),dataBody);
  $('view').querySelectorAll('button[data-action="hero"],button[data-action="mode"],button[data-action^="apply"]').forEach((button)=>button.disabled=running);
  $('group').onchange=()=>{selected=$('group').value;render();};
  $('editor').oninput=()=>{draft[activeData]=$('editor').value;};
  $('dataset').onchange=()=>{activeData=$('dataset').value;render();};
  $('data-file').onchange=async()=>{
    const file=$('data-file').files[0];
    if (!file) return;
    const key=activeData;
    try { draft[key]=csv(await sheetRows(file),false); render(); }
    catch (error) { status(error.message,true); $('result').scrollIntoView(); }
  };
  status(message,failed);
}
function solve() {
  const request={...data,...solverConfig(),days:dayCount};
  return new Promise((resolve,reject)=>{
    const worker=new Worker('./worker.js',{type:'module'});
    worker.onmessage=({data})=>{worker.terminate();resolve(data);};
    worker.onerror=()=>{worker.terminate();reject(Error(t('تعذر تشغيل المحرك.','The solver could not start.')));};
    worker.postMessage(request);
  });
}
async function generate() {
  if (running) return;
  running=true;
  failed=false;
  message=t('جارٍ توليد الجدول…','Generating timetable…');
  render();
  $('result').scrollIntoView({behavior:'smooth'});
  try {
    solutions[mode]=await solve();
    const {status:outcome}=solutions[mode];
    failed=outcome!=='ok';
    message=outcome==='ok'?t('تم توليد الجدول.','Timetable generated.'):
      outcome==='limit'?t('بلغ البحث حده. جرّب تخفيف القيود أو تقليل حجم الجدول.','The search reached its limit. Try relaxing constraints or reducing the timetable size.'):
      t('لا يوجد جدول يحقق هذه القيود. راجع توافر المعلمين والقاعات والحصص المزدوجة.','No schedule satisfies these constraints. Check teacher availability, rooms, and double periods.');
  } catch (error) {message=error.message;failed=true;}
  finally {running=false;render();}
}
function exportRows() {
  return [[t('المدرسة','School'),t(school.ar,school.en)],[t('العنوان','Address'),t(school.addressAr,school.addressEn)],[t('مدير المدرسة','Principal'),t(school.principalAr,school.principalEn)],[title()],[],
    ['day','period','time','group','subject','teacher','room'],...solutions[mode].lessons.slice().sort((a,b)=>a.day-b.day||a.period-b.period).map((lesson)=>[days()[lesson.day],lesson.period+1,time(lesson.period),label(by('classes',lesson.group)),label(by('subjects',lesson.subject)),label(by('teachers',lesson.teacher)),label(by('rooms',lesson.room))])];
}
shell(meta,render,{
  languageChanged:()=>{message='';},
  hero:generate, mode:async(button)=>{
    if (running||mode===button.dataset.mode) return;
    mode=button.dataset.mode;
    message='';failed=false;
    if (!solutions[mode]) await generate(); else render();
  },
  'apply-school':()=>{
    if (running) return;
    for(const key of Object.keys(school)) school[key]=key==='signature'?$(key).checked:$(key).value.trim();
    message='';
    render();
    $('result').scrollIntoView();
  },
  'apply-periods':async()=>{
    if (running) return;
    const start=$('start').value, duration=Number($('duration').value), periods=Number($('periods').value);
    const fridayLast=Number($('friday-last').value);
    const blocked=$('blocked').value.trim().split(/\s+/).filter(Boolean);
    const [hour,minute]=start.split(':').map(Number);
    if (!start || !Number.isInteger(duration)||duration<10||duration>120||!Number.isInteger(periods)||periods<1||periods>10||!Number.isInteger(fridayLast)||fridayLast<0||fridayLast>periods||hour*60+minute+duration*periods>=1440||blocked.some((slot)=>!/^[0-4]:[0-9]$/.test(slot)||Number(slot.at(-1))>=periods)) {
      $('result').scrollIntoView();
      throw Error(t('راجع وقت البداية وعدد الحصص ومدتها وفترات التوقف.','Check the start time, period count, timing, and break slots.'));
    }
    config[mode]={start,duration,periods,fridayLast,blocked:[...new Set(blocked)]};
    delete solutions[mode];
    await generate();
  },
  'apply-data':async()=>{
    if (running) return;
    $('result').scrollIntoView();
    data=parseData();
    if (!by('classes',selected)) selected=data.classes[0].id;
    solutions={};
    await generate();
  },
  print:()=>window.print(),
  csv:()=>save('timetable.csv',csv(exportRows()),'text/csv;charset=utf-8'),
  xlsx:async()=>save('timetable.xlsx',await workbookBlob(exportRows()),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
  json:()=>save('teacher-cover-timetable.json',JSON.stringify({version:1,mode,periods:config[mode].periods,teachers:data.teachers,subjects:data.subjects,rooms:data.rooms,classes:data.classes,lessons:solutions[mode].lessons},null,2),'application/json')
});
