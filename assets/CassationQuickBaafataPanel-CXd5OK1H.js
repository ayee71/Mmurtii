import{o as e}from"./rolldown-runtime-BCiCTKAo.js";import{a as t,n}from"./vendor-react-DOTs67xf.js";import{_t as r,at as i}from"./index-CDzgoeaD.js";import{t as a}from"./briefcase-DGuHNx-m.js";import{t as o}from"./calculator-ovr3JpJ8.js";import{t as s}from"./check-CiYGaWWS.js";import{t as c}from"./download-3UDZE15b.js";import{t as ee}from"./external-link-C46YDPyb.js";import{t as te}from"./eye-BlT8qL8o.js";import{t as ne}from"./file-check-2-BGBYSlBb.js";import{t as re}from"./file-text-BKfZUeEq.js";import{t as ie}from"./folder-open-D1-gT83q.js";import{t as ae}from"./gavel-CitlA1I8.js";import{t as oe}from"./info-Bu0djE8W.js";import{t as se}from"./landmark-CbUejhx8.js";import{n as ce,t as le}from"./sun-Cwq475_a.js";import{t as l}from"./createLucideIcon-KhutRKF1.js";import{t as ue}from"./plus-DK2wZMz5.js";import{t as de}from"./scale-Rr-rR775.js";import{t as u}from"./search-gshLiuFf.js";import{t as fe}from"./trash-2-DckGfEKi.js";import{t as pe}from"./upload-CdvE85YV.js";import{t as me}from"./users-DQ1oS27A.js";import{a as he}from"./CassationLibraryView-BLSdbjMd.js";import{a as d,n as f}from"./legislationDatabase-DJD2ZK47.js";import{t as ge}from"./CourtFeeCalculator-D0eD4KAc.js";var _e=l(`notebook-pen`,[[`path`,{d:`M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4`,key:`re6nr2`}],[`path`,{d:`M2 6h4`,key:`aawbzj`}],[`path`,{d:`M2 10h4`,key:`l0bgd4`}],[`path`,{d:`M2 14h4`,key:`1gsvsf`}],[`path`,{d:`M2 18h4`,key:`1bu2t1`}],[`path`,{d:`M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z`,key:`pqwjuv`}]]),p=e(t(),1),m={published:{om:`Murteewwan Ijibbaataa Maxxanfaman`,am:`የታተሙ የሰበር ውሳኔዎች`,en:`Published Cassation Rulings`},criminal:{om:`Maxxansa Addaa Yakkaa`,am:`የወንጀል ልዩ እትም`,en:`Criminal Law Special Edition`},seven_judges:{om:`Murteewwan Abbootii Seeraa 7`,am:`የ7 ዳኞች ችሎት ውሳኔዎች`,en:`Seven-Judge Full Bench Rulings`},women_children:{om:`Maxxansa Addaa Daa'immanii fi Dubartootaa`,am:`የሕፃናትና ሴቶች ልዩ እትም`,en:`Women & Children Special Edition`},unpublished:{om:`Murteewwan Hin Maxxanfamne`,am:`ያልታተሙ የሰበር ውሳኔዎች`,en:`Unpublished Bench Decisions`},hof:{om:`Murteewwan Mana Maree Federeeshinii`,am:`የፌዴሬሽን ምክር ቤት ውሳኔዎች`,en:`House of Federation Constitutional Rulings`},forms:{om:`Unkaalee Himannaa`,am:`የክስና የአቤቱታ ቅጾች`,en:`Court Pleading Templates`}},h=`seeraai_notes`,ve=`seeraai_hub_font_scale`,ye=`seeraai_hub_surface_theme`,g=`seeraai_pdf_db`,_=`pdfs`;function be(e){return Number.isFinite(e)?Math.min(1.25,Math.max(.85,Number(e.toFixed(2)))):1}function xe(e){return!Number.isFinite(e)||e<0?`0 B`:e<1024?`${Math.round(e)} B`:e<1048576?`${(e/1024).toFixed(1)} KB`:`${(e/1048576).toFixed(2)} MB`}function Se(e){let t=(e.name||``).toLowerCase(),n=e.type===`application/pdf`||e.type===``,r=t.endsWith(`.pdf`);return!r&&e.type!==`application/pdf`?{valid:!1,reasonOm:`Faayilli "${e.name}" PDF miti. Faayila .pdf qofa galchi.`,reasonEn:`File "${e.name}" is not a PDF document.`}:!n&&!r?{valid:!1,reasonOm:`Gosti faayila "${e.name}" hin deggeramu.`,reasonEn:`Unsupported file type for "${e.name}".`}:!Number.isFinite(e.size)||e.size<=0?{valid:!1,reasonOm:`Faayilli "${e.name}" duwwaa dha.`,reasonEn:`File "${e.name}" is empty.`}:e.size>52428800?{valid:!1,reasonOm:`Faayilli "${e.name}" 50 MB ni caala.`,reasonEn:`File "${e.name}" exceeds the 50 MB offline vault limit.`}:{valid:!0}}function v(e){return[e.fileNumber,e.volumeLabel,e.category,e.categoryLabel.om,e.categoryLabel.am,e.categoryLabel.en,e.parties.om,e.parties.am,e.parties.en,e.legalIssue.om,e.legalIssue.am,e.legalIssue.en,e.bindingPrinciple.om,e.bindingPrinciple.am,e.bindingPrinciple.en,e.kutaa3OcrPrinciple||``,...e.keywords||[],...e.statutoryProvisions].join(` `).toLowerCase()}function y(e,t){switch(e){case`published`:return t.filter(e=>e.volume>=1);case`criminal`:return t.filter(e=>{if(e.category===`criminal`)return!0;let t=v(e);return t.includes(`seera yakkaa`)||t.includes(`sdfy`)||t.includes(`criminal code`)||t.includes(`የወንጀል`)});case`seven_judges`:return t.filter(e=>{let t=v(e);return t.includes(`abbootii seeraa 7`)||t.includes(`abbootii seeraa torba`)||t.includes(`seven judges`)||t.includes(`7 judges`)||t.includes(`full bench`)||t.includes(`ሰባት ዳኞች`)});case`women_children`:return t.filter(e=>{if(e.category===`family`)return!0;let t=v(e);return t.includes(`daa'im`)||t.includes(`dubart`)||t.includes(`nafaqaa`)||t.includes(`gaa'el`)||t.includes(`maatii`)||t.includes(`maintenance`)||t.includes(`child`)||t.includes(`women`)||t.includes(`ሕፃናት`)||t.includes(`ሴቶች`)});case`unpublished`:return t.filter(e=>e.volume===0||e.decisionDate.toLowerCase().includes(`unpublished`));case`hof`:return t.filter(e=>{let t=v(e);return t.includes(`mana maree federeeshinii`)||t.includes(`house of federation`)||t.includes(`hiika heeraa`)||t.includes(`የፌዴሬሽን ምክር ቤት`)||t.includes(`constitutional inquiry`)});case`forms`:return[]}}function Ce(e){let{cases:t,pdfs:n,notesCount:r,verifiedArticlesCount:i,templatesCount:a}=e,o={published:0,criminal:0,seven_judges:0,women_children:0,unpublished:0,hof:0,forms:0};for(let e of n)e.category in o&&(o[e.category]+=1);let s=y(`published`,t).length,c=y(`criminal`,t).length,ee=y(`seven_judges`,t).length,te=y(`women_children`,t).length,ne=y(`unpublished`,t).length,re=y(`hof`,t).length;return[{id:`published`,group:`decisions`,featured:!0,title:m.published,description:{om:`Murteewwan Dhaddacha Ijibbaataa Federaalaa (Jildii 1–26) fi Oromiyaa (MMWO Jildii 7–11) baafata qabatamaa keessa jiran.`,am:`በስርዓቱ ውስጥ የተመዘገቡ የፌዴራል (ቅጽ 1–26) እና የኦሮሚያ (ቅጽ 7–11) የሰበር ውሳኔዎች።`,en:`Indexed Federal (Vol. 1–26) and Oromia (MMWO Vol. 7–11) published Cassation rulings.`},indexedCount:s,userPdfCount:o.published,supportsPdf:!0,keywords:`murteewwan ijibbaataa maxxanfaman jildii published federal oromia mmwo`,accentColor:`#d97706`},{id:`criminal`,group:`decisions`,title:m.criminal,description:{om:`Murteewwan dirqisiisoo dhaddacha ijibbaataa dhimma yakkaa, adabbii fi adeemsa yakkaa irratti kennaman.`,am:`በወንጀል ሕግ፣ ቅጣትና ሥነ-ሥርዓት ላይ የተሰጡ አስገዳጅ የሰበር ውሳኔዎች።`,en:`Binding Cassation rulings on Ethiopian Criminal Code, sentencing, and criminal procedure.`},indexedCount:c,userPdfCount:o.criminal,supportsPdf:!0,keywords:`yakka maxxansa addaa criminal adabbii sdfy penal`,accentColor:`#dc2626`},{id:`seven_judges`,group:`decisions`,title:m.seven_judges,description:{om:`Murteewwan dhaddacha abbootii seeraa 7 yoo kuusaa keessa jiraatan ykn PDF dhuunfaa galchite agarsiisa.`,am:`የሰባት ዳኞች ችሎት ውሳኔዎች እና በግል የተጫኑ PDF ሰነዶች።`,en:`Full seven-judge bench rulings indexed or stored in your offline PDF vault.`},indexedCount:ee,userPdfCount:o.seven_judges,supportsPdf:!0,keywords:`abbootii seeraa 7 seven judges full bench dhaddacha torba`,accentColor:`#7c3aed`},{id:`women_children`,group:`decisions`,title:m.women_children,description:{om:`Murteewwan mirga daa'immanii, maatii, qooddii qabeenyaa fi dubartootaa irratti xiyyeeffatan.`,am:`በሕፃናት፣ ቤተሰብ፣ ንብረት ክፍፍልና ሴቶች መብት ላይ የተሰጡ ውሳኔዎች።`,en:`Decisions protecting family, child best-interest, maintenance, and women property rights.`},indexedCount:te,userPdfCount:o.women_children,supportsPdf:!0,keywords:`daa'imman dubartoota maatii family children women nafaqaa`,accentColor:`#be185d`},{id:`unpublished`,group:`decisions`,title:m.unpublished,description:{om:`Murteewwan jildii idilee hin maxxanfamne kan Archive Telegram ykn PDF dhuunfaa keetti kuufatte.`,am:`በመደበኛ ቅጽ ያልታተሙ ውሳኔዎችና የራስዎ የግል PDF መዝገቦች።`,en:`Unpublished court decisions from archived feeds or your personal offline PDF vault.`},indexedCount:ne,userPdfCount:o.unpublished,supportsPdf:!0,keywords:`hin maxxanfamne unpublished archive pdf dhuunfaa`,accentColor:`#b45309`},{id:`hof`,group:`decisions`,title:m.hof,description:{om:`Murteewwan hiika heera mootummaa Mana Maree Federeeshinii fi PDF kuusaa keessaa.`,am:`የፌዴሬሽን ምክር ቤት ሕገ-መንግሥታዊ ትርጉም ውሳኔዎችና የተቀመጡ PDF ሰነዶች።`,en:`Constitutional interpretation rulings by the House of Federation and uploaded PDFs.`},indexedCount:re,userPdfCount:o.hof,supportsPdf:!0,keywords:`mana maree federeeshinii hof heera constitutional federation`,accentColor:`#2563eb`},{id:`by_article`,group:`decisions`,title:{om:`Keewwataan Barbaadi`,am:`በአንቀጽ ፈልግ`,en:`Search by Legal Article`},description:{om:`Lakkoofsa keewwataa (fkn: 1723, 323, 6, 39) ykn labsii barreessitee tumaalee mirkanaa'oo fi murteewwan walqabatan argadhu.`,am:`የሕግ አንቀጽ ቁጥር ወይም አዋጅ በመጻፍ የተረጋገጡ ድንጋጌዎችንና ውሳኔዎችን ይፈልጉ።`,en:`Search exact statutory articles across Federal Codes, Proclamations, and linked Cassation cases.`},indexedCount:i,userPdfCount:0,supportsPdf:!1,keywords:`keewwataan barbaadi baafata keewwata seeraa article statute civil criminal`,accentColor:`#059669`},{id:`forms`,group:`tools`,title:m.forms,description:{om:`Unkaalee himannaa, deebii, ol-iyyannoo fi waliigaltee qophaa'oo SEERAAI PRO akkasumas PDF foormii dhuunfaa.`,am:`በSEERAAI PRO የተዘጋጁ የክስ፣ የመልስና የውል ቅጾች እንዲሁም የግል PDF ቅጾች።`,en:`Ready pleading, appeal, and legal contract templates plus your uploaded PDF forms.`},indexedCount:a,userPdfCount:o.forms,supportsPdf:!0,keywords:`unkaalee himannaa foormii templates pleading appeal`,accentColor:`#0f766e`},{id:`fee_calc`,group:`tools`,title:{om:`Herrega Kaffaltii Abbaa Seerummaa`,am:`የዳኝነት ክፍያ ማስያ`,en:`Statutory Court Fee Calculator`},description:{om:`Shallaggii dhugaa bu'uura Dambii Kaffaltii Tajaajila Abbaa Seerummaa Manneen Murtii Oromiyaa Bara 2015/2016.`,am:`በኦሮሚያ ፍርድ ቤቶች የዳኝነት አገልግሎት ክፍያ ደንብ 2015/2016 መሠረት የሚሰላ ትክክለኛ ስሌት።`,en:`Progressive statutory fee calculation under Oromia Court Fee Regulation 2015/2016.`},indexedCount:null,userPdfCount:0,supportsPdf:!1,keywords:`herrega kaffaltii abbaa seerummaa dambii 2015 court fee calculator`,accentColor:`#16a34a`},{id:`notes`,group:`tools`,title:{om:`Yaadannoo Koo`,am:`ማስታወሻዎቼ`,en:`My Legal Notes`},description:{om:`Yaadannoo falmii fi galmeewwan dhaddachaa offline keessatti ol-kaa'uuf fi barbaaduuf.`,am:`የችሎትና የመዝገብ ማስታወሻዎችን ከመስመር ውጭ ለማስቀመጥና ለመፈለግ።`,en:`Private offline legal notes and case reminders (${r} saved).`},indexedCount:r,userPdfCount:0,supportsPdf:!1,keywords:`yaadannoo koo notes galmee case reminders`,accentColor:`#0284c7`},{id:`about`,group:`tools`,title:{om:`Waa'ee Baafataa fi Madda Seeraa`,am:`ስለ መረጃ ምንጮችና አጠቃቀም`,en:`Sources & Offline Notice`},description:{om:`Ibsa qabatamaa madda murteewwan Federaalaa fi Oromiyaa, kuusaa PDF offline (IndexedDB) fi mirkaneessa wabii.`,am:`ስለ ፌዴራልና ኦሮሚያ የውሳኔ ምንጮች እና ከመስመር ውጭ (IndexedDB) አጠቃቀም መረጃ።`,en:`Verified Federal/Oromia provenance standards and offline IndexedDB vault guidance.`},indexedCount:null,userPdfCount:0,supportsPdf:!1,keywords:`waa'ee keenya madda seeraa provenance offline indexeddb`,accentColor:`#1d4ed8`}]}function we(e,t,n=30,r=30){let i=(e||``).trim().toLowerCase();if(!i){let e=[];for(let t of f.slice(0,6)){for(let n of t.verifiedArticles.slice(0,3))if(e.push({id:`${t.id}_${n.articleNumber}`,instrumentId:t.id,canonicalNumber:t.canonicalNumber,instrumentTitle:t.title,jurisdiction:t.jurisdiction,article:n}),e.length>=12)break;if(e.length>=12)break}return{articles:e,cases:[]}}let a=i.replace(/\b(?:kwt|k|art|article|keeyyata|anqats|አንቀጽ)\.?\s*(\d+)/gi,`$1`).trim().split(/\s+/).filter(Boolean),o=new Set(d({query:i}).map(e=>e.instrument.id)),s=[];for(let e of f){let t=[e.canonicalNumber,e.title.om,e.title.am,e.title.en,...e.aliases,...e.keywords].join(` `).toLowerCase();for(let n of e.verifiedArticles){let r=n.articleNumber.toLowerCase(),i=[r,n.label.om,n.label.am,n.label.en,n.title.om,n.title.am,n.title.en,n.ruleSummary.om,n.ruleSummary.am,n.ruleSummary.en,t].join(` `).toLowerCase();if(!a.every(e=>i.includes(e)))continue;let c=o.has(e.id)?2:0;a.some(e=>r===e||r.startsWith(`${e}(`))?c+=10:a.some(e=>r.includes(e))&&(c+=4),s.push({score:c,hit:{id:`${e.id}_${n.articleNumber}`,instrumentId:e.id,canonicalNumber:e.canonicalNumber,instrumentTitle:e.title,jurisdiction:e.jurisdiction,article:n}})}}s.sort((e,t)=>t.score-e.score);let c=t.filter(e=>{let t=[e.fileNumber,e.volumeLabel,e.parties.om,e.legalIssue.om,e.bindingPrinciple.om,...e.statutoryProvisions].join(` `).toLowerCase();return a.every(e=>t.includes(e))}).slice(0,r);return{articles:s.slice(0,n).map(e=>e.hit),cases:c}}function Te(e,t,n){let r=(e||``).trim().toLowerCase();if(!r)return{pdfs:t,notes:n};let i=r.split(/\s+/).filter(Boolean);return{pdfs:t.filter(e=>{let t=m[e.category],n=[e.title,e.caseNo,e.fileName,e.dateStr,t?.om||``,t?.en||``].join(` `).toLowerCase();return i.every(e=>n.includes(e))}),notes:n.filter(e=>{let t=[e.text,e.caseNo||``,e.dateStr].join(` `).toLowerCase();return i.every(e=>t.includes(e))})}}function Ee(){try{let e=localStorage.getItem(h);if(!e)return[];let t=JSON.parse(e);return Array.isArray(t)?t.filter(e=>e&&typeof e.text==`string`&&e.text.trim().length>0).map((e,t)=>({id:String(e.id||`note_${t}_${Date.now()}`),text:String(e.text),caseNo:typeof e.caseNo==`string`?e.caseNo:void 0,dateStr:String(e.dateStr||e.date||new Date().toLocaleDateString(`en-GB`)),createdAt:typeof e.createdAt==`number`?e.createdAt:Date.now()-t})):[]}catch{return[]}}function De(e){try{localStorage.setItem(h,JSON.stringify(e))}catch{}}var b=null;function x(){return new Promise((e,t)=>{if(b){e(b);return}if(typeof window>`u`||!window.indexedDB){t(Error(`IndexedDB hin deggeramu (Unsupported in this environment).`));return}let n=window.indexedDB.open(g,1);n.onupgradeneeded=()=>{let e=n.result;e.objectStoreNames.contains(`pdfs`)||e.createObjectStore(_,{keyPath:`id`}).createIndex(`category`,`category`,{unique:!1})},n.onsuccess=()=>{b=n.result,e(b)},n.onerror=()=>{t(n.error||Error(`Kuusaa PDF offline banuun hin danda'amne.`))}})}async function S(){try{let e=await x();return await new Promise((t,n)=>{let r=e.transaction(_,`readonly`).objectStore(_).getAll();r.onsuccess=()=>{t((r.result||[]).sort((e,t)=>(t.createdAt||0)-(e.createdAt||0)))},r.onerror=()=>n(r.error)})}catch{return[]}}async function Oe(e){let t=await x();return await new Promise((n,r)=>{let i=t.transaction(_,`readwrite`);i.objectStore(_).put(e),i.oncomplete=()=>n(e),i.onerror=()=>r(i.error||Error(`PDF kuusuun hin milkoofne.`))})}async function ke(e){let t=await x();return await new Promise((n,r)=>{let i=t.transaction(_,`readwrite`);i.objectStore(_).delete(e),i.oncomplete=()=>n(),i.onerror=()=>r(i.error||Error(`PDF haquun hin milkoofne.`))})}var Ae=[{id:`tpl_civil_claim`,title:`Unka Himannaa Siiviilii (SDFHH Kwt. 222)`,basis:`Seera Adeemsa Falmii Hariiroo Hawaasaa (SDFHH) Kwt. 222-224`,summary:`Caasaa himannaa hariiroo hawaasaa bu’uura keewwata 222tiin qophaa’u.`,body:`MANA MURTII ____________________ TIif
Bakka: ____________________
Guyyaa: ____ / ____ / 20__ B.A.

Lakkoofsa Galmee: [Mana Murtiitiin Kennama]
Himataa: ________________________ (Teessoo: ________________________)
Himatamaa: ______________________ (Teessoo: ________________________)

HIMANNAA DHIMMA HARIIROO HAWAASAA (SDFHH Kwt. 222)
1. Aangoo Mana Murtii (Jurisdiction): Dhimmi kun bu'uura SDFHH Kwt. ___ fi gatii falmii Birrii ______ tiin aangoo Mana Murtii kanaa jala jira.
2. Seenaa fi Ijoo Dubbii (Material Facts):
   - [Tarreeffama dhimmichaa guyyaa, bakka fi haala raawwii waliin barreessi]
3. Bu'uura Seeraa (Legal Basis):
   - [Tumaalee Seera Hariiroo Hawaasaa ykn Labsii ilaallatu caqasi]
4. Tarreeffama Ragaalee (List of Evidence - SDFHH Kwt. 223):
   - Ragaalee Barreeffamaa: ________________________
   - Ragaalee Namaa: _____________________________
5. Gaaffii Murtii (Relief Sought):
   - Himatamaan Birrii ______ / qabeenya ______ akka kaffalu / deebisu akka murtaa'u kabajaan gaafanna.

Mallattoo Himataa / Abukaatoo: ____________________`},{id:`tpl_defense`,title:`Unka Deebii Himatamaa (SDFHH Kwt. 234)`,basis:`SDFHH Kwt. 234 & Kwt. 244 (Mormii Sadarkaa Duraa)`,summary:`Deebii himannaa siiviilii fi mormii sadarkaa duraa.`,body:`MANA MURTII ____________________ TIif
Lakkoofsa Galmee: ____________________
Himatamaa (Deebii Kennaa): ________________________
Himataa: ________________________________________

DEEBII HIMANNAA (SDFHH Kwt. 234)
1. Mormii Sadarkaa Duraa (Preliminary Objections - SDFHH Kwt. 244, yoo jiraate):
   - [Aangoo mana murtii, darbiinsa yeroo, murtee duraanii (Res Judicata), ykn ga'umsa falmii]
2. Deebii Ijoo Dubbii Irratti (Substantive Response):
   - Qabxii himataa lakk. ___ nan amana / nan haala sababni isaas: ______________
3. Ragaalee Ittisaa:
   - Ragaalee barreeffamaa fi ragaalee namaa itti fufanii jiran.
4. Gaaffii Dhumaa: Himannaan himataa kufaa akka ta'u kabajaan gaafadha.

Mallattoo Himatamaa: ____________________`},{id:`tpl_appeal`,title:`Unka Iyyata Ol-iyyannoo (SDFHH Kwt. 323-327)`,basis:`SDFHH Kwt. 323 (Yeroo Guyyaa 60) fi Kwt. 327`,summary:`Iyyata ol-iyyannoo murtii mana murtii jalaa irratti dhiyaatu.`,body:`MANA MURTII OL'AANAA / WALIIGALAA ____________________ TIif
Ol-iyyataa: ________________________
Deebii Kennaa: _____________________
Galmee Mana Murtii Jalaa Lakk.: __________ (Guyyaa Murtii: __________)

IYYATA OL-IYYANNOO (SDFHH Kwt. 327)
1. Seenaa Gabaabaa Galmee Jalaa:
   - Manni Murtii Aanaa/Ol'aanaa ______ gaafa ______ murtii kenneera.
2. Qabxiilee Dogoggoraa (Grounds of Appeal):
   - Dogoggora Hiika Seeraa: ________________________
   - Dogoggora Madaallii Ragaa: ____________________
3. Bu'uura Yeroo Ol-iyyannoo:
   - Murtichi gaafa ______ kennamee guyyaa 60 keessatti (SDFHH Kwt. 323) dhiyaateera.
4. Gaaffii Murtii: Murtichi jalaa fooyya'ee / diigamee murtii haqaa akka kennamu gaafanna.

Mallattoo Ol-iyyataa: ____________________`},{id:`tpl_cassation`,title:`Unka Iyyata Dhaddacha Ijibbaataa (Labsii 1234/2013 & 216/2011)`,basis:`Labsii Manneen Murtii Federaalaa 1234/2013 Kwt. 10 & Labsii Oromiyaa 216/2011 Kwt. 29`,summary:`Iyyata dhaddacha ijibbaataa dogoggora seeraa bu’uuraa irratti dhiyaatu.`,body:`MANA MURTII WALIIGALAA DHADDACHA IJIBBAATAA TIif
Iyyataa: ________________________
Waamamaa: ______________________
Galmeewwan Jalaa: Mana Murtii ______ Lakk. ______ fi Mana Murtii Ol-iyyannoo Lakk. ______

IYYATA DHADDACHA IJIBBAATAA (Guyyaa 90 Keessatti)
1. Dandeettii Iyyataa (Admissibility):
   - Murtii dhumaa gaafa ______ kenname irratti guyyaa 90 keessatti dhiyaateera.
2. Dogoggora Seeraa Bu'uuraa (Fundamental Error of Law):
   - Tumaa seeraa caqasame: ________________________
   - Murtii ijibbaataa duraanii wajjin wal-faallessu (yoo jiraate): Galmee Lakk. ______
3. Gaaffii Murtii: Murtichi jalaa dogoggora seeraa bu'uuraa waan qabuuf akka diigamu kabajaan gaafanna.

Mallattoo Iyyataa: ____________________`},{id:`tpl_injunction`,title:`Unka Iyyata Dhorkaa Yeroo (SDFHH Kwt. 154-156)`,basis:`SDFHH Kwt. 154 - 156 (Temporary Injunction)`,summary:`Iyyata qabeenyi falmii irra jiru akka hin gurguramne ykn hin jijjiiramne dhorkuuf dhiyaatu.`,body:`MANA MURTII ____________________ TIif
Lakkoofsa Galmee: ____________________
Iyyataa: ________________________
Deebii Kennaa: ___________________

IYYATA AJAAJA DHORKAA YEROO (SDFHH Kwt. 154-156)
1. Sababa Ariifachiisaa: Qabeenyi/lafti falmii jala jiru hanga murtii dhumaatti yoo hin dhorkamne miidhaa hin deebine (irreparable injury) ni qaqqabsiisa.
2. Ragaa Deeggarsaa fi Kaffaltii (Dambii Kaffaltii Abbaa Seerummaa): Nagaheen kaffaltii dhorkaa dhiyaateera.
3. Gaaffii: Hanga falmiin xumuramutti ajajni dhorkaa akka bahu kabajaan gaafanna.

Mallattoo Iyyataa: ____________________`}];function C(e){return JSON.stringify(e).replace(/</g,`\\u003c`).replace(/>/g,`\\u003e`).replace(/&/g,`\\u0026`).replace(/\u2028/g,`\\u2028`).replace(/\u2029/g,`\\u2029`)}function je(e){let{cases:t,instruments:n=f}=e,r=t.map(e=>[e.fileNumber,e.volume,e.courtJurisdiction===`oromia`?`o`:`f`,e.category,e.decisionDate,e.parties.om,e.legalIssue.om,e.bindingPrinciple.om,e.statutoryProvisions.join(`; `)]),i=n.flatMap(e=>e.verifiedArticles.map(t=>[e.title.om,e.canonicalNumber,e.jurisdiction,t.articleNumber,t.title.om,t.ruleSummary.om,(t.linkedCassationFiles||[]).join(`, `)]));return`<!DOCTYPE html>
<html lang="om">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>SeeraAI Pro — Murteewwan Dhaddacha Ijibbaataa (Offline Single App)</title>
  <style>
    :root {
      --bg-page: #f4f6f9;
      --bg-header-start: #122136;
      --bg-header-end: #1c3150;
      --bg-card: #ffffff;
      --bg-card-subtle: #f8fafc;
      --text-main: #0f172a;
      --text-muted: #475569;
      --border-soft: #e2e8f0;
      --accent-blue: #1e40af;
      --accent-teal: #0f766e;
      --accent-gold: #b45309;
      --shadow-card: 0 2px 10px rgba(15, 23, 42, 0.05);
      --radius-lg: 18px;
      --radius-md: 14px;
      --font-scale: 1;
    }

    body.dark {
      --bg-page: #0b1120;
      --bg-header-start: #0f172a;
      --bg-header-end: #1e293b;
      --bg-card: #111827;
      --bg-card-subtle: #1e293b;
      --text-main: #f1f5f9;
      --text-muted: #94a3b8;
      --border-soft: #1f2937;
      --shadow-card: 0 4px 16px rgba(0, 0, 0, 0.35);
    }

    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html { font-size: calc(16px * var(--font-scale)); }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", "Segoe UI", Roboto, Arial, sans-serif;
      background-color: var(--bg-page);
      color: var(--text-main);
      line-height: 1.5;
      transition: background-color 0.2s ease, color 0.2s ease;
    }
    .app-shell { min-height: 100vh; display: flex; flex-direction: column; }

    .header {
      background: linear-gradient(135deg, var(--bg-header-start), var(--bg-header-end));
      color: #ffffff;
      padding: 16px 16px 26px 16px;
      border-bottom-left-radius: 22px;
      border-bottom-right-radius: 22px;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.2);
    }
    .header-row {
      max-width: 960px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .brand-row { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .app-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.24);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .header-title { margin: 0; font-size: 1.05rem; font-weight: 700; line-height: 1.28; }
    .header-subtitle { margin: 3px 0 0 0; font-size: 0.78rem; color: #cbd5e1; font-variant-numeric: tabular-nums; }
    .header-controls { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .ctrl-btn {
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.25);
      color: #ffffff;
      border-radius: 10px;
      height: 36px;
      min-width: 36px;
      padding: 0 10px;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
    }

    .search-wrap { max-width: 960px; width: 100%; margin: -18px auto 0 auto; padding: 0 16px; position: relative; z-index: 10; }
    .search-box {
      background: var(--bg-card);
      border: 1px solid var(--border-soft);
      border-radius: var(--radius-md);
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1);
      display: flex;
      align-items: center;
      padding: 4px 12px;
      gap: 10px;
    }
    .search-input {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--text-main);
      font-size: 0.94rem;
      padding: 10px 0;
      outline: none;
      min-width: 0;
    }
    .clear-btn {
      display: none;
      background: var(--bg-card-subtle);
      color: var(--text-muted);
      border: none;
      border-radius: 50%;
      width: 26px;
      height: 26px;
      cursor: pointer;
      font-weight: 700;
    }
    .clear-btn.visible { display: inline-flex; align-items: center; justify-content: center; }

    .content { max-width: 960px; width: 100%; margin: 18px auto 36px auto; padding: 0 16px; flex: 1; }
    .section-head-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 18px 0 12px 0; }
    .section-head { font-size: 0.96rem; font-weight: 700; margin: 0; }
    .primary-pill-btn {
      background: var(--accent-teal);
      color: #ffffff;
      border: none;
      border-radius: 10px;
      padding: 8px 13px;
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
    }

    .featured-card {
      width: 100%;
      background: var(--bg-card);
      border: 1px solid var(--border-soft);
      border-radius: var(--radius-lg);
      padding: 16px;
      box-shadow: var(--shadow-card);
      display: flex;
      align-items: center;
      gap: 14px;
      cursor: pointer;
      text-align: left;
      color: inherit;
      margin-bottom: 14px;
    }
    .icon-badge {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      font-weight: 800;
      font-size: 1rem;
      flex-shrink: 0;
    }
    .card-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    @media (min-width: 720px) { .card-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    .menu-card {
      background: var(--bg-card);
      border: 1px solid var(--border-soft);
      border-radius: var(--radius-lg);
      padding: 15px 14px;
      box-shadow: var(--shadow-card);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
      cursor: pointer;
      text-align: left;
      color: inherit;
      min-height: 112px;
    }
    .menu-card:hover, .featured-card:hover { border-color: #d97706; }
    .card-title { font-size: 0.92rem; font-weight: 700; margin: 0; line-height: 1.3; }
    .card-sub { font-size: 0.76rem; color: var(--text-muted); margin: 4px 0 0 0; font-variant-numeric: tabular-nums; }
    .hidden-card { display: none !important; }

    .direct-results {
      background: var(--bg-card);
      border: 1px solid var(--border-soft);
      border-radius: var(--radius-lg);
      padding: 14px;
      margin-bottom: 16px;
      display: none;
    }
    .direct-results.visible { display: block; }
    .item-box {
      background: var(--bg-card-subtle);
      border: 1px solid var(--border-soft);
      border-radius: 12px;
      padding: 12px;
      margin-top: 8px;
    }
    .item-box h4 { margin: 0 0 4px 0; font-size: 0.88rem; }
    .item-box p { margin: 0; font-size: 0.8rem; color: var(--text-muted); }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.72);
      display: none;
      align-items: flex-end;
      justify-content: center;
      z-index: 60;
      padding: 12px;
    }
    .modal-backdrop.open { display: flex; }
    @media (min-width: 640px) { .modal-backdrop { align-items: center; } }
    .modal-sheet {
      background: var(--bg-card);
      color: var(--text-main);
      width: 100%;
      max-width: 720px;
      max-height: 90vh;
      border-radius: 20px;
      border: 1px solid var(--border-soft);
      box-shadow: 0 22px 48px rgba(0, 0, 0, 0.4);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 18px;
      border-bottom: 1px solid var(--border-soft);
      gap: 10px;
    }
    .modal-title { margin: 0; font-size: 1rem; font-weight: 700; }
    .close-btn {
      background: var(--bg-card-subtle);
      color: var(--text-main);
      border: 1px solid var(--border-soft);
      border-radius: 10px;
      width: 34px;
      height: 34px;
      font-size: 1.1rem;
      cursor: pointer;
    }
    .modal-body { padding: 16px 18px 22px 18px; overflow-y: auto; }
    .field-label { display: block; font-size: 0.78rem; font-weight: 700; margin: 10px 0 4px 0; color: var(--text-muted); }
    .field-input, .field-select, .field-textarea {
      width: 100%;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--border-soft);
      background: var(--bg-card-subtle);
      color: var(--text-main);
      font-family: inherit;
      font-size: 0.88rem;
    }
    .btn {
      border-radius: 10px;
      padding: 8px 12px;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid var(--border-soft);
      background: var(--bg-card);
      color: var(--text-main);
    }
    .btn-primary { background: var(--accent-blue); color: #ffffff; border-color: var(--accent-blue); }
    .btn-gold { background: #d97706; color: #ffffff; border-color: #d97706; }
    .btn-danger { color: #dc2626; border-color: rgba(220, 38, 38, 0.35); }
    .btn-confirm { background: #dc2626; color: #ffffff; border-color: #dc2626; }
    .row-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .pdf-frame { width: 100%; height: 62vh; border: 1px solid var(--border-soft); border-radius: 12px; background: #ffffff; margin-top: 10px; }
    .pre-text { white-space: pre-wrap; font-size: 0.8rem; background: var(--bg-card-subtle); border: 1px solid var(--border-soft); border-radius: 12px; padding: 12px; margin-top: 8px; }
    .footer-note { text-align: center; font-size: 0.76rem; color: var(--text-muted); margin-top: 24px; font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <div class="app-shell">
    <header class="header">
      <div class="header-row">
        <div class="brand-row">
          <div class="app-icon" aria-hidden="true">⚖️</div>
          <div>
            <h1 class="header-title">SeeraAI Pro — Murteewwan Dhaddacha Ijibbaataa</h1>
            <p class="header-subtitle" id="headerStats">Offline Single-HTML App</p>
          </div>
        </div>
        <div class="header-controls">
          <button type="button" class="ctrl-btn" id="fontDecBtn" title="Qubee xiqqeessi">A-</button>
          <button type="button" class="ctrl-btn" id="fontIncBtn" title="Qubee guddisi">A+</button>
          <button type="button" class="ctrl-btn" id="themeBtn" title="Light / Dark">Dark</button>
        </div>
      </div>
    </header>

    <div class="search-wrap">
      <div class="search-box">
        <span aria-hidden="true">🔍</span>
        <input type="text" id="globalSearch" class="search-input" placeholder="Lakk. galmee, keewwata, PDF, ykn yaadannoo barbaadi..." />
        <button type="button" id="clearSearchBtn" class="clear-btn" aria-label="Haqi">×</button>
      </div>
    </div>

    <main class="content">
      <div id="directSearchBox" class="direct-results"></div>

      <section id="secDecisions">
        <div class="section-head-row">
          <h2 class="section-head">Murteewwan &amp; Keewwata Seeraa</h2>
          <button type="button" class="primary-pill-btn" id="quickAddPdfBtn">+ PDF Dabali</button>
        </div>

        <button type="button" class="featured-card searchable-card" data-id="published" data-keywords="murteewwan ijibbaataa maxxanfaman published federal oromia">
          <div class="icon-badge" style="background:#d97706;">📚</div>
          <div>
            <div class="card-title">Murteewwan Ijibbaataa Maxxanfaman</div>
            <p class="card-sub" id="sub_published">Lakkaa'aa jira...</p>
          </div>
        </button>

        <div class="card-grid">
          <button type="button" class="menu-card searchable-card" data-id="criminal" data-keywords="yakka criminal adabbii sdfy">
            <div class="icon-badge" style="background:#dc2626;">⚖</div>
            <div>
              <h3 class="card-title">Maxxansa Addaa Yakkaa</h3>
              <p class="card-sub" id="sub_criminal">Lakkaa'aa jira...</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="seven_judges" data-keywords="abbootii seeraa 7 seven judges">
            <div class="icon-badge" style="background:#7c3aed;">🏛</div>
            <div>
              <h3 class="card-title">Murteewwan Abbootii Seeraa 7</h3>
              <p class="card-sub" id="sub_seven_judges">Lakkaa'aa jira...</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="women_children" data-keywords="daa'imman dubartoota maatii family children women">
            <div class="icon-badge" style="background:#be185d;">👩</div>
            <div>
              <h3 class="card-title">Maxxansa Addaa Daa'immanii fi Dubartootaa</h3>
              <p class="card-sub" id="sub_women_children">Lakkaa'aa jira...</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="unpublished" data-keywords="hin maxxanfamne unpublished pdf">
            <div class="icon-badge" style="background:#b45309;">📁</div>
            <div>
              <h3 class="card-title">Murteewwan Hin Maxxanfamne</h3>
              <p class="card-sub" id="sub_unpublished">Lakkaa'aa jira...</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="hof" data-keywords="mana maree federeeshinii heera constitutional hof">
            <div class="icon-badge" style="background:#2563eb;">📜</div>
            <div>
              <h3 class="card-title">Murteewwan Mana Maree Federeeshinii</h3>
              <p class="card-sub" id="sub_hof">Lakkaa'aa jira...</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="by_article" data-keywords="keewwataan barbaadi statute article code">
            <div class="icon-badge" style="background:#059669;">📖</div>
            <div>
              <h3 class="card-title">Keewwataan Barbaadi</h3>
              <p class="card-sub" id="sub_by_article">Tumaalee Mirkanaa'oo</p>
            </div>
          </button>
        </div>
      </section>

      <section id="secTools">
        <div class="section-head-row">
          <h2 class="section-head">Meeshaalee Seeraa</h2>
        </div>

        <div class="card-grid">
          <button type="button" class="menu-card searchable-card" data-id="forms" data-keywords="unkaalee himannaa foormii templates">
            <div class="icon-badge" style="background:#0f766e;">📝</div>
            <div>
              <h3 class="card-title">Unkaalee Himannaa</h3>
              <p class="card-sub" id="sub_forms">Unkaalee Seeraa</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="fee_calc" data-keywords="herrega kaffaltii abbaa seerummaa dambii 2015">
            <div class="icon-badge" style="background:#16a34a;">💰</div>
            <div>
              <h3 class="card-title">Herrega Kaffaltii Abbaa Seerummaa</h3>
              <p class="card-sub">Dambii Oromiyaa 2015/2016</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="notes" data-keywords="yaadannoo koo notes galmee">
            <div class="icon-badge" style="background:#0284c7;">🗒</div>
            <div>
              <h3 class="card-title">Yaadannoo Koo</h3>
              <p class="card-sub" id="sub_notes">0 Yaadannoo</p>
            </div>
          </button>

          <button type="button" class="menu-card searchable-card" data-id="about" data-keywords="waa'ee keenya madda seeraa offline">
            <div class="icon-badge" style="background:#1d4ed8;">ℹ</div>
            <div>
              <h3 class="card-title">Waa'ee Baafataa &amp; Madda</h3>
              <p class="card-sub">Offline Index + IndexedDB</p>
            </div>
          </button>
        </div>
      </section>

      <p class="footer-note" id="footerNote">SeeraAI Pro • Single-HTML Offline App</p>
    </main>
  </div>

  <div class="modal-backdrop" id="modalBackdrop" role="dialog" aria-modal="true">
    <div class="modal-sheet">
      <div class="modal-header">
        <h3 class="modal-title" id="modalTitle">Kutaa</h3>
        <button type="button" class="close-btn" id="closeModalBtn" aria-label="Cufi">×</button>
      </div>
      <div class="modal-body" id="modalBody"></div>
    </div>
  </div>

  <script>
    (function () {
      // Embedded verified records from SEERAAI PRO
      // Case tuple: [fileNumber, volume, court('o'|'f'), category, decisionDate, partiesOm, issueOm, principleOm, statutes]
      const RAW_CASES = ${C(r)};
      // Article tuple: [instTitle, canonicalNum, jurisdiction, articleNum, title, ruleSummary, linkedFiles]
      const RAW_ARTICLES = ${C(i)};
      const TEMPLATES = ${C(Ae)};

      const CASES = RAW_CASES.map(function (r, idx) {
        return {
          idx: idx,
          fn: String(r[0] || ''),
          vol: Number(r[1] || 0),
          court: r[2] === 'o' ? 'Oromiyaa (MMWO)' : 'Federaala (MMWF)',
          cat: String(r[3] || 'other'),
          date: String(r[4] || ''),
          parties: String(r[5] || ''),
          issue: String(r[6] || ''),
          principle: String(r[7] || ''),
          statutes: String(r[8] || '')
        };
      });

      const ARTICLES = RAW_ARTICLES.map(function (a, idx) {
        return {
          idx: idx,
          inst: String(a[0] || ''),
          num: String(a[1] || ''),
          jur: String(a[2] || ''),
          art: String(a[3] || ''),
          title: String(a[4] || ''),
          summary: String(a[5] || ''),
          linked: String(a[6] || '')
        };
      });

      const STORAGE_THEME = 'seeraai_theme';
      const STORAGE_SCALE = 'seeraai_font_scale';
      const STORAGE_NOTES = 'seeraai_notes';
      const DB_NAME = 'seeraai_pdf_db';
      const STORE_NAME = 'pdfs';

      const CAT_LABELS = {
        published: 'Murteewwan Ijibbaataa Maxxanfaman',
        criminal: 'Maxxansa Addaa Yakkaa',
        seven_judges: 'Murteewwan Abbootii Seeraa 7',
        women_children: "Maxxansa Addaa Daa'immanii fi Dubartootaa",
        unpublished: 'Murteewwan Hin Maxxanfamne',
        hof: 'Murteewwan Mana Maree Federeeshinii',
        forms: 'Unkaalee Himannaa'
      };

      let fontScale = 1;
      let notes = [];
      let pdfListCache = [];
      let pdfDb = null;
      let activePreviewUrl = null;
      let pendingDeletePdfId = null;
      let pendingDeleteNoteId = null;

      function escapeHtml(str) {
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

      // Theme & Font Scale
      const themeBtn = document.getElementById('themeBtn');
      function applyTheme(mode) {
        const dark = mode === 'dark';
        document.body.classList.toggle('dark', dark);
        themeBtn.textContent = dark ? 'Light' : 'Dark';
      }
      applyTheme(safeGet(STORAGE_THEME) || 'light');
      themeBtn.addEventListener('click', function () {
        const next = document.body.classList.contains('dark') ? 'light' : 'dark';
        applyTheme(next);
        safeSet(STORAGE_THEME, next);
      });

      const savedScale = parseFloat(safeGet(STORAGE_SCALE) || '1');
      if (!Number.isNaN(savedScale)) fontScale = Math.min(1.25, Math.max(0.85, savedScale));
      document.documentElement.style.setProperty('--font-scale', fontScale.toFixed(2));
      function updateScale(delta) {
        fontScale = Math.min(1.25, Math.max(0.85, +(fontScale + delta).toFixed(2)));
        document.documentElement.style.setProperty('--font-scale', fontScale.toFixed(2));
        safeSet(STORAGE_SCALE, String(fontScale));
      }
      document.getElementById('fontDecBtn').addEventListener('click', function () { updateScale(-0.08); });
      document.getElementById('fontIncBtn').addEventListener('click', function () { updateScale(0.08); });

      // Notes Persistence
      try { notes = JSON.parse(safeGet(STORAGE_NOTES) || '[]') || []; } catch (e) { notes = []; }

      // IndexedDB PDF Vault
      function openPdfDB() {
        return new Promise(function (resolve, reject) {
          if (pdfDb) { resolve(pdfDb); return; }
          if (!window.indexedDB) { reject(new Error('IndexedDB hin deggeramu')); return; }
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = function (e) {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
          };
          req.onsuccess = function (e) { pdfDb = e.target.result; resolve(pdfDb); };
          req.onerror = function () { reject(req.error); };
        });
      }

      function getAllPdfs() {
        return openPdfDB().then(function (db) {
          return new Promise(function (resolve) {
            const req = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll();
            req.onsuccess = function () {
              pdfListCache = (req.result || []).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
              resolve(pdfListCache);
            };
            req.onerror = function () { pdfListCache = []; resolve([]); };
          });
        }).catch(function () { pdfListCache = []; return []; });
      }

      function addPdfRecord(rec) {
        return openPdfDB().then(function (db) {
          return new Promise(function (resolve, reject) {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put(rec);
            tx.oncomplete = function () { resolve(rec); };
            tx.onerror = function () { reject(tx.error); };
          });
        });
      }

      function deletePdfRecord(id) {
        return openPdfDB().then(function (db) {
          return new Promise(function (resolve, reject) {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).delete(id);
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function () { reject(tx.error); };
          });
        });
      }

      function filterCategoryCases(catId) {
        if (catId === 'published') return CASES.filter(function (c) { return c.vol >= 1; });
        if (catId === 'criminal') {
          return CASES.filter(function (c) {
            const t = (c.cat + ' ' + c.issue + ' ' + c.principle + ' ' + c.statutes).toLowerCase();
            return c.cat === 'criminal' || t.includes('seera yakkaa') || t.includes('sdfy') || t.includes('criminal');
          });
        }
        if (catId === 'seven_judges') {
          return CASES.filter(function (c) {
            const t = (c.parties + ' ' + c.issue + ' ' + c.principle).toLowerCase();
            return t.includes('abbootii seeraa 7') || t.includes('seven judges') || t.includes('ሰባት ዳኞች');
          });
        }
        if (catId === 'women_children') {
          return CASES.filter(function (c) {
            const t = (c.cat + ' ' + c.issue + ' ' + c.principle).toLowerCase();
            return c.cat === 'family' || t.includes("daa'im") || t.includes('dubart') || t.includes('maatii') || t.includes('nafaqaa');
          });
        }
        if (catId === 'unpublished') {
          return CASES.filter(function (c) { return c.vol === 0; });
        }
        if (catId === 'hof') {
          return CASES.filter(function (c) {
            const t = (c.issue + ' ' + c.principle + ' ' + c.statutes).toLowerCase();
            return t.includes('mana maree federeeshinii') || t.includes('hiika heeraa') || t.includes('house of federation');
          });
        }
        return [];
      }

      function updateDashboardCounts() {
        const pdfCounts = {};
        pdfListCache.forEach(function (p) { pdfCounts[p.category] = (pdfCounts[p.category] || 0) + 1; });

        ['published', 'criminal', 'seven_judges', 'women_children', 'unpublished', 'hof'].forEach(function (id) {
          const el = document.getElementById('sub_' + id);
          if (!el) return;
          const n = filterCategoryCases(id).length;
          const p = pdfCounts[id] || 0;
          el.textContent = n.toLocaleString() + ' Galmee Indexii · ' + p + ' PDF Offline';
        });

        document.getElementById('sub_by_article').textContent = ARTICLES.length + " Keewwata Mirkanaa'e";
        document.getElementById('sub_forms').textContent = TEMPLATES.length + ' Unkaalee · ' + (pdfCounts.forms || 0) + ' PDF';
        document.getElementById('sub_notes').textContent = notes.length + ' Yaadannoo';
        document.getElementById('headerStats').textContent =
          CASES.length.toLocaleString() + ' Galmee · ' + ARTICLES.length + ' Keewwata · ' + pdfListCache.length + ' PDF';
      }

      // Modal Helpers
      const modalBackdrop = document.getElementById('modalBackdrop');
      const modalTitle = document.getElementById('modalTitle');
      const modalBody = document.getElementById('modalBody');

      function revokePreviewUrl() {
        if (activePreviewUrl) {
          try { URL.revokeObjectURL(activePreviewUrl); } catch (e) {}
          activePreviewUrl = null;
        }
      }

      function openModal(title, html) {
        modalTitle.textContent = title;
        modalBody.innerHTML = html;
        modalBackdrop.classList.add('open');
      }

      function closeModal() {
        revokePreviewUrl();
        pendingDeletePdfId = null;
        pendingDeleteNoteId = null;
        modalBackdrop.classList.remove('open');
      }

      document.getElementById('closeModalBtn').addEventListener('click', closeModal);
      modalBackdrop.addEventListener('click', function (e) {
        if (e.target === modalBackdrop) closeModal();
      });

      function formatSize(bytes) {
        if (!bytes) return '0 B';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(2) + ' MB';
      }

      function renderCaseModal(caseObj) {
        openModal(
          'Galmee Lakk. ' + caseObj.fn,
          '<div class="item-box">' +
          '  <h4>' + escapeHtml(caseObj.court) + ' · Jildii ' + escapeHtml(String(caseObj.vol)) + ' · ' + escapeHtml(caseObj.date) + '</h4>' +
          '  <p><strong>Falmitoota:</strong> ' + escapeHtml(caseObj.parties) + '</p>' +
          '</div>' +
          '<div class="item-box"><h4>Ijoo Dubbii</h4><p>' + escapeHtml(caseObj.issue) + '</p></div>' +
          '<div class="item-box"><h4>Qajeeltoo Dirqisiisaa</h4><p>' + escapeHtml(caseObj.principle) + '</p></div>' +
          '<div class="item-box"><h4>Tumaalee Caqasaman</h4><p>' + escapeHtml(caseObj.statutes) + '</p></div>'
        );
      }

      function renderPdfViewer(pdf, returnCat) {
        revokePreviewUrl();
        const url = URL.createObjectURL(pdf.blob);
        activePreviewUrl = url;
        openModal(
          pdf.title || pdf.fileName,
          '<div class="row-actions">' +
          '  <button type="button" class="btn" id="backBtn">← Deebi\\'i</button>' +
          '  <a class="btn btn-primary" href="' + url + '" download="' + escapeHtml(pdf.fileName) + '" style="text-decoration:none;">⬇ Buufadhu</a>' +
          '</div>' +
          '<p class="card-sub">' + (pdf.caseNo ? 'Galmee ' + escapeHtml(pdf.caseNo) + ' · ' : '') + escapeHtml(formatSize(pdf.size)) + '</p>' +
          '<iframe class="pdf-frame" src="' + url + '" title="' + escapeHtml(pdf.title || pdf.fileName) + '"></iframe>'
        );
        document.getElementById('backBtn').addEventListener('click', function () {
          revokePreviewUrl();
          if (returnCat === 'all') renderAddPdfModal('published');
          else renderCategoryModal(returnCat);
        });
      }

      function renderPdfCards(container, items, returnCat) {
        if (!items.length) {
          container.innerHTML = '<p class="card-sub">Kutaa kana keessa faayilli PDF kuufame hin jiru.</p>';
          return;
        }
        container.innerHTML = items.map(function (p) {
          const delUi = pendingDeletePdfId === p.id
            ? '<button type="button" class="btn btn-confirm" data-act="confirm-del" data-id="' + escapeHtml(p.id) + '">Mirkaneessi</button>' +
              '<button type="button" class="btn" data-act="cancel-del" data-id="' + escapeHtml(p.id) + '">Dhiisi</button>'
            : '<button type="button" class="btn btn-danger" data-act="ask-del" data-id="' + escapeHtml(p.id) + '">Haqi</button>';

          return '<div class="item-box">' +
            '  <h4>' + escapeHtml(p.title || p.fileName) + '</h4>' +
            '  <p>' + (p.caseNo ? 'Galmee ' + escapeHtml(p.caseNo) + ' · ' : '') + escapeHtml(formatSize(p.size)) + ' · ' + escapeHtml(p.dateStr || '') + '</p>' +
            '  <div class="row-actions">' +
            '    <button type="button" class="btn btn-gold" data-act="view" data-id="' + escapeHtml(p.id) + '">Ilaali</button>' +
            '    <button type="button" class="btn" data-act="dl" data-id="' + escapeHtml(p.id) + '">Buufadhu</button>' +
                 delUi +
            '  </div>' +
            '</div>';
        }).join('');

        container.onclick = function (e) {
          const btn = e.target.closest('[data-act]');
          if (!btn) return;
          const act = btn.dataset.act;
          const id = btn.dataset.id;
          const rec = pdfListCache.find(function (x) { return x.id === id; });
          if (!rec) return;
          if (act === 'view') renderPdfViewer(rec, returnCat);
          else if (act === 'dl') {
            const url = URL.createObjectURL(rec.blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = rec.fileName || 'murtee.pdf';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
          } else if (act === 'ask-del') {
            pendingDeletePdfId = id;
            renderPdfCards(container, items, returnCat);
          } else if (act === 'cancel-del') {
            pendingDeletePdfId = null;
            renderPdfCards(container, items, returnCat);
          } else if (act === 'confirm-del') {
            pendingDeletePdfId = null;
            deletePdfRecord(id).then(getAllPdfs).then(function () {
              updateDashboardCounts();
              if (returnCat === 'all') renderAddPdfModal('published');
              else renderCategoryModal(returnCat);
            });
          }
        };
      }

      function renderAddPdfModal(defaultCat) {
        const opts = Object.keys(CAT_LABELS).map(function (k) {
          return '<option value="' + k + '"' + (k === defaultCat ? ' selected' : '') + '>' + escapeHtml(CAT_LABELS[k]) + '</option>';
        }).join('');

        openModal(
          'PDF Murtee Offline Dabali',
          '<label class="field-label">Kutaa Murtee Filadhu</label>' +
          '<select id="pdfCat" class="field-select">' + opts + '</select>' +
          '<label class="field-label">Mata-duree (dirqama miti)</label>' +
          '<input id="pdfTitle" class="field-input" placeholder="Fkn: Falmii Lafa Qonnaa" />' +
          '<label class="field-label">Lakkoofsa Galmee (dirqama miti)</label>' +
          '<input id="pdfCaseNo" class="field-input" placeholder="Fkn: 378431" />' +
          '<label class="field-label">Faayila .pdf Filadhu (max 50 MB)</label>' +
          '<input id="pdfFiles" type="file" accept="application/pdf,.pdf" multiple class="field-input" />' +
          '<div class="row-actions"><button type="button" class="btn btn-primary" id="savePdfBtn">Kuusi (Offline)</button></div>' +
          '<div id="pdfStatus" class="card-sub" style="margin-top:8px;"></div>' +
          '<div id="allPdfContainer" style="margin-top:12px;"></div>'
        );

        renderPdfCards(document.getElementById('allPdfContainer'), pdfListCache, 'all');

        document.getElementById('savePdfBtn').addEventListener('click', function () {
          const files = Array.from(document.getElementById('pdfFiles').files || []);
          const st = document.getElementById('pdfStatus');
          if (!files.length) { st.textContent = 'Maaloo dura faayila PDF filadhu.'; return; }
          for (let i = 0; i < files.length; i++) {
            const f = files[i];
            if (!f.name.toLowerCase().endsWith('.pdf') && f.type !== 'application/pdf') {
              st.textContent = 'Faayilli "' + f.name + '" PDF miti.';
              return;
            }
            if (f.size <= 0 || f.size > 50 * 1024 * 1024) {
              st.textContent = 'Guddinni faayilaa sirrii miti (max 50 MB).';
              return;
            }
          }
          const cat = document.getElementById('pdfCat').value;
          const title = document.getElementById('pdfTitle').value.trim();
          const caseNo = document.getElementById('pdfCaseNo').value.trim();
          const dateStr = new Date().toLocaleDateString('en-GB');
          Promise.all(files.map(function (file, idx) {
            return addPdfRecord({
              id: 'pdf_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).slice(2, 6),
              category: cat,
              title: files.length === 1 && title ? title : file.name.replace(/\\.pdf$/i, ''),
              caseNo: caseNo,
              fileName: file.name,
              size: file.size,
              dateStr: dateStr,
              createdAt: Date.now() + idx,
              blob: file
            });
          })).then(getAllPdfs).then(function () {
            updateDashboardCounts();
            renderAddPdfModal(cat);
          });
        });
      }

      function renderCategoryModal(catId) {
        const catPdfs = pdfListCache.filter(function (p) { return p.category === catId; });
        const catCases = filterCategoryCases(catId);

        let formsHtml = '';
        if (catId === 'forms') {
          formsHtml = '<div><h4 style="margin:12px 0 6px 0; font-size:0.9rem;">Unkaalee Qophaa\\'oo (' + TEMPLATES.length + ')</h4>' +
            TEMPLATES.map(function (t) {
              return '<div class="item-box"><h4>' + escapeHtml(t.title) + '</h4><p>' + escapeHtml(t.basis) + '</p>' +
                '<pre class="pre-text">' + escapeHtml(t.body) + '</pre></div>';
            }).join('') + '</div>';
        }

        openModal(
          CAT_LABELS[catId] || 'Kutaa',
          '<div class="row-actions">' +
          '  <button type="button" class="btn btn-gold" id="catAddPdfBtn">+ PDF Dabali</button>' +
          '</div>' +
          '<h4 style="margin:14px 0 6px 0; font-size:0.9rem;">PDF Offline (' + catPdfs.length + ')</h4>' +
          '<div id="catPdfContainer"></div>' +
          formsHtml +
          (catId !== 'forms'
            ? '<div style="margin-top:14px;">' +
              '  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">' +
              '    <h4 style="margin:0; font-size:0.9rem;">Murteewwan Indexii (' + catCases.length + ')</h4>' +
              '    <input id="catCaseSearch" class="field-input" style="max-width:240px;" placeholder="Lakk. galmee calali..." />' +
              '  </div>' +
              '  <div id="catCasesList"></div>' +
              '</div>'
            : '')
        );

        renderPdfCards(document.getElementById('catPdfContainer'), catPdfs, catId);
        document.getElementById('catAddPdfBtn').addEventListener('click', function () { renderAddPdfModal(catId); });

        if (catId !== 'forms') {
          const listEl = document.getElementById('catCasesList');
          function drawCases(filterQ) {
            const q = (filterQ || '').trim().toLowerCase();
            const hits = !q ? catCases : catCases.filter(function (c) {
              return (c.fn + ' ' + c.parties + ' ' + c.issue + ' ' + c.principle + ' ' + c.statutes).toLowerCase().includes(q);
            });
            if (!hits.length) {
              listEl.innerHTML = '<p class="card-sub" style="margin-top:8px;">Galmeen indexii argame hin jiru.</p>';
              return;
            }
            listEl.innerHTML = hits.slice(0, 60).map(function (c) {
              return '<div class="item-box">' +
                '  <h4>Galmee Lakk. ' + escapeHtml(c.fn) + ' · Jildii ' + escapeHtml(String(c.vol)) + ' · ' + escapeHtml(c.court) + '</h4>' +
                '  <p><strong>' + escapeHtml(c.parties) + '</strong></p>' +
                '  <p style="margin-top:4px;">' + escapeHtml(c.principle) + '</p>' +
                '  <div class="row-actions"><button type="button" class="btn btn-primary" data-case-idx="' + c.idx + '">Murtii Guutuu Ilaali</button></div>' +
                '</div>';
            }).join('');
          }
          drawCases('');
          listEl.onclick = function (e) {
            const b = e.target.closest('[data-case-idx]');
            if (!b) return;
            const c = CASES[Number(b.dataset.caseIdx)];
            if (c) renderCaseModal(c);
          };
          const searchInp = document.getElementById('catCaseSearch');
          if (searchInp) searchInp.addEventListener('input', function () { drawCases(searchInp.value); });
        }
      }

      function renderByArticleModal() {
        openModal(
          'Keewwataan Barbaadi',
          '<input id="artSearchInp" class="field-input" placeholder="Lakkoofsa keewwataa ykn seera barreessi (fkn: 1723, 323, 6, 1156)..." />' +
          '<div id="artResults" style="margin-top:12px;"></div>'
        );
        const inp = document.getElementById('artSearchInp');
        const out = document.getElementById('artResults');
        function draw(qRaw) {
          const q = (qRaw || '').trim().toLowerCase().replace(/\\b(?:kwt|k|art|keeyyata)\\.?\\s*(\\d+)/gi, '$1');
          const toks = q ? q.split(/\\s+/).filter(Boolean) : [];
          const artHits = toks.length
            ? ARTICLES.filter(function (a) {
                const s = (a.inst + ' ' + a.num + ' ' + a.art + ' ' + a.title + ' ' + a.summary).toLowerCase();
                return toks.every(function (t) { return s.includes(t); });
              }).slice(0, 25)
            : ARTICLES.slice(0, 12);

          const caseHits = toks.length
            ? CASES.filter(function (c) {
                const s = (c.fn + ' ' + c.issue + ' ' + c.principle + ' ' + c.statutes).toLowerCase();
                return toks.every(function (t) { return s.includes(t); });
              }).slice(0, 20)
            : [];

          let html = '<h4 style="margin:0 0 6px 0; font-size:0.88rem;">Tumaalee Seeraa (' + artHits.length + ')</h4>';
          html += artHits.length
            ? artHits.map(function (a) {
                return '<div class="item-box"><h4>' + escapeHtml(a.inst) + ' (' + escapeHtml(a.num) + ') · Kwt. ' + escapeHtml(a.art) + '</h4>' +
                  '<p><strong>' + escapeHtml(a.title) + '</strong> — ' + escapeHtml(a.summary) + '</p></div>';
              }).join('')
            : '<p class="card-sub">Keewwanni argame hin jiru.</p>';

          if (toks.length) {
            html += '<h4 style="margin:14px 0 6px 0; font-size:0.88rem;">Murteewwan Ijibbaataa (' + caseHits.length + ')</h4>';
            html += caseHits.length
              ? caseHits.map(function (c) {
                  return '<div class="item-box"><h4>Galmee Lakk. ' + escapeHtml(c.fn) + ' · Jildii ' + escapeHtml(String(c.vol)) + '</h4>' +
                    '<p>' + escapeHtml(c.principle) + '</p>' +
                    '<div class="row-actions"><button type="button" class="btn btn-primary" data-case-idx="' + c.idx + '">Bani</button></div></div>';
                }).join('')
              : '<p class="card-sub">Galmeen argame hin jiru.</p>';
          }
          out.innerHTML = html;
          out.onclick = function (e) {
            const b = e.target.closest('[data-case-idx]');
            if (!b) return;
            const c = CASES[Number(b.dataset.caseIdx)];
            if (c) renderCaseModal(c);
          };
        }
        draw('');
        inp.addEventListener('input', function () { draw(inp.value); });
      }

      // Authentic Oromia 2015/2016 Statutory Court Fee Engine
      function calcOromiaFee(opts) {
        if (opts.exemption !== 'none') {
          if (opts.exemption !== 'labor_under_100k' || opts.amount <= 100000) {
            return { total: 0, base: 0, breakdown: ['Bilisa (%100 Exempt)'] };
          }
        }
        let base = 0;
        const lines = [];
        if (opts.category === 'monetary') {
          const amt = Math.max(0, opts.amount);
          if (amt <= 20000) {
            base = Math.max(200, Math.round(amt * 0.10));
            lines.push('0 – 20,000 ETB (10%, xiqqaan 200): ' + base.toLocaleString() + ' ETB');
          } else {
            let rem = amt;
            const tiers = [
              ['0 – 20,000', 20000, 0.10],
              ['20,001 – 50,000', 30000, 0.08],
              ['50,001 – 100,000', 50000, 0.07],
              ['100,001 – 200,000', 100000, 0.06],
              ['200,001 – 500,000', 300000, 0.05],
              ['500,001 – 1,000,000', 500000, 0.04],
              ['1,000,000 oli', Infinity, 0.03]
            ];
            for (let i = 0; i < tiers.length && rem > 0; i++) {
              const seg = Math.min(rem, tiers[i][1]);
              const fee = Math.round(seg * tiers[i][2]);
              base += fee;
              lines.push(tiers[i][0] + ' (' + Math.round(tiers[i][2] * 100) + '%): ' + fee.toLocaleString() + ' ETB');
              rem -= seg;
            }
          }
        } else if (opts.category === 'non_monetary') {
          const fixed = { first_instance: 200, high_court: 300, supreme_court: 500, cassation: 600 };
          base = fixed[opts.level] || 200;
          lines.push('Kaffaltii Dhaabbataa (' + opts.level + '): ' + base + ' ETB');
        } else if (opts.category === 'appeal') {
          base = Math.max(200, Math.round((opts.lowerFee || 400) * 0.50));
          lines.push("Ol-iyyannoo (%50 kaffaltii jalaa): " + base.toLocaleString() + ' ETB');
        } else {
          base = 600;
          lines.push('Iyyata Dhaddacha Ijibbaataa (Dhaabbataa): 600 ETB');
        }
        const witnessFee = Math.max(0, opts.witnesses) * 50;
        const copyFee = Math.max(0, opts.pages) * 5;
        const injFee = opts.injunction ? 100 : 0;
        const extra = witnessFee + copyFee + injFee;
        if (extra > 0) lines.push('Tajaajila dabalataa (Ragaa/Koppii/Dhorkaa): ' + extra.toLocaleString() + ' ETB');
        return { total: base + extra, base: base, breakdown: lines };
      }

      function renderFeeCalcModal() {
        openModal(
          'Herrega Kaffaltii Abbaa Seerummaa (Dambii 2015/2016)',
          '<p class="card-sub">Bu’uura Dambii Kaffaltii Tajaajila Abbaa Seerummaa Manneen Murtii Oromiyaa Bara 2015/2016.</p>' +
          '<label class="field-label">Gosa Dhimmaa</label>' +
          '<select id="feeCat" class="field-select">' +
          '  <option value="monetary">Dhimma Maallaqaa (Graduated Tariff)</option>' +
          '  <option value="non_monetary">Dhimma Gatii Maallaqaa Hin Qabne</option>' +
          '  <option value="appeal">Ol-iyyannoo (%50 Kaffaltii Jalaa)</option>' +
          '  <option value="cassation">Dhaddacha Ijibbaataa (600 ETB)</option>' +
          '</select>' +
          '<label class="field-label">Sadarkaa Mana Murtii</label>' +
          '<select id="feeLevel" class="field-select">' +
          '  <option value="first_instance">Mana Murtii Aanaa (200 ETB)</option>' +
          '  <option value="high_court">Mana Murtii Ol\\'aanaa (300 ETB)</option>' +
          '  <option value="supreme_court">Mana Murtii Waliigalaa (500 ETB)</option>' +
          '  <option value="cassation">Dhaddacha Ijibbaataa (600 ETB)</option>' +
          '</select>' +
          '<label class="field-label">Gatii Maallaqa Falmii (ETB)</label>' +
          '<input id="feeAmount" type="number" min="0" value="50000" class="field-input" />' +
          '<label class="field-label">Kaffaltii Mana Murtii Jalaa (Ol-iyyannoof qofa)</label>' +
          '<input id="feeLower" type="number" min="0" value="400" class="field-input" />' +
          '<label class="field-label">Mirga Bilisaa (Exemption)</label>' +
          '<select id="feeExempt" class="field-select">' +
          '  <option value="none">Hin qabu (Idilee)</option>' +
          '  <option value="child_maintenance">Nafaqaa &amp; Mirga Daa\\'immanii</option>' +
          '  <option value="labor_under_100k">Himata Hojjetaa 100,000 ETB Gadi</option>' +
          '  <option value="poverty_legal_aid">Waraqaa Hiyyummaa Mirkanaa\\'e</option>' +
          '</select>' +
          '<div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">' +
          '  <div><label class="field-label">Baay\\'ina Ragaa (x50 ETB)</label><input id="feeWit" type="number" min="0" value="0" class="field-input" /></div>' +
          '  <div><label class="field-label">Fuula Koppii (x5 ETB)</label><input id="feePages" type="number" min="0" value="0" class="field-input" /></div>' +
          '</div>' +
          '<label style="display:flex; align-items:center; gap:8px; margin-top:10px; font-size:0.82rem;">' +
          '  <input type="checkbox" id="feeInj" /> Ajaja Dhorkaa Yeroo (+100 ETB)</label>' +
          '<div class="row-actions"><button type="button" class="btn btn-primary" id="calcFeeBtn">Herregi</button></div>' +
          '<div id="feeOut"></div>'
        );

        function compute() {
          const amount = parseFloat(document.getElementById('feeAmount').value);
          const lowerFee = parseFloat(document.getElementById('feeLower').value);
          const out = document.getElementById('feeOut');
          if (Number.isNaN(amount) || amount < 0) {
            out.innerHTML = '<div class="item-box"><p style="color:#dc2626;">Maaloo hanga maallaqaa sirrii galchi.</p></div>';
            return;
          }
          const res = calcOromiaFee({
            category: document.getElementById('feeCat').value,
            level: document.getElementById('feeLevel').value,
            amount: amount,
            lowerFee: Number.isNaN(lowerFee) ? 400 : lowerFee,
            exemption: document.getElementById('feeExempt').value,
            witnesses: parseInt(document.getElementById('feeWit').value || '0', 10) || 0,
            pages: parseInt(document.getElementById('feePages').value || '0', 10) || 0,
            injunction: document.getElementById('feeInj').checked
          });
          out.innerHTML = '<div class="item-box"><h4>Waliigala Kaffaltii Abbaa Seerummaa: ' +
            res.total.toLocaleString() + ' ETB</h4>' +
            res.breakdown.map(function (b) { return '<p>• ' + escapeHtml(b) + '</p>'; }).join('') +
            '</div>';
        }
        document.getElementById('calcFeeBtn').addEventListener('click', compute);
        compute();
      }

      function renderNotesModal() {
        const listHtml = notes.length
          ? notes.map(function (n) {
              const delUi = pendingDeleteNoteId === n.id
                ? '<button type="button" class="btn btn-confirm" data-note-act="confirm" data-id="' + escapeHtml(n.id) + '">Mirkaneessi</button>' +
                  '<button type="button" class="btn" data-note-act="cancel" data-id="' + escapeHtml(n.id) + '">Dhiisi</button>'
                : '<button type="button" class="btn btn-danger" data-note-act="ask" data-id="' + escapeHtml(n.id) + '">Haqi</button>';
              return '<div class="item-box"><h4>' + escapeHtml(n.text) + '</h4>' +
                '<p>' + (n.caseNo ? 'Galmee ' + escapeHtml(n.caseNo) + ' · ' : '') + escapeHtml(n.dateStr || n.date || '') + '</p>' +
                '<div class="row-actions">' + delUi + '</div></div>';
            }).join('')
          : '<p class="card-sub" style="margin-top:10px;">Yaadannoon galmaa\\'e hin jiru.</p>';

        openModal(
          'Yaadannoo Koo (' + notes.length + ')',
          '<label class="field-label">Lakkoofsa Galmee (dirqama miti)</label>' +
          '<input id="noteCaseNo" class="field-input" placeholder="Fkn: 378431" />' +
          '<label class="field-label">Yaadannoo Haaraa</label>' +
          '<textarea id="noteTxt" rows="3" class="field-textarea" placeholder="Qabxii falmii barreessi..."></textarea>' +
          '<div class="row-actions"><button type="button" class="btn btn-primary" id="saveNoteBtn">Yaadannoo Kuusi</button></div>' +
          '<div id="notesListWrap" style="margin-top:12px;">' + listHtml + '</div>'
        );

        document.getElementById('saveNoteBtn').addEventListener('click', function () {
          const txt = document.getElementById('noteTxt').value.trim();
          const caseNo = document.getElementById('noteCaseNo').value.trim();
          if (!txt) return;
          notes.unshift({
            id: 'note_' + Date.now(),
            text: txt,
            caseNo: caseNo || undefined,
            dateStr: new Date().toLocaleDateString('en-GB')
          });
          safeSet(STORAGE_NOTES, JSON.stringify(notes));
          updateDashboardCounts();
          renderNotesModal();
        });

        document.getElementById('notesListWrap').addEventListener('click', function (e) {
          const b = e.target.closest('[data-note-act]');
          if (!b) return;
          const act = b.dataset.noteAct;
          const id = b.dataset.id;
          if (act === 'ask') { pendingDeleteNoteId = id; renderNotesModal(); }
          else if (act === 'cancel') { pendingDeleteNoteId = null; renderNotesModal(); }
          else if (act === 'confirm') {
            pendingDeleteNoteId = null;
            notes = notes.filter(function (n) { return n.id !== id; });
            safeSet(STORAGE_NOTES, JSON.stringify(notes));
            updateDashboardCounts();
            renderNotesModal();
          }
        });
      }

      // Global search across cards, embedded cases, articles, PDFs & notes
      const globalSearch = document.getElementById('globalSearch');
      const clearSearchBtn = document.getElementById('clearSearchBtn');
      const directSearchBox = document.getElementById('directSearchBox');
      const cards = Array.from(document.querySelectorAll('.searchable-card'));

      function handleGlobalSearch() {
        const q = globalSearch.value.trim().toLowerCase();
        clearSearchBtn.classList.toggle('visible', q.length > 0);

        cards.forEach(function (card) {
          const hay = (card.textContent + ' ' + (card.dataset.keywords || '')).toLowerCase();
          card.classList.toggle('hidden-card', Boolean(q) && !hay.includes(q));
        });

        if (!q) {
          directSearchBox.classList.remove('visible');
          directSearchBox.innerHTML = '';
          return;
        }

        const toks = q.split(/\\s+/).filter(Boolean);
        const caseHits = CASES.filter(function (c) {
          const hay = (c.fn + ' ' + c.parties + ' ' + c.issue + ' ' + c.principle + ' ' + c.statutes).toLowerCase();
          return toks.every(function (t) { return hay.includes(t); });
        }).slice(0, 8);

        const pdfHits = pdfListCache.filter(function (p) {
          const hay = (p.title + ' ' + p.caseNo + ' ' + p.fileName).toLowerCase();
          return toks.every(function (t) { return hay.includes(t); });
        }).slice(0, 6);

        const noteHits = notes.filter(function (n) {
          return toks.every(function (t) { return (n.text + ' ' + (n.caseNo || '')).toLowerCase().includes(t); });
        }).slice(0, 6);

        if (!caseHits.length && !pdfHits.length && !noteHits.length) {
          directSearchBox.classList.add('visible');
          directSearchBox.innerHTML = '<p class="card-sub">Galmeen, PDF ykn yaadannoon "' + escapeHtml(q) + '" wal-simu hin argamne.</p>';
          return;
        }

        let html = '<h3 style="margin:0 0 6px 0; font-size:0.9rem;">Bu\\'aa Barbaachaa Kallattii</h3>';
        html += caseHits.map(function (c) {
          return '<div class="item-box"><h4>Galmee Lakk. ' + escapeHtml(c.fn) + ' · Jildii ' + escapeHtml(String(c.vol)) + '</h4>' +
            '<p>' + escapeHtml(c.principle) + '</p>' +
            '<div class="row-actions"><button type="button" class="btn btn-primary" data-search-case="' + c.idx + '">Bani</button></div></div>';
        }).join('');
        html += pdfHits.map(function (p) {
          return '<div class="item-box"><h4>PDF: ' + escapeHtml(p.title || p.fileName) + '</h4>' +
            '<div class="row-actions"><button type="button" class="btn btn-gold" data-search-pdf="' + escapeHtml(p.id) + '">Ilaali</button></div></div>';
        }).join('');
        html += noteHits.map(function (n) {
          return '<div class="item-box"><h4>Yaadannoo: ' + escapeHtml(n.text) + '</h4></div>';
        }).join('');

        directSearchBox.innerHTML = html;
        directSearchBox.classList.add('visible');
      }

      directSearchBox.addEventListener('click', function (e) {
        const cb = e.target.closest('[data-search-case]');
        if (cb) {
          const c = CASES[Number(cb.dataset.searchCase)];
          if (c) renderCaseModal(c);
          return;
        }
        const pb = e.target.closest('[data-search-pdf]');
        if (pb) {
          const p = pdfListCache.find(function (x) { return x.id === pb.dataset.searchPdf; });
          if (p) renderPdfViewer(p, 'all');
        }
      });

      globalSearch.addEventListener('input', handleGlobalSearch);
      clearSearchBtn.addEventListener('click', function () {
        globalSearch.value = '';
        handleGlobalSearch();
        globalSearch.focus();
      });

      document.getElementById('quickAddPdfBtn').addEventListener('click', function () { renderAddPdfModal('published'); });

      cards.forEach(function (card) {
        card.addEventListener('click', function () {
          const id = card.dataset.id;
          if (id === 'by_article') { renderByArticleModal(); return; }
          if (id === 'fee_calc') { renderFeeCalcModal(); return; }
          if (id === 'notes') { renderNotesModal(); return; }
          if (id === 'about') {
            openModal(
              "Waa'ee Baafataa & Madda Seeraa",
              '<div class="item-box"><h4>Madda Qabatamaa</h4><p>Appiin Single-HTML kun murteewwan dhugaa ' +
              CASES.length.toLocaleString() + ' fi keewwattoota mirkanaa\\'oo ' + ARTICLES.length +
              ' of keessaa qaba; faayiloonni PDF isin dabaltan ammoo offline IndexedDB keessatti kuufamu.</p></div>'
            );
            return;
          }
          renderCategoryModal(id);
        });
      });

      updateDashboardCounts();
      getAllPdfs().then(updateDashboardCounts);
    })();
  <\/script>
</body>
</html>
`}var w=n(),Me=6,T=({currentLang:e,onOpenFullDecision:t,onOpenStatute:n,onSendToExplain:l,onNavigateToTemplates:d,onNavigateToFeedSearch:h})=>{let g=(0,p.useMemo)(()=>he(),[]),_=(0,p.useMemo)(()=>f.reduce((e,t)=>e+t.verifiedArticles.length,0),[]),[v,b]=(0,p.useState)(()=>{try{return be(parseFloat(localStorage.getItem(`seeraai_hub_font_scale`)||`1`))}catch{return 1}}),[x,Ae]=(0,p.useState)(()=>{try{return localStorage.getItem(ye)===`light`}catch{return!1}}),[C,T]=(0,p.useState)(``),[E,D]=(0,p.useState)(null),[O,k]=(0,p.useState)([]),[Ne,Pe]=(0,p.useState)(!0),[Fe,A]=(0,p.useState)(`published`),[j,Ie]=(0,p.useState)(``),[Le,Re]=(0,p.useState)(``),[M,ze]=(0,p.useState)([]),[N,P]=(0,p.useState)(null),[Be,Ve]=(0,p.useState)(!1),[He,F]=(0,p.useState)(null),[I,Ue]=(0,p.useState)(``),[L,We]=(0,p.useState)(``),R=(0,p.useRef)(null),[Ge,z]=(0,p.useState)(null);(0,p.useEffect)(()=>{if(E?.type===`pdf_viewer`){let e=URL.createObjectURL(E.pdf.blob);return z(e),()=>{URL.revokeObjectURL(e),z(null)}}z(null)},[E]);let[B,Ke]=(0,p.useState)(``),[V,qe]=(0,p.useState)(()=>Ee()),[Je,Ye]=(0,p.useState)(``),[Xe,Ze]=(0,p.useState)(``),[Qe,$e]=(0,p.useState)(``),[et,H]=(0,p.useState)(null),[tt,nt]=(0,p.useState)(null);(0,p.useEffect)(()=>{let e=!0;return Pe(!0),S().then(t=>{e&&k(t)}).finally(()=>{e&&Pe(!1)}),()=>{e=!1}},[]);let rt=e=>{let t=be(v+e);b(t);try{localStorage.setItem(ve,String(t))}catch{}},it=()=>{let e=!x;Ae(e);try{localStorage.setItem(ye,e?`light`:`dark`)}catch{}},U=(0,p.useMemo)(()=>Ce({cases:g,pdfs:O,notesCount:V.length,verifiedArticlesCount:_,templatesCount:Me}),[g,O,V.length,_]),at=(0,p.useMemo)(()=>{let e=C.trim().toLowerCase();return e?U.filter(t=>{let n=`${t.title.om} ${t.title.am} ${t.title.en} ${t.description.om} ${t.keywords}`.toLowerCase();return e.split(/\s+/).every(e=>n.includes(e))}):U},[U,C]),W=(0,p.useMemo)(()=>{if(!C.trim())return{pdfs:[],notes:[],cases:[]};let e=Te(C,O,V),{cases:t}=we(C,g,0,8);return{pdfs:e.pdfs.slice(0,8),notes:e.notes.slice(0,8),cases:t}},[C,O,V,g]),G=(0,p.useMemo)(()=>we(B,g,24,24),[B,g]),ot=(0,p.useMemo)(()=>{let e=Qe.trim().toLowerCase();return e?V.filter(t=>`${t.text} ${t.caseNo||``} ${t.dateStr}`.toLowerCase().includes(e)):V},[V,Qe]),st=e=>{Ue(``),We(``),F(null),H(null),D(e===`by_article`?{type:`by_article`}:e===`fee_calc`?{type:`fee_calc`}:e===`notes`?{type:`notes`}:e===`about`?{type:`about`}:{type:`category`,sectionId:e})},ct=async()=>{if(M.length===0)P({kind:`err`,text:e===`am`?`እባክዎ መጀመሪያ PDF ፋይል ይምረጡ።`:`Maaloo dura faayila PDF filadhu.`});else{for(let t of M){let n=Se(t);if(!n.valid){P({kind:`err`,text:e===`en`?n.reasonEn||`Invalid PDF file`:n.reasonOm||`Faayilli sirrii miti.`});return}}Ve(!0),P(null);try{let e=new Date().toLocaleDateString(`en-GB`);for(let t=0;t<M.length;t+=1){let n=M[t];await Oe({id:`pdf_${Date.now()}_${t}_${Math.random().toString(36).slice(2,6)}`,category:Fe,title:M.length===1&&j.trim()?j.trim():n.name.replace(/\.pdf$/i,``),caseNo:Le.trim(),fileName:n.name,size:n.size,dateStr:e,createdAt:Date.now()+t,blob:n})}let t=await S();k(t),ze([]),Ie(``),Re(``),R.current&&(R.current.value=``),P({kind:`ok`,text:`${M.length} faayilli PDF milkaa'inaan kuufameera.`})}catch(e){let t=e instanceof Error?e.message:`PDF kuusuun hin danda'amne.`;P({kind:`err`,text:t})}finally{Ve(!1)}}},K=e=>{let t=URL.createObjectURL(e.blob),n=document.createElement(`a`);n.href=t,n.download=e.fileName||`murtee.pdf`,document.body.appendChild(n),n.click(),n.remove(),window.setTimeout(()=>URL.revokeObjectURL(t),1500)},lt=e=>{let t=je({cases:g}),n=new Blob([t],{type:e?`text/plain;charset=utf-8`:`text/html;charset=utf-8`}),r=URL.createObjectURL(n),i=document.createElement(`a`);i.href=r,i.download=e?`SeeraAI_Pro_Single_Index_HTML.txt`:`index.html`,document.body.appendChild(i),i.click(),i.remove(),window.setTimeout(()=>URL.revokeObjectURL(r),1500)},ut=async e=>{await ke(e);let t=await S();k(t),F(null)},dt=()=>{let e=Je.trim();if(!e)return;let t=[{id:`note_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,text:e,caseNo:Xe.trim()||void 0,dateStr:new Date().toLocaleDateString(`en-GB`),createdAt:Date.now()},...V];qe(t),De(t),Ye(``),Ze(``)},ft=e=>{let t=V.filter(t=>t.id!==e);qe(t),De(t),H(null)},pt=e=>{switch(e){case`published`:return(0,w.jsx)(r,{className:`w-5 h-5`});case`criminal`:return(0,w.jsx)(ae,{className:`w-5 h-5`});case`seven_judges`:return(0,w.jsx)(se,{className:`w-5 h-5`});case`women_children`:return(0,w.jsx)(me,{className:`w-5 h-5`});case`unpublished`:return(0,w.jsx)(ie,{className:`w-5 h-5`});case`hof`:return(0,w.jsx)(re,{className:`w-5 h-5`});case`by_article`:return(0,w.jsx)(u,{className:`w-5 h-5`});case`forms`:return(0,w.jsx)(ne,{className:`w-5 h-5`});case`fee_calc`:return(0,w.jsx)(o,{className:`w-5 h-5`});case`notes`:return(0,w.jsx)(_e,{className:`w-5 h-5`});case`about`:return(0,w.jsx)(oe,{className:`w-5 h-5`});default:return(0,w.jsx)(de,{className:`w-5 h-5`})}},mt=e=>{let t=[];return e.id===`fee_calc`?(t.push(`Oromiyaa Dambii 2015/2016`),t.join(` · `)):e.id===`about`?(t.push(`Federaala · Oromiyaa · Offline`),t.join(` · `)):e.id===`by_article`?(t.push(`${e.indexedCount??0} Keewwata Mirkanaa'e`),t.join(` · `)):e.id===`forms`?(t.push(`${e.indexedCount??0} Gosa Unkaa`),e.userPdfCount>0&&t.push(`${e.userPdfCount} PDF`),t.join(` · `)):e.id===`notes`?(t.push(`${e.indexedCount??0} Yaadannoo`),t.join(` · `)):(t.push(`${e.indexedCount??0} Galmee Indexii`),e.supportsPdf&&t.push(`${e.userPdfCount} PDF Offline`),t.join(` · `))},ht=at.filter(e=>e.group===`decisions`),q=ht.find(e=>e.featured),gt=ht.filter(e=>!e.featured),_t=at.filter(e=>e.group===`tools`),vt=x?`bg-slate-50 text-slate-900 border-slate-200`:`bg-slate-900 text-slate-100 border-slate-800`,J=x?`bg-white text-slate-900 border-slate-200 hover:border-amber-500/70`:`bg-slate-950 text-slate-100 border-slate-800 hover:border-amber-500/60`,Y=x?`text-slate-600`:`text-slate-400`,X=x?`bg-white border-slate-300 text-slate-900 placeholder-slate-400`:`bg-slate-950 border-slate-800 text-slate-100 placeholder-slate-500`,Z=x?`bg-white border-slate-300 text-slate-700 hover:bg-slate-100`:`bg-slate-950 border-slate-800 text-slate-200 hover:bg-slate-800`,Q=(0,p.useMemo)(()=>{if(E?.type!==`category`)return[];let e=y(E.sectionId,g),t=L.trim().toLowerCase();return t?e.filter(e=>`${e.fileNumber} ${e.volumeLabel} ${e.parties.om} ${e.legalIssue.om} ${e.bindingPrinciple.om} ${e.statutoryProvisions.join(` `)}`.toLowerCase().includes(t)):e},[E,g,L]),$=(0,p.useMemo)(()=>{if(E?.type!==`category`)return[];let e=O.filter(e=>e.category===E.sectionId),t=I.trim().toLowerCase();return t?e.filter(e=>`${e.title} ${e.caseNo} ${e.fileName}`.toLowerCase().includes(t)):e},[E,O,I]);return(0,w.jsxs)(`div`,{className:`rounded-3xl border p-6 sm:p-8 shadow-xl space-y-6 transition-colors ${vt}`,style:{fontSize:`${Math.round(v*100)}%`},children:[(0,w.jsxs)(`div`,{className:`flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200/20`,children:[(0,w.jsxs)(`div`,{className:`space-y-1`,children:[(0,w.jsx)(`h2`,{className:`text-xl sm:text-2xl font-bold tracking-tight`,style:{textWrap:`balance`},children:e===`am`?`የሰበር ውሳኔዎች ማውጫና ከመስመር ውጭ PDF መዝገብ`:e===`en`?`Cassation Directory, Offline PDF Vault & Court Tools`:`Baafata Murteewwan Ijibbaataa fi Kuusaa PDF Offline`}),(0,w.jsxs)(`p`,{className:`text-xs sm:text-sm tabular-nums ${Y}`,children:[g.length.toLocaleString(),` Galmee Indexii · `,_,` Keewwata Mirkanaa'e · `,O.length,` PDF Offline · `,V.length,` Yaadannoo`]})]}),(0,w.jsxs)(`div`,{className:`flex items-center gap-2 flex-wrap`,children:[(0,w.jsx)(`button`,{type:`button`,onClick:()=>rt(-.08),title:`Qubee xiqqeessi`,"aria-label":`Qubee xiqqeessi`,className:`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${Z}`,children:`A-`}),(0,w.jsx)(`button`,{type:`button`,onClick:()=>rt(.08),title:`Qubee guddisi`,"aria-label":`Qubee guddisi`,className:`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${Z}`,children:`A+`}),(0,w.jsxs)(`button`,{type:`button`,onClick:it,title:x?`Dark mode`:`Light paper mode`,"aria-label":`Toggle reading contrast mode`,className:`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${Z}`,children:[x?(0,w.jsx)(ce,{className:`w-4 h-4`}):(0,w.jsx)(le,{className:`w-4 h-4`}),(0,w.jsx)(`span`,{children:x?`Dark`:`Light`})]}),(0,w.jsxs)(`button`,{type:`button`,onClick:()=>lt(!1),title:`App guutuu akka index.html tokkootti buufadhu`,className:`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${Z}`,children:[(0,w.jsx)(c,{className:`w-4 h-4`}),(0,w.jsx)(`span`,{children:`index.html`})]}),(0,w.jsxs)(`button`,{type:`button`,onClick:()=>lt(!0),title:`Koodii single index.html guutuu bifa .txt buufadhu`,className:`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${Z}`,children:[(0,w.jsx)(c,{className:`w-4 h-4`}),(0,w.jsx)(`span`,{children:`HTML (.txt)`})]}),(0,w.jsxs)(`button`,{type:`button`,onClick:()=>{A(`published`),P(null),D({type:`add_pdf`,defaultCat:`published`})},className:`px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-2 focus-visible:outline-amber-400`,children:[(0,w.jsx)(ue,{className:`w-4 h-4`}),(0,w.jsx)(`span`,{children:`PDF Dabali`})]})]})]}),(0,w.jsxs)(`div`,{className:`space-y-3`,children:[(0,w.jsxs)(`div`,{className:`relative`,children:[(0,w.jsx)(u,{className:`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${Y}`}),(0,w.jsx)(`input`,{type:`text`,value:C,onChange:e=>T(e.target.value),placeholder:`Kutaalee, PDF dhuunfaa, yaadannoo, ykn lakk. galmee barbaadi...`,"aria-label":`Kutaalee, PDF fi galmee barbaadi`,className:`w-full pl-10 pr-10 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${X}`}),C&&(0,w.jsx)(`button`,{type:`button`,onClick:()=>T(``),"aria-label":`Barbaacha haqi`,className:`absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg cursor-pointer ${Y}`,children:(0,w.jsx)(i,{className:`w-4 h-4`})})]}),C.trim().length>0&&(W.cases.length>0||W.pdfs.length>0||W.notes.length>0)&&(0,w.jsxs)(`div`,{className:`rounded-2xl border p-4 space-y-3 ${J}`,children:[(0,w.jsxs)(`div`,{className:`flex items-center justify-between gap-2`,children:[(0,w.jsx)(`span`,{className:`text-xs font-bold uppercase tracking-wider text-amber-500`,children:`Bu'aa Barbaachaa Kallattii (Galmee, PDF & Yaadannoo)`}),h&&(0,w.jsx)(`button`,{type:`button`,onClick:()=>h(C.trim()),className:`text-xs font-semibold text-amber-500 hover:underline cursor-pointer`,children:`Barbaacha Guutuutti Bani →`})]}),W.cases.length>0&&(0,w.jsxs)(`div`,{className:`space-y-1.5`,children:[(0,w.jsxs)(`p`,{className:`text-xs font-semibold ${Y}`,children:[`Murteewwan Indexii (`,W.cases.length,`)`]}),(0,w.jsx)(`div`,{className:`grid grid-cols-1 md:grid-cols-2 gap-2`,children:W.cases.map(e=>(0,w.jsxs)(`button`,{type:`button`,onClick:()=>t?.(e),className:`p-3 rounded-xl border text-left cursor-pointer transition-colors ${J}`,children:[(0,w.jsxs)(`div`,{className:`text-xs font-bold tabular-nums`,children:[`Galmee Lakk. `,e.fileNumber,` · `,e.volumeLabel]}),(0,w.jsxs)(`div`,{className:`text-xs truncate mt-0.5 ${Y}`,children:[e.parties.om,` — `,e.bindingPrinciple.om]})]},e.id))})]}),W.pdfs.length>0&&(0,w.jsxs)(`div`,{className:`space-y-1.5`,children:[(0,w.jsxs)(`p`,{className:`text-xs font-semibold ${Y}`,children:[`Faayiloota PDF Offline (`,W.pdfs.length,`)`]}),(0,w.jsx)(`div`,{className:`flex flex-wrap gap-2`,children:W.pdfs.map(e=>(0,w.jsxs)(`button`,{type:`button`,onClick:()=>D({type:`pdf_viewer`,pdf:e,returnTo:e.category}),className:`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${J}`,children:[(0,w.jsx)(te,{className:`w-3.5 h-3.5 text-amber-500`}),(0,w.jsx)(`span`,{children:e.title}),e.caseNo&&(0,w.jsxs)(`span`,{className:Y,children:[`· #`,e.caseNo]})]},e.id))})]}),W.notes.length>0&&(0,w.jsxs)(`div`,{className:`space-y-1.5`,children:[(0,w.jsxs)(`p`,{className:`text-xs font-semibold ${Y}`,children:[`Yaadannoo Koo (`,W.notes.length,`)`]}),(0,w.jsx)(`div`,{className:`space-y-1`,children:W.notes.map(e=>(0,w.jsxs)(`button`,{type:`button`,onClick:()=>D({type:`notes`}),className:`w-full p-2.5 rounded-xl border text-left text-xs cursor-pointer ${J}`,children:[(0,w.jsx)(`span`,{className:`font-semibold`,children:e.text}),(0,w.jsxs)(`span`,{className:`ml-2 ${Y}`,children:[e.caseNo?`Galmee ${e.caseNo} · `:``,e.dateStr]})]},e.id))})]})]})]}),ht.length>0&&(0,w.jsxs)(`section`,{className:`space-y-4`,children:[(0,w.jsxs)(`div`,{className:`flex items-center justify-between gap-3`,children:[(0,w.jsxs)(`h3`,{className:`text-sm font-bold uppercase tracking-wider flex items-center gap-2`,children:[(0,w.jsx)(de,{className:`w-4 h-4 text-amber-500`}),(0,w.jsx)(`span`,{children:`Murteewwan & Keewwataan Barbaadi`})]}),(0,w.jsx)(`span`,{className:`text-xs tabular-nums ${Y}`,children:Ne?`Kuusaa PDF dubbisaa jira...`:`${O.length} PDF kuufame`})]}),q&&(0,w.jsxs)(`button`,{type:`button`,onClick:()=>st(q.id),className:`w-full p-5 rounded-2xl border text-left cursor-pointer transition-colors flex items-center gap-4 ${J}`,children:[(0,w.jsx)(`div`,{className:`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-white`,style:{backgroundColor:q.accentColor},children:pt(q.id)}),(0,w.jsxs)(`div`,{className:`min-w-0 flex-1`,children:[(0,w.jsx)(`div`,{className:`text-base font-bold`,children:q.title[e]||q.title.om}),(0,w.jsx)(`p`,{className:`text-xs mt-0.5 tabular-nums ${Y}`,children:mt(q)}),(0,w.jsx)(`p`,{className:`text-xs mt-1 line-clamp-1 ${Y}`,children:q.description[e]||q.description.om})]})]}),gt.length>0&&(0,w.jsx)(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5`,children:gt.map(t=>(0,w.jsxs)(`button`,{type:`button`,onClick:()=>st(t.id),className:`p-4 rounded-2xl border text-left cursor-pointer transition-colors flex flex-col justify-between gap-3 ${J}`,children:[(0,w.jsx)(`div`,{className:`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white`,style:{backgroundColor:t.accentColor},children:pt(t.id)}),(0,w.jsxs)(`div`,{className:`space-y-1`,children:[(0,w.jsx)(`h4`,{className:`text-sm font-bold leading-snug`,children:t.title[e]||t.title.om}),(0,w.jsx)(`p`,{className:`text-xs tabular-nums ${Y}`,children:mt(t)})]})]},t.id))})]}),_t.length>0&&(0,w.jsxs)(`section`,{className:`space-y-4 pt-2`,children:[(0,w.jsx)(`div`,{className:`flex items-center justify-between gap-3`,children:(0,w.jsxs)(`h3`,{className:`text-sm font-bold uppercase tracking-wider flex items-center gap-2`,children:[(0,w.jsx)(a,{className:`w-4 h-4 text-emerald-500`}),(0,w.jsx)(`span`,{children:`Meeshaalee Seeraa`})]})}),(0,w.jsx)(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5`,children:_t.map(t=>(0,w.jsxs)(`button`,{type:`button`,onClick:()=>st(t.id),className:`p-4 rounded-2xl border text-left cursor-pointer transition-colors flex flex-col justify-between gap-3 ${J}`,children:[(0,w.jsx)(`div`,{className:`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white`,style:{backgroundColor:t.accentColor},children:pt(t.id)}),(0,w.jsxs)(`div`,{className:`space-y-1`,children:[(0,w.jsx)(`h4`,{className:`text-sm font-bold leading-snug`,children:t.title[e]||t.title.om}),(0,w.jsx)(`p`,{className:`text-xs tabular-nums ${Y}`,children:mt(t)})]})]},t.id))})]}),at.length===0&&W.cases.length===0&&W.pdfs.length===0&&W.notes.length===0&&(0,w.jsxs)(`div`,{className:`p-8 rounded-2xl border text-center space-y-2 ${J}`,children:[(0,w.jsx)(`p`,{className:`text-sm font-bold`,children:`Kutaan ykn galmeen barbaaddan hin argamne.`}),(0,w.jsx)(`p`,{className:`text-xs ${Y}`,children:`Jecha biraa yaalaa yookiin barbaacha haqaa.`})]}),E&&(0,w.jsx)(`div`,{className:`fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm`,role:`dialog`,"aria-modal":`true`,onClick:e=>{e.target===e.currentTarget&&D(null)},children:(0,w.jsxs)(`div`,{className:`w-full max-w-4xl max-h-[88vh] overflow-hidden rounded-3xl border shadow-2xl flex flex-col ${vt}`,children:[(0,w.jsxs)(`div`,{className:`px-6 py-4 border-b border-slate-200/20 flex items-center justify-between gap-4`,children:[(0,w.jsx)(`h3`,{className:`text-base sm:text-lg font-bold truncate`,children:E.type===`category`?m[E.sectionId][e]||m[E.sectionId].om:E.type===`add_pdf`?`PDF Murtee Offline Dabali`:E.type===`pdf_viewer`?E.pdf.title||E.pdf.fileName:E.type===`by_article`?`Keewwataan Barbaadi (Federal Reference & Cassation)`:E.type===`fee_calc`?`Herrega Kaffaltii Abbaa Seerummaa (Dambii 2015/2016)`:E.type===`notes`?`Yaadannoo Koo (Offline Notes)`:`Waa'ee Baafataa fi Madda Seeraa`}),(0,w.jsx)(`button`,{type:`button`,onClick:()=>D(null),"aria-label":`Cufi`,className:`p-2 rounded-xl border cursor-pointer transition-colors ${Z}`,children:(0,w.jsx)(i,{className:`w-4 h-4`})})]}),(0,w.jsxs)(`div`,{className:`p-6 overflow-y-auto space-y-5 flex-1`,children:[E.type===`category`&&(0,w.jsxs)(w.Fragment,{children:[(0,w.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:items-center justify-between gap-3`,children:[(0,w.jsx)(`p`,{className:`text-xs sm:text-sm ${Y}`,children:U.find(e=>e.id===E.sectionId)?.description[e]||U.find(e=>e.id===E.sectionId)?.description.om}),(0,w.jsxs)(`div`,{className:`flex items-center gap-2 shrink-0`,children:[E.sectionId===`forms`&&d&&(0,w.jsxs)(`button`,{type:`button`,onClick:()=>{D(null),d()},className:`px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap`,children:[(0,w.jsx)(ee,{className:`w-3.5 h-3.5`}),(0,w.jsx)(`span`,{children:`Unkaalee Guutuu Bani`})]}),(0,w.jsxs)(`button`,{type:`button`,onClick:()=>{A(E.sectionId),P(null),D({type:`add_pdf`,defaultCat:E.sectionId})},className:`px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap`,children:[(0,w.jsx)(ue,{className:`w-3.5 h-3.5`}),(0,w.jsx)(`span`,{children:`PDF Dabali`})]})]})]}),(0,w.jsxs)(`div`,{className:`space-y-3`,children:[(0,w.jsxs)(`div`,{className:`flex items-center justify-between gap-3`,children:[(0,w.jsxs)(`h4`,{className:`text-xs font-bold uppercase tracking-wider`,children:[`Faayiloota PDF Offline (`,$.length,`)`]}),O.some(e=>e.category===E.sectionId)&&(0,w.jsx)(`input`,{type:`text`,value:I,onChange:e=>Ue(e.target.value),placeholder:`PDF kana keessa barbaadi...`,className:`px-3 py-1.5 rounded-lg border text-xs w-56 ${X}`})]}),$.length===0?(0,w.jsx)(`p`,{className:`text-xs ${Y}`,children:`Kutaa kana keessa hanga ammaatti faayilli PDF dhuunfaa hin dabalame.`}):(0,w.jsx)(`div`,{className:`grid grid-cols-1 md:grid-cols-2 gap-3`,children:$.map(e=>(0,w.jsxs)(`div`,{className:`p-3.5 rounded-2xl border space-y-2.5 ${J}`,children:[(0,w.jsxs)(`div`,{children:[(0,w.jsx)(`div`,{className:`text-sm font-bold truncate`,children:e.title||e.fileName}),(0,w.jsxs)(`div`,{className:`text-xs tabular-nums ${Y}`,children:[e.caseNo?`Galmee ${e.caseNo} · `:``,xe(e.size),` · `,e.dateStr]})]}),(0,w.jsxs)(`div`,{className:`flex items-center gap-2 flex-wrap`,children:[(0,w.jsxs)(`button`,{type:`button`,onClick:()=>D({type:`pdf_viewer`,pdf:e,returnTo:E.sectionId}),className:`px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-1`,children:[(0,w.jsx)(te,{className:`w-3.5 h-3.5`}),(0,w.jsx)(`span`,{children:`Ilaali / Bani`})]}),(0,w.jsxs)(`button`,{type:`button`,onClick:()=>K(e),className:`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer inline-flex items-center gap-1 ${Z}`,children:[(0,w.jsx)(c,{className:`w-3.5 h-3.5`}),(0,w.jsx)(`span`,{children:`Buufadhu`})]}),He===e.id?(0,w.jsxs)(`div`,{className:`flex items-center gap-1`,children:[(0,w.jsx)(`button`,{type:`button`,onClick:()=>ut(e.id),className:`px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer`,children:`Mirkaneessi`}),(0,w.jsx)(`button`,{type:`button`,onClick:()=>F(null),className:`px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${Z}`,children:`Dhiisi`})]}):(0,w.jsxs)(`button`,{type:`button`,onClick:()=>F(e.id),className:`px-2.5 py-1.5 rounded-lg border border-rose-500/40 text-rose-500 text-xs font-semibold cursor-pointer inline-flex items-center gap-1`,children:[(0,w.jsx)(fe,{className:`w-3.5 h-3.5`}),(0,w.jsx)(`span`,{children:`Haqi`})]})]})]},e.id))})]}),E.sectionId!==`forms`&&(0,w.jsxs)(`div`,{className:`space-y-3 pt-2 border-t border-slate-200/20`,children:[(0,w.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:items-center justify-between gap-2`,children:[(0,w.jsxs)(`h4`,{className:`text-xs font-bold uppercase tracking-wider tabular-nums`,children:[`Murteewwan Indexii Qabatamaa (`,Q.length,`)`]}),(0,w.jsx)(`input`,{type:`text`,value:L,onChange:e=>We(e.target.value),placeholder:`Lakk. galmee ykn jechaan calali...`,className:`px-3 py-1.5 rounded-lg border text-xs sm:w-64 ${X}`})]}),Q.length===0?(0,w.jsxs)(`div`,{className:`p-4 rounded-2xl border text-xs ${J}`,children:[(0,w.jsx)(`p`,{className:`font-semibold`,children:`Kuusaa JSON yeroo ammaa keessatti kutaan kun galmee addaa hin argamsiisne.`}),(0,w.jsx)(`p`,{className:`mt-1 ${Y}`,children:`Faayiloota PDF kutaa kanaa qabdu yoo ta'e, qabduu “+ PDF Dabali” fayyadamuun offline kuusuu dandeessa.`})]}):(0,w.jsxs)(`div`,{className:`space-y-2.5 max-h-[360px] overflow-y-auto pr-1`,children:[Q.slice(0,60).map(e=>(0,w.jsxs)(`div`,{className:`p-4 rounded-2xl border space-y-1.5 ${J}`,children:[(0,w.jsxs)(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[(0,w.jsxs)(`div`,{className:`text-xs font-bold tabular-nums`,children:[`Galmee Lakk. `,e.fileNumber,` · `,e.volumeLabel,` ·`,` `,e.courtJurisdiction===`oromia`?`MMWO`:`MMWF`]}),(0,w.jsxs)(`div`,{className:`flex items-center gap-2`,children:[t&&(0,w.jsx)(`button`,{type:`button`,onClick:()=>t(e),className:`px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer`,children:`Murtii Bani`}),l&&(0,w.jsx)(`button`,{type:`button`,onClick:()=>l(`Murtii Dhaddacha Ijibbaataa Galmee Lakk. ${e.fileNumber} (${e.volumeLabel}): ${e.bindingPrinciple.om}`),className:`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${Z}`,children:`AI Ibsi`})]})]}),(0,w.jsx)(`div`,{className:`text-xs font-semibold`,children:e.parties.om}),(0,w.jsx)(`p`,{className:`text-xs leading-relaxed line-clamp-2 ${Y}`,children:e.bindingPrinciple.om})]},e.id)),Q.length>60&&(0,w.jsx)(`p`,{className:`text-xs text-center pt-1 ${Y}`,children:`Jalqaba irraa galmeewwan 60 agarsiifamaa jiru — lakkoofsa galmee barreessuun dabalata calali.`})]})]})]}),E.type===`add_pdf`&&(0,w.jsxs)(`div`,{className:`space-y-5`,children:[(0,w.jsxs)(`div`,{className:`p-4 rounded-2xl border space-y-3 ${J}`,children:[(0,w.jsxs)(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[(0,w.jsxs)(`div`,{className:`space-y-1`,children:[(0,w.jsx)(`label`,{className:`block text-xs font-bold`,children:`Kutaa Murtee Filadhu`}),(0,w.jsx)(`select`,{value:Fe,onChange:e=>A(e.target.value),className:`w-full px-3 py-2.5 rounded-xl border text-xs font-medium ${X}`,children:Object.keys(m).map(e=>(0,w.jsx)(`option`,{value:e,children:m[e].om},e))})]}),(0,w.jsxs)(`div`,{className:`space-y-1`,children:[(0,w.jsx)(`label`,{className:`block text-xs font-bold`,children:`Lakkoofsa Galmee (dirqama miti)`}),(0,w.jsx)(`input`,{type:`text`,value:Le,onChange:e=>Re(e.target.value),placeholder:`Fkn: 215678`,className:`w-full px-3 py-2.5 rounded-xl border text-xs ${X}`})]})]}),(0,w.jsxs)(`div`,{className:`space-y-1`,children:[(0,w.jsx)(`label`,{className:`block text-xs font-bold`,children:`Mata-duree Murtee (dirqama miti)`}),(0,w.jsx)(`input`,{type:`text`,value:j,onChange:e=>Ie(e.target.value),placeholder:`Fkn: Falmii Lafa Qonnaa - Murtee Ijibbaataa`,className:`w-full px-3 py-2.5 rounded-xl border text-xs ${X}`})]}),(0,w.jsxs)(`div`,{className:`space-y-1`,children:[(0,w.jsx)(`label`,{className:`block text-xs font-bold`,children:`Faayila PDF Filadhu (.pdf, max 50 MB)`}),(0,w.jsx)(`input`,{ref:R,type:`file`,accept:`application/pdf,.pdf`,multiple:!0,onChange:e=>ze(Array.from(e.target.files||[])),className:`w-full px-3 py-2 rounded-xl border text-xs ${X}`})]}),(0,w.jsxs)(`button`,{type:`button`,disabled:Be,onClick:ct,className:`px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-2`,children:[(0,w.jsx)(pe,{className:`w-4 h-4`}),(0,w.jsx)(`span`,{children:Be?`Kuusaa jira...`:`PDF Appii Keessatti Kuusi (Offline)`})]}),N&&(0,w.jsx)(`div`,{className:`p-3 rounded-xl border text-xs font-semibold ${N.kind===`ok`?`bg-emerald-500/10 border-emerald-500/40 text-emerald-500`:`bg-rose-500/10 border-rose-500/40 text-rose-500`}`,children:N.text})]}),(0,w.jsxs)(`div`,{className:`space-y-2.5`,children:[(0,w.jsxs)(`h4`,{className:`text-xs font-bold uppercase tracking-wider tabular-nums`,children:[`PDF Offline Kuufame Hunda (`,O.length,`)`]}),O.length===0?(0,w.jsx)(`p`,{className:`text-xs ${Y}`,children:`Faayilli PDF kuufame hin jiru.`}):(0,w.jsx)(`div`,{className:`grid grid-cols-1 md:grid-cols-2 gap-3`,children:O.map(e=>(0,w.jsxs)(`div`,{className:`p-3.5 rounded-2xl border space-y-2 ${J}`,children:[(0,w.jsx)(`div`,{className:`text-sm font-bold truncate`,children:e.title||e.fileName}),(0,w.jsxs)(`div`,{className:`text-xs tabular-nums ${Y}`,children:[m[e.category]?.om,` · `,xe(e.size),` · `,e.dateStr]}),(0,w.jsxs)(`div`,{className:`flex items-center gap-2 flex-wrap`,children:[(0,w.jsx)(`button`,{type:`button`,onClick:()=>D({type:`pdf_viewer`,pdf:e,returnTo:`all`}),className:`px-3 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer`,children:`Ilaali / Bani`}),(0,w.jsx)(`button`,{type:`button`,onClick:()=>K(e),className:`px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${Z}`,children:`Buufadhu`}),He===e.id?(0,w.jsxs)(`div`,{className:`flex items-center gap-1`,children:[(0,w.jsx)(`button`,{type:`button`,onClick:()=>ut(e.id),className:`px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer`,children:`Mirkaneessi`}),(0,w.jsx)(`button`,{type:`button`,onClick:()=>F(null),className:`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${Z}`,children:`Dhiisi`})]}):(0,w.jsx)(`button`,{type:`button`,onClick:()=>F(e.id),className:`px-2.5 py-1 rounded-lg border border-rose-500/40 text-rose-500 text-xs font-semibold cursor-pointer`,children:`Haqi`})]})]},e.id))})]})]}),E.type===`pdf_viewer`&&(0,w.jsxs)(`div`,{className:`space-y-3`,children:[(0,w.jsxs)(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[(0,w.jsx)(`button`,{type:`button`,onClick:()=>E.returnTo===`all`?D({type:`add_pdf`,defaultCat:`published`}):D({type:`category`,sectionId:E.returnTo}),className:`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${Z}`,children:`← Deebi'i`}),(0,w.jsxs)(`button`,{type:`button`,onClick:()=>K(E.pdf),className:`px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5`,children:[(0,w.jsx)(c,{className:`w-3.5 h-3.5`}),(0,w.jsx)(`span`,{children:`Buufadhu`})]})]}),(0,w.jsxs)(`p`,{className:`text-xs tabular-nums ${Y}`,children:[E.pdf.caseNo?`Galmee: ${E.pdf.caseNo} · `:``,xe(E.pdf.size),` · `,E.pdf.dateStr]}),Ge&&(0,w.jsx)(`iframe`,{src:Ge,title:E.pdf.title||E.pdf.fileName,className:`w-full h-[60vh] rounded-2xl border border-slate-300/30 bg-white`})]}),E.type===`by_article`&&(0,w.jsxs)(`div`,{className:`space-y-4`,children:[(0,w.jsxs)(`div`,{className:`relative`,children:[(0,w.jsx)(u,{className:`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${Y}`}),(0,w.jsx)(`input`,{type:`text`,value:B,onChange:e=>Ke(e.target.value),placeholder:`Lakkoofsa keewwataa ykn seera barreessi (fkn: 1723, 323, 6, Labsii 1156, Seera Yakkaa)...`,className:`w-full pl-10 pr-4 py-3 rounded-xl border text-sm ${X}`})]}),(0,w.jsxs)(`div`,{className:`space-y-2.5`,children:[(0,w.jsxs)(`h4`,{className:`text-xs font-bold uppercase tracking-wider tabular-nums`,children:[`Tumaalee Seeraa Mirkanaa'oo (`,G.articles.length,`)`]}),G.articles.length===0?(0,w.jsx)(`p`,{className:`text-xs ${Y}`,children:`Keewwanni barbaadame hin argamne.`}):(0,w.jsx)(`div`,{className:`space-y-2 max-h-60 overflow-y-auto pr-1`,children:G.articles.map(t=>(0,w.jsxs)(`div`,{className:`p-3.5 rounded-2xl border space-y-1 ${J}`,children:[(0,w.jsxs)(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[(0,w.jsxs)(`span`,{className:`text-xs font-bold text-amber-500`,children:[t.instrumentTitle[e]||t.instrumentTitle.om,` (`,t.canonicalNumber,`) · Kwt. `,t.article.articleNumber]}),n&&(0,w.jsx)(`button`,{type:`button`,onClick:()=>n(`${t.canonicalNumber} Kwt. ${t.article.articleNumber}`,t.article.linkedCassationFiles?.[0]),className:`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${Z}`,children:`Murtii Walqabatu Bani`})]}),(0,w.jsx)(`div`,{className:`text-xs font-semibold`,children:t.article.title[e]||t.article.title.om}),(0,w.jsx)(`p`,{className:`text-xs leading-relaxed ${Y}`,children:t.article.ruleSummary[e]||t.article.ruleSummary.om})]},t.id))})]}),B.trim().length>0&&(0,w.jsxs)(`div`,{className:`space-y-2.5 pt-2 border-t border-slate-200/20`,children:[(0,w.jsxs)(`h4`,{className:`text-xs font-bold uppercase tracking-wider tabular-nums`,children:[`Murteewwan Ijibbaataa Keewwata Kana Caqasan (`,G.cases.length,`)`]}),G.cases.length===0?(0,w.jsx)(`p`,{className:`text-xs ${Y}`,children:`Murtiin dhaddacha ijibbaataa keewwata kana waliin argame hin jiru.`}):(0,w.jsx)(`div`,{className:`space-y-2 max-h-60 overflow-y-auto pr-1`,children:G.cases.map(e=>(0,w.jsxs)(`div`,{className:`p-3.5 rounded-2xl border space-y-1 ${J}`,children:[(0,w.jsxs)(`div`,{className:`flex items-center justify-between gap-2`,children:[(0,w.jsxs)(`span`,{className:`text-xs font-bold tabular-nums`,children:[`Galmee Lakk. `,e.fileNumber,` · `,e.volumeLabel]}),t&&(0,w.jsx)(`button`,{type:`button`,onClick:()=>t(e),className:`px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer`,children:`Murtii Bani`})]}),(0,w.jsx)(`p`,{className:`text-xs ${Y}`,children:e.bindingPrinciple.om})]},e.id))})]})]}),E.type===`fee_calc`&&(0,w.jsx)(ge,{currentLang:e,onClose:()=>D(null)}),E.type===`notes`&&(0,w.jsxs)(`div`,{className:`space-y-4`,children:[(0,w.jsxs)(`div`,{className:`p-4 rounded-2xl border space-y-3 ${J}`,children:[(0,w.jsxs)(`div`,{className:`space-y-1`,children:[(0,w.jsx)(`label`,{className:`block text-xs font-bold`,children:`Lakkoofsa Galmee (dirqama miti)`}),(0,w.jsx)(`input`,{type:`text`,value:Xe,onChange:e=>Ze(e.target.value),placeholder:`Fkn: 378431`,className:`w-full px-3 py-2 rounded-xl border text-xs ${X}`})]}),(0,w.jsxs)(`div`,{className:`space-y-1`,children:[(0,w.jsx)(`label`,{className:`block text-xs font-bold`,children:`Yaadannoo Haaraa Galchi`}),(0,w.jsx)(`textarea`,{rows:3,value:Je,onChange:e=>Ye(e.target.value),placeholder:`Fkn: Dhimma falmii lafaa fi qajeelfama murtee...`,className:`w-full px-3 py-2.5 rounded-xl border text-xs ${X}`})]}),(0,w.jsx)(`button`,{type:`button`,onClick:dt,disabled:!Je.trim(),className:`px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold cursor-pointer`,children:`Yaadannoo Kuusi`})]}),V.length>0&&(0,w.jsx)(`input`,{type:`text`,value:Qe,onChange:e=>$e(e.target.value),placeholder:`Yaadannoo keessa barbaadi...`,className:`w-full px-3.5 py-2 rounded-xl border text-xs ${X}`}),ot.length===0?(0,w.jsx)(`p`,{className:`text-xs ${Y}`,children:`Hanga ammaatti yaadannoon galmaa'e hin jiru.`}):(0,w.jsx)(`div`,{className:`space-y-2.5`,children:ot.map(e=>(0,w.jsxs)(`div`,{className:`p-3.5 rounded-2xl border flex items-start justify-between gap-3 ${J}`,children:[(0,w.jsxs)(`div`,{className:`space-y-1 min-w-0 flex-1`,children:[(0,w.jsx)(`p`,{className:`text-xs sm:text-sm whitespace-pre-wrap leading-relaxed`,children:e.text}),(0,w.jsxs)(`div`,{className:`text-xs tabular-nums ${Y}`,children:[e.caseNo?`Galmee ${e.caseNo} · `:``,e.dateStr]})]}),(0,w.jsxs)(`div`,{className:`flex items-center gap-1.5 shrink-0`,children:[(0,w.jsx)(`button`,{type:`button`,onClick:async()=>{await navigator.clipboard.writeText(e.text),nt(e.id),window.setTimeout(()=>nt(null),1500)},"aria-label":`Yaadannoo waraabi`,className:`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${Z}`,children:tt===e.id?(0,w.jsx)(s,{className:`w-3.5 h-3.5 text-emerald-500`}):`Waraabi`}),et===e.id?(0,w.jsxs)(w.Fragment,{children:[(0,w.jsx)(`button`,{type:`button`,onClick:()=>ft(e.id),className:`px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer`,children:`Mirkaneessi`}),(0,w.jsx)(`button`,{type:`button`,onClick:()=>H(null),className:`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${Z}`,children:`Dhiisi`})]}):(0,w.jsx)(`button`,{type:`button`,onClick:()=>H(e.id),className:`px-2.5 py-1 rounded-lg border border-rose-500/40 text-rose-500 text-xs font-semibold cursor-pointer`,children:`Haqi`})]})]},e.id))})]}),E.type===`about`&&(0,w.jsxs)(`div`,{className:`space-y-4 text-xs sm:text-sm leading-relaxed`,children:[(0,w.jsxs)(`div`,{className:`p-4 rounded-2xl border space-y-2 ${J}`,children:[(0,w.jsx)(`h4`,{className:`font-bold text-sm`,children:`Madda Daataa Qabatamaa (Source Transparency)`}),(0,w.jsxs)(`p`,{className:Y,children:[`Baafanni kun lakkoofsota tilmaamaa osoo hin taane, baay'ina galmeewwan dhugaa SEERAAI PRO keessatti indexii ta'anii jiranii (`,g.length.toLocaleString(),` galmee), tumaalee mirkanaa'oo (`,_,` keewwata), fi faayiloota PDF dhuunfaa meeshaa keessan irratti offline kuufaman (IndexedDB) qofa agarsiisa.`]})]}),(0,w.jsxs)(`div`,{className:`p-4 rounded-2xl border space-y-2 ${J}`,children:[(0,w.jsx)(`h4`,{className:`font-bold text-sm`,children:`Kuusaa PDF Offline (seeraai_pdf_db)`}),(0,w.jsx)(`p`,{className:Y,children:`Faayiloonni PDF isin dabaltan biraawuzarii/meeshaa keessan irratti IndexedDB keessa kaa'amu; interneetii malee ilaalamuu fi buufamuu danda'u. Tumaaleen dhugaa ta'uu isaanii yeroo hunda madda mootummaa (Negarit Gazeta / Megeleta Oromiyaa) waliin mirkaneessaa.`})]})]})]})]})})]})};export{T as CassationQuickBaafataPanel,T as default};