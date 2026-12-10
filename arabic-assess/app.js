import {$,t,e,shell,panel,btn,field,area,select,stat,statusLine,save,parseCSV} from './ui.js';
const meta={
  name:['الاختبارات العربية','Arabic Assess'],
  description:['ابنِ اختبارًا من بنك أسئلة، وصحّح الأسئلة الموضوعية وقيّم الإجابات المفتوحة بمعايير واضحة.','Build from a question bank, auto-mark objective answers, and score open responses with a rubric.'],
  cta:['بناء الاختبار','Build test'],icon:'exam',accent:'#a04436',
  sections:[['bank','list','بنك الأسئلة','Question bank'],['assessment','exam','الاختبار','Assessment'],['results','check','النتيجة','Results']]
};
const sample='id,curriculum,subject,type,points,prompt,options,answer,rubric\nq1,MOE,اللغة العربية,choice,2,أي كلمة اسم؟,يكتب|كتاب|في,كتاب,\nq2,MOE,اللغة العربية,short,2,ما جمع كلمة قلم؟,,أقلام,\nq3,MOE,اللغة العربية,essay,6,اكتب فقرة عن أهمية القراءة.,,,وضوح الفكرة:3|تنظيم الفقرة:2|سلامة اللغة:1\nq4,IB,اللغة العربية,essay,5,كيف يؤثر سياق القصة في قرارات الشخصية؟,,,تفسير الفكرة:3|الاستدلال من النص:2\nq5,British,اللغة العربية,choice,2,ما الكلمة التي تدل على زمن؟,أمس|هنا|فوق,أمس,';
let bank=sample,curriculum='MOE',questions=[],answers={},scores={},grading=null;
const columns=['id','curriculum','subject','type','points','prompt','options','answer','rubric'];
const normal=(text)=>text.normalize('NFKC').trim().replace(/\s+/g,' ').replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا');
function build() {
  const [header,...records]=parseCSV(bank);
  if (header?.join(',')!==columns.join(',')||records.some((record)=>record.length!==columns.length)) throw Error(t('تحقق من أعمدة بنك الأسئلة.','Check the question-bank columns.'));
  const parsed=[];
  const ids=new Set();
  for(const [id,curr,subject,type,rawPoints,prompt,rawOptions,answer,rawRubric] of records) {
    const points=Number(rawPoints),options=rawOptions.split('|').map((item)=>item.trim()).filter(Boolean);
    const rubric=rawRubric?rawRubric.split('|').map((criterion)=>{
      const pos=criterion.lastIndexOf(':');
      return {title:criterion.slice(0,pos).trim(),max:Number(criterion.slice(pos+1))};
    }):[];
    if (!id||ids.has(id)||!curr||!subject||!prompt||!['choice','short','essay'].includes(type)||!Number.isFinite(points)||points<=0||
        (type==='choice'&&(options.length<2||new Set(options).size!==options.length||!options.includes(answer)))||
        (type==='short'&&!answer)||(type==='essay'&&(!rubric.length||rubric.some((item)=>!item.title||!Number.isInteger(item.max)||item.max<1)||rubric.reduce((sum,r)=>sum+r.max,0)!==points))) {
      throw Error(t('راجع تعريف السؤال ','Check the definition for question ')+id);
    }
    ids.add(id);
    if (!curriculum||curriculum===curr) parsed.push({id,subject,type,points,prompt,options,answer,rubric});
  }
  if(!parsed.length) throw Error(t('لا توجد أسئلة لهذا المنهج.','There are no questions for this curriculum.'));
  questions=parsed;answers={};scores={};grading=null;
}
function grade() {
  grading=questions.map((question,index)=>{
    if (question.type!=='essay') {
      const input=answers[index]||'';
      const marks=input.trim()&&(
        question.type==='choice'?input===question.answer:question.answer.split('|').some((answer)=>normal(answer)===normal(input))
      )?question.points:0;
      return {marks,manual:false};
    }
    const values=question.rubric.map((_,criterion)=>scores[`${index}:${criterion}`]);
    if(values.some((value)=>value===undefined||value==='')) return {marks:0,manual:true};
    const nums=values.map(Number);
    if(nums.some((n,i)=>!Number.isInteger(n)||n<0||n>question.rubric[i].max)) throw Error(t('درجة المعيار خارج النطاق في السؤال ','Rubric score out of range for question ')+(index+1));
    return {marks:nums.reduce((a,b)=>a+b,0),manual:false};
  });
}
function render() {
  const total=questions.reduce((a,q)=>a+q.points,0);
  const cards=questions.map((q,i)=>`<article class="item"><h3 dir="auto">${i+1}. ${e(q.prompt)}</h3><span class="tag">${e(q.subject)} · ${q.points} ${t('درجة','points')}</span><div class="fields">${q.type==='choice'?select('answer'+i,t('الإجابة','Answer'),[['',t('اختر إجابة','Select an answer')],...q.options.map((item)=>[item,item])],answers[i]):area('answer'+i,t('الإجابة','Answer'),answers[i]||'')}</div>${q.rubric.length?`<h3>${t('معايير التقييم اليدوي','Manual scoring rubric')}</h3><div class="fields">${q.rubric.map((item,c)=>field(`score${i}-${c}`,`${item.title} / ${item.max}`,scores[`${i}:${c}`]??'','number',`min="0" max="${item.max}" step="1"`)).join('')}</div>`:''}</article>`).join('');
  const scoresBody=grading?`<p class="hint">${t('الدرجات المحتسبة','Marked points')}: ${grading.reduce((sum,item)=>sum+item.marks,0)} / ${total}</p><ul>${grading.map(({marks,manual},i)=>`<li>${t('السؤال','Question')} ${i+1}: ${manual?t('بانتظار التقييم اليدوي','Awaiting manual review'):`${marks} / ${questions[i].points}`}</li>`).join('')}</ul>`:`<p class="hint">${t('أدخل الإجابات ثم احسب الدرجات.','Enter answers and calculate scores.')}</p>`;
  $('view').innerHTML=`<div class="stats">${stat(questions.length,'exam',t('أسئلة الاختبار','Test questions'))}${stat(total,'list',t('مجموع الدرجات','Total points'))}${stat(questions.filter((q)=>q.type==='essay').length,'check',t('أسئلة مقالية','Essay questions'))}</div>`+
    panel('bank','list',t('بنك الأسئلة','Question bank'),`<div class="fields">${select('curriculum',t('المنهج','Curriculum'),[['',t('كل المناهج','All curricula')],...['MOE','British','American','IB','CBSE'].map((item)=>[item,item])],curriculum)}</div>${area('bank-csv',t('أسئلة CSV','CSV questions'),bank,true)}<p class="hint">${t('استخدم | لفصل الخيارات والمعايير، واذكر الحد لكل معيار بصيغة اسم المعيار:الدرجة.','Use | between options and rubric criteria. Write each rubric criterion as name:points.')}</p><div class="actions">${btn('hero',t(...meta.cta),'spark',true)}</div>${statusLine}`)+
    panel('assessment','exam',t('الاختبار','Assessment'),`<div class="list">${cards}</div><div class="actions no-print">${btn('grade',t('احسب الدرجات','Calculate scores'),'check',true)}${btn('export',t('تنزيل نسخة الأسئلة','Download questions'),'download')}</div>`)+panel('results','check',t('النتيجة','Results'),scoresBody);
  $('bank-csv').oninput=()=>{bank=$('bank-csv').value;};
  $('curriculum').onchange=()=>{curriculum=$('curriculum').value;};
  questions.forEach((q,i)=>{
    $('answer'+i).oninput=()=>{answers[i]=$('answer'+i).value;};
    q.rubric.forEach((_,c)=>{$(`score${i}-${c}`).oninput=()=>{scores[`${i}:${c}`]=$(`score${i}-${c}`).value;};});
  });
}
build();
shell(meta,render,{
  hero:()=>{build();render();$('assessment').scrollIntoView();},
  grade:()=>{grade();render();$('results').scrollIntoView();},
  export:()=>save('arabic-assessment.txt',questions.map((q,i)=>`${i+1}. ${q.prompt} (${q.points})\n${q.options.map((option)=>'○ '+option).join('\n')}`).join('\n\n'))
});
