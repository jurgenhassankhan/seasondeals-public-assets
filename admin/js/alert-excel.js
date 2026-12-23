// Produce an OOXML workbook locally. No external service, rich text or formulas.
(() => {
  'use strict';
  const enc=new TextEncoder();
  const xml=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  function crc32(bytes) {
    let n=0xffffffff;
    for(const b of bytes) {
      n^=b;
      for(let bit=0;bit<8;bit++) n=(n>>>1)^((n&1)?0xedb88320:0);
    }
    return (~n)>>>0;
  }
  function zip(files) {
    const dir=[], body=[];
    let pos=0, size=0;
    const u16=i=>new Uint8Array([i,i>>>8]);
    const u32=i=>new Uint8Array([i,i>>>8,i>>>16,i>>>24]);
    for(const [path,src] of Object.entries(files)){
      const name=enc.encode(path), bytes=enc.encode(src);
      const fields=[u16(20),u16(0),u16(0),u16(0),u16(33),u32(crc32(bytes)),u32(bytes.length),u32(bytes.length),u16(name.length),u16(0)];
      body.push(u32(0x04034b50),...fields,name,bytes);
      dir.push(u32(0x02014b50),u16(20),...fields,u16(0),u16(0),u16(0),u32(0),u32(pos),name);
      pos+=30+name.length+bytes.length;
      size+=46+name.length;
    }
    const n=Object.keys(files).length;
    return new Blob([...body,...dir,u32(0x06054b50),u16(0),u16(0),u16(n),u16(n),u32(size),u32(pos),u16(0)],
      {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  function workbook(rows){
    const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const relationships=(type,path)=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+path+'"/></Relationships>';
    const data=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>').join('')+'</row>').join('');
    return zip({
      '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      '_rels/.rels':relationships('officeDocument','xl/workbook.xml'),
      'xl/workbook.xml':'<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="Weekendalert" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels':relationships('worksheet','worksheets/sheet1.xml'),
      'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="38" customWidth="1"/><col min="2" max="6" width="26" customWidth="1"/></cols><sheetData>'+data+'</sheetData><autoFilter ref="A1:F'+rows.length+'"/></worksheet>'
    });
  }
  window.downloadAlertContacts=rows=>{
    const url=URL.createObjectURL(workbook(rows)), a=document.createElement('a');
    a.href=url;
    a.download='Weekendalert-bevestigd-'+new Date().toISOString().slice(0,10)+'.xlsx';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
})();
