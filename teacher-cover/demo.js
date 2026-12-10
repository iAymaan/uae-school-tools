export const demo = {
  teachers:[
    {id:'mariam', ar:'مريم الكعبي', en:'Mariam Al Kaabi', skills:['ar'], unavailable:['4:0']},
    {id:'omar', ar:'عمر المنصوري', en:'Omar Al Mansoori', skills:['math','science'], unavailable:['2:1']},
    {id:'sara', ar:'سارة أحمد', en:'Sara Ahmed', skills:['en','ar'], unavailable:[]},
    {id:'layla', ar:'ليلى حسن', en:'Layla Hassan', skills:['science','math'], unavailable:['0:0']},
    {id:'khalid', ar:'خالد علي', en:'Khalid Ali', skills:['ict','science'], unavailable:[]},
    {id:'noor', ar:'نور محمد', en:'Noor Mohammed', skills:['islamic','ar'], unavailable:[]},
    {id:'reem', ar:'ريم سالم', en:'Reem Salem', skills:['arts','en'], unavailable:[]}
  ],
  subjects:[
    {id:'ar',ar:'اللغة العربية',en:'Arabic',roomType:''},
    {id:'math',ar:'الرياضيات',en:'Mathematics',roomType:''},
    {id:'en',ar:'اللغة الإنجليزية',en:'English',roomType:''},
    {id:'science',ar:'العلوم',en:'Science',roomType:'lab'},
    {id:'ict',ar:'الحاسوب',en:'Computing',roomType:'computer'},
    {id:'islamic',ar:'التربية الإسلامية',en:'Islamic Studies',roomType:''},
    {id:'arts',ar:'الفنون',en:'Arts',roomType:''}
  ],
  rooms:[
    {id:'101',ar:'قاعة 101',en:'Room 101',type:'class'},
    {id:'102',ar:'قاعة 102',en:'Room 102',type:'class'},
    {id:'lab',ar:'معمل العلوم',en:'Science Lab',type:'lab'},
    {id:'computer',ar:'معمل الحاسوب',en:'Computer Lab',type:'computer'}
  ],
  classes:[
    {id:'7a',ar:'الصف السابع · أ',en:'Grade 7 · A'},
    {id:'7b',ar:'الصف السابع · ب',en:'Grade 7 · B'}
  ],
  plan:[]
};
for (const group of demo.classes) {
  for (const [teacher,subject,count,double] of [['mariam','ar',4,0],['omar','math',4,0],['sara','en',4,0],['layla','science',4,1],['khalid','ict',2,1],['noor','islamic',3,0],['reem','arts',2,0]]) {
    demo.plan.push({group:group.id,teacher,subject,count,double});
  }
}
export const modes = {
  regular:{start:'07:45',duration:45,periods:7,blocked:['0:4','1:4','2:4','3:4','4:4','4:5','4:6']},
  ramadan:{start:'08:30',duration:35,periods:6,blocked:['0:4','1:4','2:4','3:4','4:4','4:5']}
};
export const dayCount=5;
