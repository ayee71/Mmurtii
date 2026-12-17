function e(e,t,n){return`SEERAAI PRO - Courtroom Session Invitation / Affeerraa / ጥሪ
  
  Institution: ${t}
  Access Link: ${e}
  Access Code: ${n}
  
  [Oromoo] Linkii kana banuun walgahii dhaddachaatti makamaa.
  [Amharic] ይህን ሊንክ በመጫን ወደ ፍርድ ቤት ስብሰባ ይግቡ።
  [English] Please open this link to join the courtroom session.`}function t(e,t){return`SEERAAI PRO - Legal Kiosk Access
  
  Institution: ${t}
  Access Link: ${e}
  
  Please open this link in your browser to connect to the courtroom session.`}function n(n,r,i,a=``){let o=`Courtroom Kiosk Access - ${i}`,s=a?e(r,i,a):t(r,i);return`mailto:${encodeURIComponent(n)}?subject=${encodeURIComponent(o)}&body=${encodeURIComponent(s)}`}async function r(e,t,r){if(!e||!e.includes(`@`))throw Error(`Maaloo teessoo imeelii sirrii galchaa / Please enter a valid email address.`);let i=n(e,t,r);if(typeof document<`u`){let e=document.createElement(`a`);e.href=i,e.rel=`noopener noreferrer`,document.body.appendChild(e),e.click(),document.body.removeChild(e)}return{success:!0,message:`Email draft opened for ${e}. Complete sending in your email app.`,email:e,documentId:`kiosk-link`,status:`draft_opened`,timestamp:new Date().toISOString()}}export{r as n,e as t};