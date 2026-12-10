export function solve({days, periods, blocked, teachers, subjects, classes, rooms, plan}, maxNodes=120000) {
  const tasks = plan.flatMap((request) => {
    const work = [];
    let remaining = request.count;
    for (let i=0; i<request.double; i++) {
      work.push({...request, length:2});
      remaining -= 2;
    }
    for (let i=0; i<remaining; i++) work.push({...request,length:1});
    return work;
  });
  const blockedSlots=new Set(blocked);
  const occupied=new Set();
  let nodes=0;
  const assigned=[];
  const daily=new Map();
  const byId=(values,id)=>values.find((entry)=>entry.id===id);
  const slotKey=(d,p)=>`${d}:${p}`;
  const candidates = tasks.map((task) => {
    const teacher=byId(teachers,task.teacher);
    const subject=byId(subjects,task.subject);
    const group=byId(classes,task.group);
    const result=[];
    for (let day=0; day<days; day++) {
      for (let period=0; period<=periods-task.length; period++) {
        for (const room of rooms.filter((item)=>!subject.roomType || item.type===subject.roomType)) {
          const slots=Array.from({length:task.length},(_,i)=>slotKey(day,period+i));
          if (slots.some((slot)=>blockedSlots.has(slot)||teacher.unavailable.includes(slot))) continue;
          const keys=slots.flatMap((slot)=>[`teacher:${task.teacher}:${slot}`,`class:${group.id}:${slot}`,`room:${room.id}:${slot}`]);
          result.push({day,period,room:room.id,keys,dailyKey:`${group.id}:${task.subject}:${day}`});
        }
      }
    }
    return result;
  });
  function visit(pending) {
    if (!pending.length) return true;
    if (++nodes>maxNodes) return false;
    let selection, choices;
    for (const index of pending) {
      const current=candidates[index].filter((option)=>option.keys.every((key)=>!occupied.has(key)));
      if (!current.length) return false;
      if (!choices || current.length<choices.length ||
          (current.length===choices.length && tasks[index].length>tasks[selection].length)) {
        selection=index;
        choices=current;
      }
    }
    const rest=pending.filter((index)=>index!==selection);
    choices.sort((a,b)=>(daily.get(a.dailyKey)||0)-(daily.get(b.dailyKey)||0)
      || a.period-b.period || a.day-b.day);
    for (const choice of choices) {
      if (nodes>maxNodes) return false;
      for (const key of choice.keys) occupied.add(key);
      daily.set(choice.dailyKey,(daily.get(choice.dailyKey)||0)+1);
      assigned.push({...tasks[selection],day:choice.day,period:choice.period,room:choice.room});
      if (visit(rest)) return true;
      assigned.pop();
      for (const key of choice.keys) occupied.delete(key);
      daily.set(choice.dailyKey,daily.get(choice.dailyKey)-1);
    }
    return false;
  }
  const result=visit(tasks.map((_,index)=>index));
  if (!result) return {status:nodes>maxNodes?'limit':'infeasible', lessons:[]};
  return {status:'ok', lessons:assigned.flatMap((lesson)=>Array.from({length:lesson.length},(_,i)=>({
    day:lesson.day,period:lesson.period+i,teacher:lesson.teacher,subject:lesson.subject,group:lesson.group,room:lesson.room
  })))};
}
