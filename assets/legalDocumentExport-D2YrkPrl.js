import{o as e}from"./rolldown-runtime-BCiCTKAo.js";import{t}from"./jspdf.es.min-B9-BPsst.js";import{t as n}from"./html2canvas-B1Eb6BCh.js";import{t as r}from"./watermarkService-DbXreQ8J.js";import{a as i,c as a,d as o,f as s,i as c,l,m as u,n as d,p as f,r as p,s as m,t as h,u as g}from"./dist-B_B7ZV8C.js";var _=e(n(),1);function v(e){return e.replace(/[/\\?%*:|"<>]/g,`_`).replace(/\s+/g,`_`).substring(0,80)}function y(e){if(!e)return``;let t=e;return t=t.replace(/#{1,4}\s*(?:SADARKAA\s*BALAA\s*SEERAA|OVERALL\s*RISK\s*RATING|የህግ\s*ስጋት\s*ደረጃ)[\s\S]*?(?=(?:#{1,4}\s*[^\n]+|\n\n[A-Z0-9]|$))/gi,``),t=t.replace(/\*\*Rating:\*\*[\s\S]*?\n/gi,``),t=t.replace(/\*\*Risk\s*Index:\*\*[\s\S]*?\n/gi,``),t=t.replace(/\*\*Executive\s*Assessment:\*\*[\s\S]*?\n\n/gi,``),t=t.replace(/Qabxii\s*\d+\s*\(HiikaSADARKAA[\s\S]*?\n/gi,``),t=t.replace(/SADARKAA\s*BALAA\s*SEERAA[\s\S]*?(?=\n\n|\n[A-Z]|$)/gi,``),t.trim()}async function b(e,n,i){let a=typeof e==`string`?document.getElementById(e):e;if(!a)throw Error(`Legal print container element not found for PDF export.`);i?.(`Preparing document for high-resolution rendering...`);let o=await(0,_.default)(a,{scale:2,useCORS:!0,logging:!1,backgroundColor:`#ffffff`,windowWidth:800,onclone:e=>{let t=e.getElementById(`legal-print-container`);t&&(t.style.width=`800px`,t.style.maxWidth=`800px`,t.style.margin=`0 auto`,t.style.backgroundColor=`#ffffff`,t.style.boxShadow=`none`,t.querySelectorAll(`.legal-letterhead, .letterhead-header, .legal-signatory-block`).forEach(e=>e.remove()))}});i?.(`Generating PDF pages...`);let s=new t({orientation:`portrait`,unit:`mm`,format:`a4`}),c=Math.floor(o.width*277/190),l=Math.ceil(o.height/c),u=0,d=0;for(;u<o.height;){d>0&&s.addPage();let e=Math.min(c,o.height-u),t=document.createElement(`canvas`);t.width=o.width,t.height=e;let n=t.getContext(`2d`);if(n){n.fillStyle=`#ffffff`,n.fillRect(0,0,t.width,t.height),n.save(),n.translate(t.width/2,t.height/2),n.rotate(-Math.PI/6),n.font=`bold 96px sans-serif`,n.fillStyle=`rgba(100, 116, 139, 0.05)`,n.textAlign=`center`,n.textBaseline=`middle`,n.fillText(`SEERAAI`,0,0),n.restore(),n.drawImage(o,0,u,o.width,e,0,0,o.width,e);let r=t.toDataURL(`image/png`),i=e*190/o.width;s.addImage(r,`PNG`,10,10,190,i,void 0,`FAST`)}let r=d+1;s.setFont(`helvetica`,`normal`),s.setFontSize(9),s.setTextColor(100,100,100);let i=`Page ${r} of ${l}`;s.setDrawColor(210,215,220),s.setLineWidth(.2),s.line(10,285,200,285),s.text(`CONFIDENTIAL - SEERA AI ORO ETHIOPIA`,10,290),s.text(i,200-s.getTextWidth(i),290),u+=e,d++}r(s),i?.(`Saving PDF file...`),s.save(n.endsWith(`.pdf`)?n:`${n}.pdf`)}async function x(e,t,n){let{title:r,taskType:_,refNumber:v,gregorianDate:b,ethiopianDate:x,sections:S,branding:C,includeLetterhead:w=!1,includeSignatureBlock:T=!1}=e;n?.(`Creating structured Word document...`);let E=[];if(w){let e=C.firmNameOm||`OGEESSA SEERAA`,t=`${C.firmNameAm||`የሕግ ባለሙያ`} • ${C.firmNameEn||`LEGAL EXPERT`}`,n=C.facebookPage?`Facebook: ${C.facebookPage}`:C.phone?`Tel: ${C.phone}`:`Facebook: facebook.com/ayele.bedha`,r=`${C.advocateName||`Ayele Be Dha (Ogeessa Seeraa)`} (${C.licenseNumber||`FDRE-JURIST/2026`}) | ${C.officeAddress||`Finfinnee, Ethiopia`} | ${n}`;E.push(new l({alignment:h.CENTER,spacing:{after:60},children:[new f({text:e.toUpperCase(),bold:!0,size:26,font:`Times New Roman`,color:`0F172A`})]}),new l({alignment:h.CENTER,spacing:{after:60},children:[new f({text:t,bold:!0,size:20,font:`Noto Sans Ethiopic`,color:`334155`})]}),new l({alignment:h.CENTER,spacing:{after:200},border:{bottom:{color:`0F172A`,space:4,style:d.SINGLE,size:16}},children:[new f({text:r,size:16,font:`Times New Roman`,color:`64748B`})]}))}let D=new g({width:{size:100,type:u.PERCENTAGE},borders:{top:{style:d.NONE,size:0,color:`FFFFFF`},bottom:{style:d.NONE,size:0,color:`FFFFFF`},left:{style:d.NONE,size:0,color:`FFFFFF`},right:{style:d.NONE,size:0,color:`FFFFFF`},insideHorizontal:{style:d.NONE,size:0,color:`FFFFFF`},insideVertical:{style:d.NONE,size:0,color:`FFFFFF`}},rows:[new s({children:[new o({width:{size:50,type:u.PERCENTAGE},children:[new l({spacing:{after:40},children:[new f({text:`DOCUMENT REF: `,bold:!0,size:18}),new f({text:v,size:18,font:`Courier New`})]}),new l({children:[new f({text:`CATEGORY: `,bold:!0,size:18}),new f({text:_.toUpperCase(),size:18})]})]}),new o({width:{size:50,type:u.PERCENTAGE},children:[new l({alignment:h.RIGHT,spacing:{after:40},children:[new f({text:`DATE: `,bold:!0,size:18}),new f({text:b,size:18})]}),new l({alignment:h.RIGHT,children:[new f({text:`ETHIOPIAN DATE: `,bold:!0,size:18}),new f({text:x,size:18,font:`Noto Sans Ethiopic`})]})]})]})]});if(E.push(D),E.push(new l({alignment:h.CENTER,spacing:{before:240,after:240},border:{top:{color:`0F172A`,space:6,style:d.SINGLE,size:12},bottom:{color:`0F172A`,space:6,style:d.SINGLE,size:12}},children:[new f({text:r.toUpperCase(),bold:!0,size:28,font:`Times New Roman`,color:`0F172A`})]})),S.forEach((e,t)=>{S.length>1&&E.push(new l({alignment:h.LEFT,spacing:{before:200,after:120},border:{left:{color:`0F172A`,space:8,style:d.SINGLE,size:24},bottom:{color:`E2E8F0`,space:4,style:d.SINGLE,size:6}},children:[new f({text:`  ${e.title.toUpperCase()}  `,bold:!0,size:22,font:e.lang===`am`?`Noto Sans Ethiopic`:`Times New Roman`,color:`0F172A`}),new f({text:`[${e.lang===`om`?`Afaan Oromoo`:e.lang===`am`?`አማርኛ`:`English`}]`,size:16,color:`64748B`,italics:!0})]})),y(e.text).split(/\n\s*\n/).forEach(t=>{let n=t.trim();if(!n)return;let r=n.startsWith(`KEEYYATA`)||n.startsWith(`አንቀጽ`)||n.startsWith(`ARTICLE`)||n.startsWith(`CLAUSE`)||n.startsWith(`#`)||/^[0-9]+\.\s/.test(n);E.push(new l({alignment:r?h.LEFT:h.JUSTIFIED,spacing:{before:r?140:60,after:80,line:320},children:[new f({text:n.replace(/^#+\s*/,``),bold:r,size:22,font:e.lang===`am`?`Noto Sans Ethiopic`:`Times New Roman`,color:`1E293B`})]}))})}),T){E.push(new l({alignment:h.CENTER,spacing:{before:360,after:140},border:{top:{color:`0F172A`,space:6,style:d.SINGLE,size:12}},children:[new f({text:`MALLATTOO QAAMOLEE FI RAGAALEE / የተዋዋዮች እና የምስክሮች ፊርማ / EXECUTION & ATTESTATION`,bold:!0,size:18,font:`Times New Roman`,color:`0F172A`})]}));let e=new g({width:{size:100,type:u.PERCENTAGE},borders:{top:{style:d.SINGLE,size:6,color:`CBD5E1`},bottom:{style:d.SINGLE,size:6,color:`CBD5E1`},left:{style:d.NONE,size:0,color:`FFFFFF`},right:{style:d.NONE,size:0,color:`FFFFFF`},insideHorizontal:{style:d.NONE,size:0,color:`FFFFFF`},insideVertical:{style:d.SINGLE,size:6,color:`CBD5E1`}},rows:[new s({children:[new o({width:{size:50,type:u.PERCENTAGE},children:[new l({spacing:{after:60},children:[new f({text:`Gargala 1ffaa / 1ኛ ተዋዋይ / Party 1:`,bold:!0,size:18})]}),new l({spacing:{after:40},children:[new f({text:`Maqaa / ስም: ____________________________`,size:18})]}),new l({spacing:{after:40},children:[new f({text:`Mallattoo / ፊርማ: _______________________`,size:18})]}),new l({children:[new f({text:`Guyyaa / ቀን: __________________________`,size:18})]})]}),new o({width:{size:50,type:u.PERCENTAGE},children:[new l({spacing:{after:60},children:[new f({text:`Gargala 2ffaa / 2ኛ ተዋዋይ / Party 2:`,bold:!0,size:18})]}),new l({spacing:{after:40},children:[new f({text:`Maqaa / ስም: ____________________________`,size:18})]}),new l({spacing:{after:40},children:[new f({text:`Mallattoo / ፊርማ: _______________________`,size:18})]}),new l({children:[new f({text:`Guyyaa / ቀን: __________________________`,size:18})]})]})]})]});E.push(e);let t=new g({width:{size:100,type:u.PERCENTAGE},borders:{top:{style:d.NONE,size:0,color:`FFFFFF`},bottom:{style:d.SINGLE,size:6,color:`CBD5E1`},left:{style:d.NONE,size:0,color:`FFFFFF`},right:{style:d.NONE,size:0,color:`FFFFFF`},insideHorizontal:{style:d.NONE,size:0,color:`FFFFFF`},insideVertical:{style:d.SINGLE,size:6,color:`CBD5E1`}},rows:[new s({children:[new o({width:{size:50,type:u.PERCENTAGE},children:[new l({spacing:{before:80,after:40},children:[new f({text:`Ragaa 1ffaa / 1ኛ ምስክር / Witness 1 (Civil Code 1727):`,bold:!0,size:16})]}),new l({children:[new f({text:`Maqaa: ________________ Mallattoo: ___________`,size:16})]})]}),new o({width:{size:50,type:u.PERCENTAGE},children:[new l({spacing:{before:80,after:40},children:[new f({text:`Ragaa 2ffaa / 2ኛ ምስክር / Witness 2 (Civil Code 1727):`,bold:!0,size:16})]}),new l({children:[new f({text:`Maqaa: ________________ Mallattoo: ___________`,size:16})]})]})]})]});E.push(t)}let O=new p({sections:[{properties:{page:{margin:{top:1134,bottom:1134,left:1134,right:1134}}},headers:{default:new i({children:[new l({alignment:h.CENTER,children:[new f({text:`SEERAAI`,size:64,color:`E2E8F0`,bold:!0,font:`Times New Roman`})]})]})},footers:{default:new c({children:[new l({alignment:h.CENTER,children:[new f({text:`SeeraAI Legal Assistant • FDRE Standard Document • Page `,size:16,color:`94A3B8`}),new f({children:[a.CURRENT],size:16,color:`94A3B8`}),new f({text:` of `,size:16,color:`94A3B8`}),new f({children:[a.TOTAL_PAGES],size:16,color:`94A3B8`})]})]})},children:E}]});n?.(`Packing and saving Word .docx file...`);let k=await m.toBlob(O),A=URL.createObjectURL(k),j=document.createElement(`a`);j.href=A,j.download=t.endsWith(`.docx`)?t:`${t}.docx`,j.click(),URL.revokeObjectURL(A)}function S(e,t,n,r=!0){let i=typeof e==`string`?document.getElementById(e):e;if(!i)throw Error(`Element not found for Word export.`);let a=``;r&&(a=`<div style="position: absolute; top: 40%; left: 50%; transform: translate(-50%, -50%) rotate(-35deg); font-size: 36pt; font-weight: 800; color: rgba(15, 23, 42, 0.05); pointer-events: none; text-transform: uppercase; letter-spacing: 0.25em; white-space: nowrap; z-index: 0;">CONFIDENTIAL - SEERA AI ORO ETHIOPIA</div>`);let o=`<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset="utf-8">
  <title>${n}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page Section1 {
      size: 595.3pt 841.9pt; /* A4 */
      margin: 54.0pt 54.0pt 54.0pt 54.0pt;
      mso-header-margin: 36.0pt;
      mso-footer-margin: 36.0pt;
      mso-paper-source: 0;
    }
    div.Section1 {
      page: Section1;
      max-width: 800px;
      margin: 0 auto;
      background: #ffffff;
      padding: 40px;
      font-family: 'Inter', 'Noto Sans Ethiopic', 'Times New Roman', Georgia, serif;
      font-size: 11pt;
      line-height: 1.6;
      color: #0f172a;
      position: relative;
    }
    .legal-print-wrapper {
      position: relative;
      background: #ffffff;
      color: #0f172a;
    }
    .legal-content-body {
      font-size: 11pt;
      line-height: 1.65;
      text-align: justify;
      color: #1e293b;
      white-space: pre-wrap;
    }
    .legal-lang-header {
      background-color: #f1f5f9;
      border-left: 5px solid #0f172a;
      padding: 8px 12px;
      margin-bottom: 12px;
      font-weight: bold;
    }
    .legal-signatory-block {
      border-top: 2px solid #0f172a;
      margin-top: 30px;
      padding-top: 15px;
    }
  </style>
</head>
<body>
  <div class="Section1">
    ${a}
    ${i.innerHTML}
  </div>
</body>
</html>`,s=new Blob([o],{type:`application/msword;charset=utf-8`}),c=URL.createObjectURL(s),l=document.createElement(`a`);l.href=c;let u=v(t);l.download=u.endsWith(`.doc`)||u.endsWith(`.docx`)?u:`${u}.doc`,l.click(),URL.revokeObjectURL(c)}async function C(e,t,n=`Sanada Seeraa / Legal Document`){if(typeof navigator>`u`)return!1;let r=new File([e],t,{type:e.type||`application/pdf`});if(navigator.canShare&&navigator.canShare({files:[r]}))try{return await navigator.share({title:n,text:`⚖️ ${n} - SeeraAI Legal Document`,files:[r]}),!0}catch(e){e.name!==`AbortError`&&console.warn(`Native file chooser share failed:`,e)}let i=URL.createObjectURL(e),a=document.createElement(`a`);return a.href=i,a.target=`_blank`,a.rel=`noopener noreferrer`,a.download=t,document.body.appendChild(a),a.click(),document.body.removeChild(a),setTimeout(()=>URL.revokeObjectURL(i),1e4),!1}async function w(e,t,n,r){let i=v(e.title||`Legal_Document`),a=y(e.content||``),o=`ETH-LAW/${new Date(e.createdAt||Date.now()).getFullYear()}/${(e.id||`DOC`).slice(-6).toUpperCase()}`,s=new Date(e.createdAt||Date.now()).toLocaleDateString(),c=new Date(e.createdAt||Date.now()).toLocaleDateString(`am-ET`);if(t===`word`){r?.(`Generating Microsoft Word document...`),await x({title:e.title,taskType:e.taskType||`contract`,refNumber:o,gregorianDate:s,ethiopianDate:c,sections:[{lang:e.outputLanguages?.[0]||`om`,title:e.title,text:a}],branding:n||{firmNameOm:`SAI ETHIO • OGEESSA SEERAA`,firmNameAm:`የሕግ ባለሙያ`,firmNameEn:`LEGAL EXPERT & ADVOCATE`,advocateName:`Ayele Be Dha`,roleTitle:`Ogeessa Seeraa`,licenseNumber:`FDRE-JURIST/2026`,officeAddress:`Finfinnee, Ethiopia`,showSealOnPdf:!0},includeLetterhead:!0,includeSignatureBlock:!0},`${i}.docx`,r);return}r?.(`Preparing official printable legal document...`);let l=document.createElement(`div`);l.id=`direct-export-legal-container`,l.style.position=`fixed`,l.style.left=`-9999px`,l.style.top=`0`,l.style.width=`800px`,l.style.padding=`40px 48px`,l.style.background=`#ffffff`,l.style.color=`#0f172a`,l.style.fontFamily=`serif`,l.style.fontSize=`12pt`,l.style.lineHeight=`1.7`,l.style.boxSizing=`border-box`,l.style.zIndex=`-1000`;let u=n?.firmNameOm||`SAI ETHIO • OGEESSA SEERAA`,d=n?.advocateName||`Ayele Be Dha (Ogeessa Seeraa)`;l.innerHTML=`
    <div style="border: 2px solid #0f172a; padding: 24px; position: relative;">
      <!-- Header -->
      <div style="text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px;">
        <div style="font-size: 20pt; font-weight: bold; letter-spacing: 1px; color: #0f172a;">${u}</div>
        <div style="font-size: 10pt; color: #475569; margin-top: 4px;">FEDERAL DEMOCRATIC REPUBLIC OF ETHIOPIA • LEGAL DOCUMENT</div>
        <div style="font-size: 9pt; color: #64748b; margin-top: 2px;">Advocate: ${d} | Lic: ${n?.licenseNumber||`FDRE-JURIST/2026`} | ${n?.officeAddress||`Finfinnee / Addis Ababa, Ethiopia`}</div>
      </div>

      <!-- Metadata Table -->
      <table style="width: 100%; font-size: 9pt; margin-bottom: 20px; border-bottom: 1px dashed #cbd5e1; padding-bottom: 8px;">
        <tr>
          <td style="text-align: left; font-weight: bold; color: #334155;">REF NO: <span style="font-family: monospace; font-weight: normal;">${o}</span></td>
          <td style="text-align: right; color: #334155;">DATE: ${s} (${c})</td>
        </tr>
      </table>

      <!-- Document Title -->
      <div style="text-align: center; margin: 20px 0; border-top: 1px solid #0f172a; border-bottom: 1px solid #0f172a; padding: 8px 0;">
        <div style="font-size: 14pt; font-weight: bold; text-transform: uppercase; color: #0f172a;">${e.title}</div>
      </div>

      <!-- Document Content -->
      <div style="font-size: 11pt; line-height: 1.8; text-align: justify; color: #1e293b; white-space: pre-wrap; margin-bottom: 36px; min-height: 250px;">
${a}
      </div>

      <!-- Signatory & Seal Block -->
      <div style="margin-top: 40px; border-top: 1px solid #0f172a; padding-top: 16px; display: flex; justify-content: space-between; align-items: flex-end;">
        <div style="font-size: 9pt; color: #64748b; max-width: 320px;">
          <div>Mirkaneessa Seeraa / Legal Certification</div>
          <div>Guca Seeraa Biyyoolessaa RDFI fi Naannoo Oromiyaa</div>
          <div style="margin-top: 4px; font-size: 8pt; color: #94a3b8;">Sanada seera-qabeessa • SeeraAI Assistant</div>
        </div>

        <div style="text-align: center;">
          <div style="display: inline-block; width: 80px; height: 80px; border: 2px dashed #b45309; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #b45309; font-size: 8pt; font-weight: bold; text-align: center; margin-bottom: 6px; padding: 4px;">
            <span>ASXAA SEERAA<br/>SEAL</span>
          </div>
          <div style="font-size: 9pt; font-weight: bold; color: #0f172a;">${d}</div>
          <div style="font-size: 8pt; color: #64748b;">Mallattoo / Signature: __________________</div>
        </div>
      </div>
    </div>
  `,document.body.appendChild(l);try{await b(l,`${i}.pdf`,r)}finally{document.body.contains(l)&&document.body.removeChild(l)}}export{C as a,S as i,x as n,y as o,b as r,v as s,w as t};