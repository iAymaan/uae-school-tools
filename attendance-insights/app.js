import {$,t,e,shell,panel,btn,area,field,stat,select,row,table,parseCSV,csv,save,status,statusLine} from './ui.js';
import {sheetRows} from './workbook.js';
const meta={
  name:['متابعة الحضور','Attendance Insights'],
  description:['راجع الغياب والتأخر من ملفات المدرسة، واعرض الحالات التي تستحق متابعة حسب حدود تختارها.','Review school attendance files and flag cases using thresholds you choose.'],
  cta:['تحليل الحضور','Analyze attendance'],icon:'chart',accent:'#35664a',
  sections:[['overview','chart','ملخص الحضور','Attendance overview'],['students','people','متابعة الطلاب','Student review'],['import','download','استيراد السجلات','Import records']]
};
const headers=['student_id','name','class','date','status'];
const sampleRows=[headers];
const students=[['S01','نور','7A'],['S02','راشد','7A'],['S03','مها','7B'],['S04','سالم','7B']];
const records=[
  ['present','absent','present','late','present'],
  ['absent','present','absent','late','absent'],
  ['present','present','present','present','present'],
  ['late','present','late','late','present']
];
students.forEach((student,i)=>records[i].forEach((state,d)=>sampleRows.push([...student,'2026-10-'+(12+d),state])));
let input=csv(sampleRows), absence=3, lateness=3, groups=[], report=[], raw=[], filter='', from='', to='', message='';
function dateValue(value) {
  const date=/^\d{5}(?:\.0+)?$/.test(value)?new Date(Date.UTC(1899,11,30)+Number(value)*86400000).toISOString().slice(0,10):value;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
  const d=new Date(date+'T00:00:00Z');
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===date?date:'';
}
function compute(rows) {
  const [header,...entries]=rows;
  if (header?.join(',')!==headers.join(',')||!entries.length) throw Error(t('راجع عناوين الأعمدة وأضف سجلات الحضور.','Check the column headers and add attendance records.'));
  const items=[];
  const taken=new Set();
  for (const [index,entry] of entries.entries()) {
    const [id,name,group,date,status]=entry;
    const day=dateValue(date||'');
    if(entry.length!==5||!id||!name||!group||!day||!['present','absent','late'].includes(status)||taken.has(`${id}\u0000${day}`)) {
      throw Error(t('سجل ناقص أو مكرر في السطر ','Invalid or duplicate record on row ')+(index+2));
    }
    taken.add(`${id}\u0000${day}`);
    items.push({id,name,group,day,status});
  }
  return items.sort((a,b)=>a.day.localeCompare(b.day));
}
function summarize() {
  const aggregate=new Map();
  for(const item of raw){
    if ((from&&item.day<from)||(to&&item.day>to)) continue;
    if (!aggregate.has(item.id)) aggregate.set(item.id,{...item,absent:0,late:0,present:0,total:0});
    const entry=aggregate.get(item.id);
    entry.name=item.name;entry.group=item.group;entry[item.status]++;entry.total++;
  }
  report=[...aggregate.values()].map((item)=>({...item,review:item.absent>=absence||item.late>=lateness})).sort((a,b)=>Number(b.review)-Number(a.review)||b.absent-a.absent||b.late-a.late);
  groups=[...new Set(report.map((item)=>item.group))].sort();
  if(!groups.includes(filter)) filter='';
}
const displayed=()=>report.filter((item)=>!filter||item.group===filter);
function render() {
  const selected=displayed();
  const sum=(key)=>selected.reduce((total,item)=>total+item[key],0);
  const overview=`<div class="fields">${field('absence',t('تنبيه بعد أيام غياب','Absence alert threshold'),absence,'number','min="1" max="365"')}${field('lateness',t('تنبيه بعد مرات التأخر','Lateness alert threshold'),lateness,'number','min="1" max="365"')}${field('from',t('من تاريخ','Start date'),from,'date')}${field('to',t('إلى تاريخ','End date'),to,'date')}${select('filter',t('الشعبة','Class group'),[['',t('كل الشعب','All groups')],...groups.map((item)=>[item,item])],filter)}</div><div class="actions">${btn('hero',t(...meta.cta),'spark',true)}</div>${statusLine}`;
  const rows=selected.map((item)=>`<tr><td>${e(item.id)}</td><td>${e(item.name)}</td><td>${e(item.group)}</td><td>${item.absent}</td><td>${item.late}</td><td>${item.total}</td><td><span class="${item.review?'review':'hint'}">${item.review?t('تحتاج مراجعة','Needs review'):t('ضمن الحدود','Within thresholds')}</span></td></tr>`);
  const daily=new Map();
  for(const item of raw) {
    if ((from&&item.day<from)||(to&&item.day>to)||(filter&&item.group!==filter)) continue;
    const totals=daily.get(item.day)||{absent:0,late:0,total:0};
    totals.total++;
    if(item.status!=='present') totals[item.status]++;
    daily.set(item.day,totals);
  }
  const trend=[...daily.entries()].slice(-14).map(([date,counts])=>`<div class="trend-row"><time datetime="${date}" dir="ltr">${date}</time><div class="trend-track" aria-hidden="true"><span style="width:${counts.absent/counts.total*100}%"></span><span style="width:${counts.late/counts.total*100}%"></span></div><span>${counts.absent} ${t('غياب','absent')} · ${counts.late} ${t('تأخر','late')}</span></div>`).join('');
  $('view').innerHTML=`<div class="stats">${stat(sum('absent'),'calendar',t('أيام غياب','Absence days'))}${stat(sum('late'),'clock',t('مرات تأخر','Late arrivals'))}${stat(selected.filter((item)=>item.review).length,'people',t('حالات للمراجعة','Cases to review'))}</div>`+
    panel('overview','chart',t('ملخص الحضور','Attendance overview'),overview+(trend?`<div class="trend"><h3>${t('آخر 14 يومًا مسجّلًا','Last 14 recorded days')}</h3>${trend}</div>`:''))+
    panel('students','people',t('متابعة الطلاب','Student review'),table([t('المعرّف','ID'),t('الطالب','Student'),t('الشعبة','Class'),t('الغياب','Absence'),t('التأخر','Late'),t('السجلات','Records'),t('المتابعة','Review')],rows.length?rows:[row('—')]),btn('download',t('تصدير الملخص','Export summary'),'download'))+
    panel('import','download',t('استيراد السجلات','Import records'),`<label class="file-picker field">${t('ملف CSV أو Excel','CSV or Excel file')}<input id="attendance-file" type="file" accept=".csv,.xlsx"></label>${area('source',t('سجل الحضور','Attendance data'),input,true)}<p class="hint">${t('سجل واحد لكل طالب في اليوم. القيم المسموحة: present أو absent أو late.','Use one record per student per day, with present, absent, or late as the status.')}</p><div class="actions">${btn('hero',t(...meta.cta),'spark',true)}${btn('template',t('تنزيل CSV تجريبي','Download sample CSV'),'download')}</div>`);
  $('source').oninput=()=>{input=$('source').value;};
  $('filter').onchange=()=>{filter=$('filter').value;render();};
  $('attendance-file').onchange=async()=>{
    const file=$('attendance-file').files[0];
    if(!file) return;
    try{
      const rows=await sheetRows(file);
      raw=compute(rows);
      input=csv([headers,...raw.map((item)=>[item.id,item.name,item.group,item.day,item.status])],false);
      message=t('تم استيراد الملف.','File imported.');
      summarize();render();$('overview').scrollIntoView();
    }catch(error){status(error.message,true);$('overview').scrollIntoView();}
  };
  status(message);
}
raw=compute(sampleRows);summarize();
shell(meta,render,{
  languageChanged:()=>{message='';},
  hero:()=>{
    const a=Number($('absence').value),l=Number($('lateness').value),f=$('from').value,n=$('to').value;
    $('overview').scrollIntoView();
    if(![a,l].every((value)=>Number.isInteger(value)&&value>=1&&value<=365)||(f&&n&&f>n)) throw Error(t('راجع الحدود ونطاق التاريخ.','Check thresholds and dates.'));
    const parsed=compute(parseCSV(input));
    raw=parsed;absence=a;lateness=l;from=f;to=n;
    message=t('تم تحديث الملخص.','Summary updated.');
    summarize();render();
  },
  template:()=>save('attendance-sample.csv',csv(sampleRows),'text/csv;charset=utf-8'),
  download:()=>save('attendance-summary.csv',csv([['student_id','name','class','absent','late','records','review'],...displayed().map((item)=>[item.id,item.name,item.group,item.absent,item.late,item.total,item.review?'yes':'no'])]),'text/csv;charset=utf-8')
});
