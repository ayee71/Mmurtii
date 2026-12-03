import{c as e}from"./api-BYNR-m75.js";import{P as t}from"./storage-Cq_aLZ-a.js";import{n}from"./encoding-B2eoKyC-.js";function r(e){if(e===0)return`0 Bytes`;let t=1024,n=[`Bytes`,`KB`,`MB`,`GB`],r=Math.floor(Math.log(e)/Math.log(t));return parseFloat((e/t**r).toFixed(2))+` `+n[r]}async function i(e){return new Promise((t,r)=>{let i=new FileReader;i.onload=r=>{let i=r.target?.result||``;if(e.type.includes(`text`)||e.name.endsWith(`.txt`)||e.name.endsWith(`.md`))t({text:i,base64:n(i)});else{let n=i.includes(`,`)?i.split(`,`)[1]:i;t({text:`[File Content from ${e.name}]`,base64:n})}},i.onerror=e=>r(e),e.type.includes(`text`)||e.name.endsWith(`.txt`)||e.name.endsWith(`.md`)?i.readAsText(e):i.readAsDataURL(e)})}async function a(t,n,r=`om`){let i=`Analyze this legal court document file "${t}". Extract the structured legal entities in JSON format.
Content snippet/text:
${n.slice(0,3e3)}

Strict Requirement: Return ONLY a valid JSON object without markdown fences, with these exact keys:
{
  "caseName": "Extracted case name or parties involved (e.g. 'Malkaa Toluu vs Obbo Guddataa' or 'Prosecutor vs Gemechu')",
  "referenceNumber": "File or Case Number if found (e.g. '154211/2016')",
  "extractedDate": "Date mentioned in doc (e.g. '24/02/2016 E.C.' or '2024-05-12')",
  "docType": "Document type (e.g. 'Himannaa / Statement of Claim', 'Waamicha / Summons', 'Murtii / Verdict', 'Ol-iyyannoo / Appeal', 'Waliigaltee / Contract', 'Aangoo Abukaattummaa / Power of Attorney')",
  "courtName": "Court name if present (e.g. 'Mana Murtii Waliigalaa Oromiyaa' or 'Federal High Court')",
  "summary": "Concise 1-2 sentence executive summary of the document",
  "tags": ["Tag1", "Tag2"]
}`;try{let t=await e({prompt:i,taskType:`explain_law`,outputLanguages:[r],modelTier:`gemini-4-hydrogen`}),n=t.content?t.content.replace(/```json/g,``).replace(/```/g,``).trim():``,a=JSON.parse(n);return{caseName:a.caseName||`Galmee Court File`,referenceNumber:a.referenceNumber||`N/A`,extractedDate:a.extractedDate||new Date().toISOString().split(`T`)[0],docType:a.docType||`Sanada Seeraa / Court Doc`,courtName:a.courtName||`Mana Murtii`,summary:a.summary||`Sanada seeraa olkaa'ame.`,tags:Array.isArray(a.tags)?a.tags:[`Batch Processed`]}}catch(e){console.warn(`AI entity extraction fallback for:`,t,e);let n=t.toLowerCase(),r=`Sanada Seeraa / Legal Document`;return n.includes(`claim`)||n.includes(`himannaa`)?r=`Himannaa (Statement of Claim)`:n.includes(`summons`)||n.includes(`waamicha`)?r=`Waamicha (Court Summons)`:n.includes(`verdict`)||n.includes(`murtii`)?r=`Murtii (Court Verdict)`:n.includes(`contract`)||n.includes(`waliigaltee`)?r=`Waliigaltee (Contract)`:(n.includes(`appeal`)||n.includes(`ol-iyyannoo`))&&(r=`Ol-iyyannoo (Appeal)`),{caseName:t.replace(/\.[^/.]+$/,``).replace(/_/g,` `),referenceNumber:`N/A`,extractedDate:new Date().toISOString().split(`T`)[0],docType:r,courtName:`Mana Murtii / Court`,summary:`Sanada seeraa "${t}" olkaa'ame.`,tags:[`Batch Upload`]}}}async function o(e,t,n){let o=[];for(let s=0;s<e.length;s++){let c=e[s],l={id:`batch_doc_${Date.now()}_${s}_${Math.random().toString(36).substring(2,6)}`,fileName:c.name,fileSizeFormatted:r(c.size),mimeType:c.type||`application/pdf`,extractedText:``,caseName:`Processing...`,referenceNumber:`...`,extractedDate:`...`,docType:`Analyzing...`,courtName:`...`,summary:`AI is extracting legal entities...`,tags:[`Batch`],status:`processing`};n&&n(s,e.length,l);try{let{text:e,base64:n}=await i(c);l.fileBase64=n,l.extractedText=e;let r=await a(c.name,e||c.name,t);l.caseName=r.caseName,l.referenceNumber=r.referenceNumber,l.extractedDate=r.extractedDate,l.docType=r.docType,l.courtName=r.courtName,l.summary=r.summary,l.tags=r.tags,l.status=`completed`}catch(e){l.status=`error`,l.errorMessage=e.message||`Processing failed`}o.push(l),n&&n(s+1,e.length,l)}return o}async function s(e){let n=[];for(let r of e)if(r.status===`completed`){let e=t({title:`${r.docType}: ${r.caseName}`,taskType:`general`,prompt:`Batch Upload: ${r.fileName} | Case: ${r.caseName}`,outputLanguages:[`om`],content:`━━━━━━━━━━━━━━━━━━━━
SANADA SEERAA BATCH UPLOAD
━━━━━━━━━━━━━━━━━━━━
📄 Sanada: ${r.fileName}
🏛️ Mana Murtii: ${r.courtName}
⚖️ Dhimma/Case Name: ${r.caseName}
🔢 Lakk. Galmee: ${r.referenceNumber}
📅 Guyyaa: ${r.extractedDate}
📌 Gosa Sanadaa: ${r.docType}

GUDUNFAA / SUMMARY:
${r.summary}

BARREEFFAMA GUUTUU:
${r.extractedText||`Sanada PDF/Image olkaa'ame.`}`,tags:[...r.tags,r.docType,r.caseName,`Batch Upload`],caseName:r.caseName,extractedDate:r.extractedDate,docType:r.docType});n.push(e)}return n}export{s as i,o as n,i as r,r as t};