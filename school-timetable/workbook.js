import {e, parseCSV, t} from './ui.js';

function xml(bytes) {
  const doc = new DOMParser().parseFromString(bytes,'application/xml');
  if (doc.querySelector('parsererror')) throw new Error(t('ملف Excel غير صالح.','Invalid Excel workbook.'));
  return doc;
}

export async function sheetRows(file) {
  if (file.size>8_000_000) throw new Error(t('الحد الأقصى للملف 8 ميغابايت.','The file limit is 8 MB.'));
  if (!file.name.toLowerCase().endsWith('.xlsx')) return parseCSV(await file.text());
  const archive=await window.JSZip.loadAsync(await file.arrayBuffer());
  const workbook=xml(await archive.file('xl/workbook.xml').async('string'));
  const sheet=workbook.getElementsByTagNameNS('*','sheet')[0];
  const relations=xml(await archive.file('xl/_rels/workbook.xml.rels').async('string'));
  const relationId=sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
  const target=[...relations.getElementsByTagNameNS('*','Relationship')].find((element)=>element.getAttribute('Id')===relationId)?.getAttribute('Target');
  if (!target) throw new Error(t('لم يتم العثور على ورقة عمل.','A worksheet could not be found.'));
  const path=target.startsWith('/')?target.slice(1):'xl/'+target;
  const stringsFile=archive.file('xl/sharedStrings.xml');
  const getTexts=(node)=>[...node.getElementsByTagNameNS('*','t')].map((tag)=>tag.textContent).join('');
  const strings=stringsFile?[...xml(await stringsFile.async('string')).getElementsByTagNameNS('*','si')].map(getTexts):[];
  const doc=xml(await archive.file(path).async('string'));
  return [...doc.getElementsByTagNameNS('*','row')].map((record)=>{
    const cells=[];
    for (const cell of record.getElementsByTagNameNS('*','c')) {
      const letters=cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0]||'A';
      const index=[...letters].reduce((n,char)=>n*26+char.charCodeAt(0)-64,0)-1;
      const value=cell.getElementsByTagNameNS('*','v')[0]?.textContent||'';
      const kind=cell.getAttribute('t');
      cells[index]=(kind==='s'?strings[Number(value)]:kind==='inlineStr'?getTexts(cell):value)?.trim()||'';
    }
    return Array.from(cells,(value)=>value||'');
  }).filter((record)=>record.some(Boolean));
}

export async function workbookBlob(rows) {
  const zip=new window.JSZip();
  const ns='http://schemas.openxmlformats.org';
  zip.file('[Content_Types].xml',`<Types xmlns="${ns}/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`);
  zip.file('_rels/.rels',`<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file('xl/workbook.xml',`<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets><sheet name="Timetable" sheetId="1" r:id="rId1"/></sheets></workbook>`);
  zip.file('xl/_rels/workbook.xml.rels',`<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`);
  const content=rows.map((row,r)=>`<row r="${r+1}">${row.map((item,c)=>`<c r="${String.fromCharCode(65+c)}${r+1}" t="inlineStr"><is><t xml:space="preserve">${e(item).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'')}</t></is></c>`).join('')}</row>`).join('');
  zip.file('xl/worksheets/sheet1.xml',`<worksheet xmlns="${ns}/spreadsheetml/2006/main"><sheetData>${content}</sheetData></worksheet>`);
  return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
}
