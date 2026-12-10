export const $ = (id) => document.getElementById(id);
export let lang = localStorage.getItem('school-tools-language') || 'ar';
export const t = (ar,en) => lang === 'ar' ? ar : en;
export const e = (value = '') => String(value).replace(/[&<>"']/g, (letter) => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[letter]));
const shapes = {
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-12 4h2m3 0h2m-7 3h2"/>',
  people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m2-15a3 3 0 0 1 0 6m1 3a4 4 0 0 1 3 4v2"/>',
  cover:'<path d="M3 8h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
  exam:'<path d="M7 3h8l4 4v14H5V3h2m8 0v5h4M8 12h8m-8 4h5"/>',
  chart:'<path d="M4 4v16h16M8 15l4-5 4 2 4-6"/><circle cx="20" cy="6" r="1"/>',
  school:'<path d="M3 21h18M5 21V9l7-6 7 6v12m-9 0v-5h4v5M9 11h.01M15 11h.01"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3-.5 2.6-2 .9L5 5.5 3 9l2.1 1.7v2.6L3 15l2 3.5 2.5-1 2 .9L10 21h4l.5-2.6 2-.9 2.5 1 2-3.5-2.1-1.7v-2.6L21 9l-2-3.5-2.5 1-2-.9L14 3z"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  print:'<path d="M7 8V3h10v5M6 16H3V9h18v7h-3M7 13h10v8H7z"/>',
  spark:'<path d="M12 3c0 6 3 9 9 9-6 0-9 3-9 9 0-6-3-9-9-9 6 0 9-3 9-9Z"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  code:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'
};
export function icon(name,size=18) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</svg>`;
}
export function shell(meta, render, actions) {
  const paint = () => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t('rtl','ltr');
    document.documentElement.style.setProperty('--accent', meta.accent);
    document.title = t(...meta.name);
    $('app').innerHTML = `<div class="shell"><aside class="sidebar">
      <div class="brand"><img src="./logo.svg" alt=""><div>${t(...meta.name)}<small>${t('أدوات المدرسة المفتوحة','Open School Tools')}</small></div></div>
      <nav class="nav" aria-label="${t('أقسام الأداة','App sections')}"><span class="nav-caption">${t('مساحة العمل','WORKSPACE')}</span>${meta.sections.map(([id,symbol,...label],index) => `<button data-jump="${id}" aria-current="${index===0}">${icon(symbol)} ${t(...label)}</button>`).join('')}</nav>
      <footer><span class="inline">${icon('lock',15)} ${t('المعالجة داخل المتصفح','Processed in your browser')}</span><a href="./LICENSE">${icon('code',15)} ${t('رخصة مفتوحة المصدر','Open-source license')}</a></footer>
      </aside><main><header class="topbar"><span class="inline"><span class="school-mark" aria-hidden="true"></span>${t('أدوات مدارس الإمارات','UAE School Tools')}</span>${btn('language',t('English','العربية'),'globe')}</header>
      <div class="content"><header class="hero"><div class="hero-copy"><h1>${t(...meta.name)}</h1><p>${t(...meta.description)}</p><div class="actions">${btn('hero',t(...meta.cta),'spark',true)}</div></div><div class="hero-art" aria-hidden="true"><div class="art-toolbar"><i></i><i></i><i></i></div><div class="art-grid">${'<i></i>'.repeat(20)}</div><div class="art-icon">${icon(meta.icon,28)}</div></div></header><div id="view"></div></div></main></div>`;
    render();
  };
  $('app').addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const {action,jump} = button.dataset;
    if (jump) {
      document.querySelectorAll('[data-jump]').forEach((item) => item.setAttribute('aria-current', String(item===button)));
      $(jump)?.scrollIntoView({behavior:'smooth'});
    }
    if (action === 'language') {
      lang = t('en','ar');
      localStorage.setItem('school-tools-language',lang);
      actions.languageChanged?.();
      paint();
    } else if (action && actions[action]) {
      try { await actions[action](button); }
      catch (error) { status(error.message,true); }
    }
  });
  paint();
}
export function btn(action,label,symbol,primary=false) {
  return `<button type="button" class="btn ${primary?'primary':''}" data-action="${action}">${symbol?icon(symbol,15):''}${e(label)}</button>`;
}
export function panel(id,symbol,title,body,tools='',print=false) {
  return `<section id="${id}" class="panel ${print?'printable':''}"><div class="panel-head"><h2>${icon(symbol)} ${e(title)}</h2>${tools}</div><div class="panel-body">${body}</div></section>`;
}
export function stat(value,symbol,label) {
  return `<div class="stat"><span class="square">${icon(symbol)}</span><div><strong>${e(value)}</strong><small>${e(label)}</small></div></div>`;
}
export function field(id,label,value='',type='text',attributes='') {
  return `<label class="field">${e(label)}<input id="${id}" type="${type}" value="${e(value)}" ${attributes}></label>`;
}
export function area(id,label,value='',data=false) {
  return `<label class="field">${e(label)}<textarea id="${id}" ${data?'class="data-editor" spellcheck="false"':''}>${e(value)}</textarea></label>`;
}
export function select(id,label,options,value='') {
  return `<label class="field">${e(label)}<select id="${id}">${options.map(([key,name])=>`<option value="${e(key)}"${String(key)===String(value)?' selected':''}>${e(name)}</option>`).join('')}</select></label>`;
}
export const statusLine = '<p id="status" class="status" role="status" aria-live="polite"></p>';
export function status(message='',error=false) {
  const node = $('status');
  if (node) {
    node.textContent = message;
    node.dataset.error = error;
  }
}
export function save(name, data, type='text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([data], {type}));
  const link = document.createElement('a');
  link.href=url;
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function csv(rows, spreadsheetSafe = true) {
  return '\ufeff' + rows.map((row) => row.map((cell) => {
    let value = String(cell ?? '');
    if (spreadsheetSafe && /^[\s\u200b]*[=+@-]/.test(value)) value = "'" + value;
    return '"' + value.replaceAll('"','""') + '"';
  }).join(',')).join('\r\n');
}
export function parseCSV(data) {
  const rows = [];
  let quoted = false, field = '', row = [];
  const source = data.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  for (let i=0; i<source.length; i++) {
    const char = source[i];
    if (char === '"' && quoted && source[i+1] === '"') { field+='"'; i++; }
    else if (char === '"' && (quoted || !field)) quoted = !quoted;
    else if ((char === ',' || char === '\n') && !quoted) {
      row.push(field.trim()); field='';
      if (char === '\n') { if (row.some(Boolean)) rows.push(row); row=[]; }
    } else field += char;
  }
  if (quoted) throw new Error(t('راجع علامات الاقتباس في الملف.','Check the quotation marks in the file.'));
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}
export function table(headers,rows,cls='') {
  return `<div class="table-wrap"><table class="${cls}"><thead><tr>${headers.map((name)=>`<th scope="col">${e(name)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}
export const row = (...cells) => '<tr>'+cells.map((cell)=>`<td>${e(cell)}</td>`).join('')+'</tr>';
export const days = () => t(['الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'],['Monday','Tuesday','Wednesday','Thursday','Friday']);
export async function copy(text) {
  if (!text) return;
  await navigator.clipboard.writeText(text);
  status(t('تم النسخ.','Copied.'));
}
