const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/pptxgen.es-BR3Ewm73.js","assets/index-W8mrt4bZ.js","assets/index-Dee7hE6l.css","assets/_commonjsHelpers-Cpj98o6Y.js"])))=>i.map(i=>d[i]);
import{_ as Be,a as Q,b as me,f as O,c as Te,e as Me,o as ge,h as ne,j as ie,r as le}from"./index-W8mrt4bZ.js";const se=[-1,10,16,26,18,24,16,18,22,22,26],ce=[-1,1,1,1,2,2,4,4,4,5,5];function he(e){const o=[...new TextEncoder().encode(String(e))],a=l=>{let s=(16*l+128)*l+64;if(l>=2){const d=Math.floor(l/7)+2;s-=(25*d-10)*d-55,l>=7&&(s-=36)}return s},t=l=>Math.floor(a(l)/8)-se[l]*ce[l];let n=1;for(;n<=10&&t(n)*8<4+(n<10?8:16)+8*o.length;)n++;if(n>10)throw new Error("Texto demasiado largo para el QR");const r=[],i=(l,s)=>{for(let d=s-1;d>=0;d--)r.push(l>>>d&1)};i(4,4),i(o.length,n<10?8:16),o.forEach(l=>i(l,8));const c=t(n)*8;i(0,Math.min(4,c-r.length)),i(0,(8-r.length%8)%8);for(let l=236;r.length<c;l^=253)i(l,8);const f=[];for(let l=0;l<r.length;l+=8){let s=0;for(let d=0;d<8;d++)s=s<<1|r[l+d];f.push(s)}const u=(l,s)=>{let d=0;for(let y=7;y>=0;y--)d=d<<1^(d>>>7)*285,d^=(s>>>y&1)*l;return d&255},b=se[n],x=[...Array(b-1).fill(0),1];let A=1;for(let l=0;l<b;l++){for(let s=0;s<x.length;s++)x[s]=u(x[s],A),s+1<x.length&&(x[s]^=x[s+1]);A=u(A,2)}const z=l=>{const s=x.map(()=>0);return l.forEach(d=>{const y=d^s.shift();s.push(0),x.forEach((k,m)=>{s[m]^=u(k,y)})}),s},L=ce[n],M=Math.floor(a(n)/8),h=L-M%L,E=Math.floor(M/L),D=[];for(let l=0,s=0;l<L;l++){const d=f.slice(s,s+E-b+(l<h?0:1));s+=d.length;const y=z(d);l<h&&d.push(0),D.push(d.concat(y))}const B=[];for(let l=0;l<D[0].length;l++)for(let s=0;s<D.length;s++)(l!==E-b||s>=h)&&B.push(D[s][l]);const S=n*4+17,R=Array.from({length:S},()=>new Array(S).fill(!1)),P=Array.from({length:S},()=>new Array(S).fill(!1)),$=(l,s,d)=>{R[s][l]=d,P[s][l]=!0};for(let l=0;l<S;l++)$(6,l,l%2===0),$(l,6,l%2===0);if([[3,3],[S-4,3],[3,S-4]].forEach(([l,s])=>{for(let d=-4;d<=4;d++)for(let y=-4;y<=4;y++){const k=Math.max(Math.abs(y),Math.abs(d)),m=l+y,_=s+d;m>=0&&m<S&&_>=0&&_<S&&$(m,_,k!==2&&k!==4)}}),n>1){const l=Math.floor(n/7)+2,s=Math.ceil((n*4+4)/(l*2-2))*2,d=[6];for(let y=S-7;d.length<l;y-=s)d.splice(1,0,y);for(let y=0;y<l;y++)for(let k=0;k<l;k++)if(!(y===0&&k===0||y===0&&k===l-1||y===l-1&&k===0))for(let m=-2;m<=2;m++)for(let _=-2;_<=2;_++)$(d[y]+_,d[k]+m,Math.max(Math.abs(_),Math.abs(m))!==1)}const j=l=>{const s=l;let d=s;for(let m=0;m<10;m++)d=d<<1^(d>>>9)*1335;const y=(s<<10|d)^21522,k=m=>(y>>>m&1)!==0;for(let m=0;m<=5;m++)$(8,m,k(m));$(8,7,k(6)),$(8,8,k(7)),$(7,8,k(8));for(let m=9;m<15;m++)$(14-m,8,k(m));for(let m=0;m<8;m++)$(S-1-m,8,k(m));for(let m=8;m<15;m++)$(8,S-15+m,k(m));$(8,S-8,!0)};if(j(0),n>=7){let l=n;for(let d=0;d<12;d++)l=l<<1^(l>>>11)*7973;const s=n<<12|l;for(let d=0;d<18;d++){const y=(s>>>d&1)!==0,k=S-11+d%3,m=Math.floor(d/3);$(k,m,y),$(m,k,y)}}let v=0;for(let l=S-1;l>=1;l-=2){l===6&&(l=5);for(let s=0;s<S;s++)for(let d=0;d<2;d++){const y=l-d,k=(l+1&2)===0,m=k?S-1-s:s;!P[m][y]&&v<B.length*8&&(R[m][y]=(B[v>>>3]>>>7-(v&7)&1)!==0,v++)}}for(let l=0;l<S;l++)for(let s=0;s<S;s++)!P[l][s]&&(s+l)%2===0&&(R[l][s]=!R[l][s]);return j(0),R}function De(e,{size:o=184,color:a="#12213a"}={}){let t;try{t=he(e)}catch{return""}const n=t.length,r=4;let i="";for(let c=0;c<n;c++)for(let f=0;f<n;f++)t[c][f]&&(i+=`M${f+r} ${c+r}h1v1h-1z`);return`<svg xmlns="http://www.w3.org/2000/svg" width="${o}" height="${o}" viewBox="0 0 ${n+2*r} ${n+2*r}" role="img" aria-label="Código QR" shape-rendering="crispEdges" style="display:block;border-radius:6px"><rect width="${n+2*r}" height="${n+2*r}" fill="#ffffff"/><path d="${i}" fill="${a}"/></svg>`}function K(e){const o=e?new Date(e):new Date,a=o.toLocaleDateString("es-MX",{weekday:"long"});return{dia:a.charAt(0).toUpperCase()+a.slice(1),fecha:o.toLocaleDateString("es-MX",{day:"numeric",month:"long",year:"numeric"}),hora:`${o.toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit",hour12:!1})} h`}}function be({title:e="Buscador Jurídico · Sector energético",url:o="https://buscador-juridico.com",author:a="",date:t}={}){const n=K(t);return[e,o,a&&`Elaborado por: ${a}`,`Fecha: ${n.dia.toLowerCase()}, ${n.fecha}, ${n.hora}`].filter(Boolean).join(`
`)}function Re(e,{size:o=512,color:a="#12213a"}={}){try{const t=he(e),n=t.length+8,r=document.createElement("canvas");r.width=r.height=o;const i=r.getContext("2d");if(!i)return null;const c=o/n;return i.fillStyle="#ffffff",i.fillRect(0,0,o,o),i.fillStyle=a,t.forEach((f,u)=>f.forEach((b,x)=>{b&&i.fillRect(Math.floor((x+4)*c),Math.floor((u+4)*c),Math.ceil(c),Math.ceil(c))})),r.toDataURL("image/png")}catch{return null}}const p={guinda:"9B2247",guindaDark:"7A1A38",guindaLight:"B24C6C",verde:"1E5B4F",dorado:"A57F2C",doradoLight:"D6B46A",gris:"98989A",grisClaro:"E5E5E5",texto:"2B2B2B",muted:"666666",white:"FFFFFF",dark:"1E1E1E",petroleo:"24607A",navy950:"080A19",navy:"13151F",oro:"E57A9A",oroClaro:"F3C1D1",bruma:"A4A7AE",arena:"FAFAFA"},N={w:13.333,h:7.5},T="Fraunces",w="Manrope",_e="/img/logo-buscador.png",xe="/img/logo-buscador-claro.png",Ne=1426/228,qe="/img/logo-mark-blanco.png",pe=["guinda","verde","dorado","petroleo"],Pe="https://cdnjs.cloudflare.com/ajax/libs/animejs/3.2.1/anime.min.js",Ie="https://code.highcharts.com/highcharts.js",je="https://code.highcharts.com/modules/treemap.js",F={rect:"rect",roundRect:"roundRect"};async function Oe(e,o=[],a=[]){if(!e||!Array.isArray(o)||o.length===0)throw new Error("No hay artículos suficientes para generar la presentación.");const t=await gt();t.qr=Re(be());const{default:n}=await Be(async()=>{const{default:c}=await import("./pptxgen.es-BR3Ewm73.js");return{default:c}},__vite__mapDeps([0,1,2,3])),r=new n;r.layout="LAYOUT_WIDE",r.author="Buscador Jurídico",r.company="Buscador Jurídico",r.subject=`Presentación del instrumento jurídico: ${e.titulo}`,r.title=e.titulo,r.lang="es-MX",r.theme={headFontFace:T,bodyFontFace:w,lang:"es-MX"},r.margin=0;const i=Z(e,o,a);et(r,i,t),tt(r,i,t),ot(r,i,t),at(r,i,t),i.themeLabels.length&&rt(r,i,t),nt(r,i,t),it(r,i,t),await r.writeFile({fileName:`${i.fileBase}.pptx`,compression:!0})}function yt(e,o=[],a=[]){if(!e||!Array.isArray(o)||o.length===0)throw new Error("No hay artículos suficientes para presentar este instrumento.");Ce(),ye(),we();const t=document.getElementById("law-presentation-overlay");t==null||t.remove();const n=Z(e,o,a),r=document.createElement("div");r.id="law-presentation-overlay",r.className="law-presentation-overlay",r.innerHTML=Fe(n),document.body.appendChild(r),ve(r,n,e,o,a,{embedded:!1})}function wt(e,o,a=[],t=[]){if(!e||!o||!Array.isArray(a)||a.length===0)return;Ce(),ye(),we();const n=Z(o,a,t);e.classList.add("law-presentation-embed"),e.innerHTML=Fe(n),ve(e,n,o,a,t,{embedded:!0})}function ve(e,o,a,t,n,r={}){var P,$,j;const i=[...e.querySelectorAll(".lp-slide")],c=e.querySelector("#lp-current-slide"),f=e.querySelector("#lp-total-slides"),u=e.querySelector("#lp-prev-slide"),b=e.querySelector("#lp-next-slide"),x=e.querySelector("#lp-close"),A=e.querySelector("#lp-fullscreen"),z=e.querySelector("#lp-download-pptx"),L=e.querySelector("#lp-progress"),M=e.querySelector("#lp-slide-container"),h=e.querySelector("#lp-interaction-detail");let E=0;f&&(f.textContent=String(i.length));const D=()=>{const v=r.embedded?e.getBoundingClientRect():{width:window.innerWidth,height:window.innerHeight},l=r.embedded?Math.max(420,v.height||620):window.innerHeight,s=Math.min((v.width||window.innerWidth)/1333,l/750,1);e.style.setProperty("--lp-scale",String(Math.max(s,.24))),W(i[E])},B=v=>{E=Math.max(0,Math.min(v,i.length-1)),i.forEach((l,s)=>l.classList.toggle("active",s===E)),W(i[E]),c&&(c.textContent=String(E+1)),L&&(L.style.width=`${(E+1)/i.length*100}%`),u&&(u.disabled=E===0),b&&(b.disabled=E===i.length-1),Ue(i[E],E),ke(i[E],o)},S=()=>{var v;window.removeEventListener("resize",D),document.removeEventListener("keydown",R),document.fullscreenElement===e&&((v=document.exitFullscreen)==null||v.call(document)),r.embedded?e.classList.add("hidden"):e.remove()},R=v=>{var l,s,d;!r.embedded&&!document.getElementById("law-presentation-overlay")||r.embedded&&!e.matches(":hover")&&((s=(l=document.activeElement)==null?void 0:l.closest)==null?void 0:s.call(l,".law-presentation-embed"))!==e||((v.key==="ArrowRight"||v.key==="PageDown"||v.key===" ")&&(v.preventDefault(),B(E+1)),(v.key==="ArrowLeft"||v.key==="PageUp")&&(v.preventDefault(),B(E-1)),v.key==="Escape"&&S(),v.key.toLowerCase()==="f"&&((d=e.requestFullscreen)==null||d.call(e)))};u==null||u.addEventListener("click",()=>B(E-1)),b==null||b.addEventListener("click",()=>B(E+1)),x==null||x.addEventListener("click",S),A==null||A.addEventListener("click",()=>{var v,l;document.fullscreenElement?(v=document.exitFullscreen)==null||v.call(document):(l=e.requestFullscreen)==null||l.call(e)}),(P=e.querySelector("#lp-download-pdf"))==null||P.addEventListener("click",()=>{le("descargar la presentación")&&Qe(e,o)}),z==null||z.addEventListener("click",async()=>{if(le("descargar la presentación")){z.disabled=!0,z.textContent="Generando...";try{await Oe(a,t,n)}finally{z.disabled=!1,z.innerHTML='<span class="lp-long">Descargar </span>PPTX'}}}),M==null||M.addEventListener("click",v=>{v.target.closest("button, a, .lp-treemap-chart, .lp-treemap-fallback")||B(E+1)}),e.querySelectorAll("[data-lp-detail]").forEach(v=>{v.addEventListener("click",l=>{l.stopPropagation();const s=v.dataset.lpTitle||"Detalle",d=v.dataset.lpDetail||"";h&&(h.querySelector("strong").textContent=s,h.querySelector("p").textContent=d,h.classList.add("active"),Se(h))})}),($=h==null?void 0:h.querySelector("button"))==null||$.addEventListener("click",()=>h.classList.remove("active")),window.addEventListener("resize",D),document.addEventListener("keydown",R),D(),B(0),(j=document.fonts)==null||j.ready.then(()=>{e.isConnected&&W(i[E])})}function W(e){e==null||e.querySelectorAll("[data-lp-fit-height]").forEach(o=>{if(!o.clientWidth)return;o.style.fontSize="";let a=parseFloat(getComputedStyle(o).fontSize);const t=Number(o.dataset.lpFitHeight);for(;a>16&&(o.scrollHeight>t||o.scrollWidth>o.clientWidth);)o.style.fontSize=`${--a}px`})}function ye(){if(window.anime||document.getElementById("animejs-cdn"))return;const e=document.createElement("script");e.id="animejs-cdn",e.src=Pe,e.async=!0,document.head.appendChild(e)}function we(){var o,a;if((a=(o=window.Highcharts)==null?void 0:o.seriesTypes)!=null&&a.treemap||document.getElementById("highcharts-treemap-cdn"))return;const e=()=>{if(document.getElementById("highcharts-treemap-cdn"))return;const t=document.createElement("script");t.id="highcharts-treemap-cdn",t.src=je,t.async=!0,document.head.appendChild(t)};if(window.Highcharts){e();return}if(document.getElementById("highcharts-cdn"))setTimeout(e,350);else{const t=document.createElement("script");t.id="highcharts-cdn",t.src=Ie,t.async=!0,t.onload=e,document.head.appendChild(t)}}function ke(e,o,a=0){var c,f;const t=e==null?void 0:e.querySelector(".lp-treemap-chart");if(!t||t.dataset.rendered==="true")return;if(!((f=(c=window.Highcharts)==null?void 0:c.seriesTypes)!=null&&f.treemap)){a<16&&setTimeout(()=>ke(e,o,a+1),250);return}t.dataset.rendered="true";const r=(e.closest(".law-presentation-overlay, .law-presentation-embed")||document).querySelector("#lp-interaction-detail"),i=o.treemapData.length?o.treemapData:ze(o.articles,o.noun);window.Highcharts.chart(t,{chart:{backgroundColor:"transparent",spacing:[0,0,0,0],style:{fontFamily:"Manrope, sans-serif"}},title:{text:null},credits:{enabled:!1},exporting:{enabled:!1},tooltip:{useHTML:!0,borderColor:"#9B2247",backgroundColor:"rgba(255,255,255,.96)",formatter(){var x;const u=((x=this.point.custom)==null?void 0:x.count)||1,b=u===1?o.noun.one:o.noun.many;return`<strong style="color:#9B2247">${g(this.point.name)}</strong><br>${u} ${b}`}},colorAxis:{minColor:"#F6EEF1",maxColor:"#9B2247"},plotOptions:{series:{cursor:"pointer",point:{events:{click(){var u,b;r&&(r.querySelector("strong").textContent=this.name||"Detalle",r.querySelector("p").textContent=((u=this.custom)==null?void 0:u.detail)||`${((b=this.custom)==null?void 0:b.count)||1} ${o.noun.many}`,r.classList.add("active"),Se(r))}}}}},series:[{type:"treemap",layoutAlgorithm:"squarified",allowTraversingTree:!0,animationLimit:1e3,borderColor:"#FFFFFF",borderRadius:5,borderWidth:2,dataLabels:{enabled:!0,style:{color:"#FFFFFF",fontSize:"10px",fontWeight:"800",textOutline:"0 1px 2px rgba(0,0,0,.45)"},formatter(){var u;return((u=this.point.node)==null?void 0:u.level)<=2?this.point.name:String(this.point.name||"").slice(0,42)}},levels:[{level:1,borderWidth:3,dataLabels:{enabled:!0,style:{fontSize:"14px",color:"#FFFFFF",textOutline:"0 1px 2px rgba(0,0,0,.55)"}},colorByPoint:!0},{level:2,borderWidth:2,dataLabels:{enabled:!0,style:{fontSize:"11px",color:"#FFFFFF",textOutline:"0 1px 2px rgba(0,0,0,.5)"}}},{level:3,borderWidth:1,dataLabels:{enabled:!0,style:{fontSize:"9px",color:"#FFFFFF",textOutline:"0 1px 2px rgba(0,0,0,.48)"}}}],data:i}]})}function Ue(e,o){if(!e)return;if(!window.anime){e.classList.remove("lp-animate-ready"),e.offsetWidth,e.classList.add("lp-animate-ready");return}const a=window.anime;if(a.remove(e.querySelectorAll("[data-animate]")),a({targets:e,opacity:[.35,1],scale:[.985,1],duration:360,easing:"easeOutQuad"}),o===0){a({targets:e.querySelectorAll(".lp-cover-top, .lp-cover-footer"),scaleX:[0,1],transformOrigin:["left center","left center"],duration:520,easing:"easeOutQuad"}),a({targets:e.querySelectorAll("[data-animate]"),opacity:[0,1],translateY:[28,0],delay:a.stagger(70),duration:680,easing:"easeOutQuad"}),a({targets:e.querySelector(".lp-cover-mark"),scale:[1.035,1],duration:1100,easing:"easeOutQuad"});return}a({targets:e.querySelectorAll("[data-animate]"),opacity:[0,1],translateY:[18,0],delay:a.stagger(48),duration:520,easing:"easeOutQuad"}),e.querySelectorAll("[data-count]").forEach(t=>He(t)),a({targets:e.querySelectorAll(".lp-bar-row i, .lp-flow-meter i"),scaleX:[0,1],transformOrigin:["left center","left center"],delay:a.stagger(80),duration:640,easing:"easeOutQuart"})}function He(e){if(!window.anime||!e)return;const o=Number(e.dataset.count||e.textContent.replace(/[^\d.]/g,""));if(!Number.isFinite(o))return;const a={value:0};window.anime({targets:a,value:o,round:Number.isInteger(o)?1:100,duration:920,easing:"easeOutQuad",update:()=>{e.textContent=Math.round(a.value).toLocaleString("es-MX")}})}function Se(e){!window.anime||!e||window.anime({targets:e,opacity:[0,1],translateY:[12,0],duration:240,easing:"easeOutQuad"})}function Z(e,o,a){var M;const t=o.map(h=>({...h,cleanText:X(h.texto||"")})),n=t.filter(h=>/transitorio/i.test(h.articulo_label||"")||h.tipo_articulo==="transitorio"),r=Q(e),i=r?[]:q(t.map(h=>h.titulo_nombre).filter(Boolean)),c=r?[]:q(t.map(h=>h.capitulo_nombre).filter(Boolean)),f=r?[]:q(t.map(h=>h.seccion_nombre).filter(Boolean)),u=r?t.filter(h=>me(h).kind==="resolutivo").length:0,b=(r?[{label:"Apartados",value:t.length-u,color:"guinda",kpiNote:"Partes de la sentencia",note:"Antecedentes, consideraciones y efectos"},{label:"Resolutivos",value:u,color:"verde",kpiNote:"Puntos que decide",note:"Lo que resuelve la sentencia"}]:[{label:"Títulos",value:i.length,color:"guinda",kpiNote:"Nivel superior",note:"Ejes principales del ordenamiento"},{label:"Capítulos",value:c.length,color:"verde",kpiNote:"Organización temática",note:"Agrupan materias y obligaciones"},{label:"Secciones",value:f.length,color:"dorado",kpiNote:"Subdivisiones",note:"Precisan reglas específicas"},{label:"Transitorios",value:n.length,color:"gris",kpiNote:"Entrada en vigor y transición",note:"Definen vigencia y transición"}]).filter(h=>h.value>0),x=(M=e.temas_clave)!=null&&M.length?e.temas_clave:q(a.map(h=>h.nombre).filter(Boolean)).slice(0,12),A=t.slice(0,8).find(h=>!ue(h)&&/tiene por objeto|\bobjeto\b|\bfinalidad\b/i.test(h.cleanText)),z=X(e.resumen||""),L=z.length>80&&z.toLowerCase()!==X(e.titulo||"").toLowerCase()?z:"";return{law:e,articles:t,keyArticles:mt(t.filter(h=>!ue(h)),O(e)).slice(0,6),fileBase:`Presentacion_${V(e.siglas||e.titulo||"instrumento")}`,typeLabel:Q(e)?Me(e):ht(e),noun:O(e),shortName:Te(e.titulo)||e.titulo||"Instrumento",officialTitle:e.titulo||"",summary:L?L.slice(0,620):A?ae(A.cleanText,560):"",summaryLabel:L?"Resumen":A?`Objeto · ${A.articulo_label||"Artículo 1"}`:"",publishedLabel:fe(e.fecha_publicacion),reformLabel:fe(e.fecha_ultima_reforma),metrics:{totalArticles:t.length,titles:i.length,chapters:c.length,sections:f.length,transitorios:n.length},levels:b,structureRows:Q(e)?dt(t):pt(t,a),treemapData:ze(t,O(e)),themeLabels:x,transitorios:n}}function Ee(e,{treemap:o}){const a=re(e.keyArticles,2).length,t=[["Resumen general","Qué es y qué tan extenso es"],["Estructura","Cómo está organizado por dentro"],...o?[["Mapa completo","Cómo se reparte el texto"]]:[],...e.themeLabels.length?[["Temas principales","De qué se ocupa"]]:[],...a?[[`${e.noun.Many} clave`,"Lo que conviene leer primero",a]]:[],["Cierre","Dónde consultar el texto oficial"]];let n=3;return t.map(([r,i,c=1])=>{const f={title:r,note:i,slide:n};return n+=c,f})}function Ge(e){const o=Ee(e,{treemap:!0});return`<section class="lp-slide lp-index-slide">
        ${I("ÍNDICE",`
            <p class="lp-eyebrow" data-animate>Contenido</p>
            <h2 data-animate>Qué verás en esta presentación</h2>
            <ol class="lp-index" data-animate>
                ${o.map((a,t)=>`<li>
                    <span class="lp-index-num">${String(t+1).padStart(2,"0")}</span>
                    <span class="lp-index-text"><strong>${g(a.title)}</strong><small>${g(a.note)}</small></span>
                    <span class="lp-index-folio">${String(a.slide).padStart(2,"0")}</span>
                </li>`).join("")}
            </ol>
        `)}
    </section>`}function Fe(e){$e=0;const o=re(e.keyArticles,2),a=o.map((t,n)=>`
        <section class="lp-slide">
            ${I(`${e.noun.Many.toUpperCase()} CLAVE`,`
                <p class="lp-eyebrow">${e.noun.Many} clave · ${n+1} de ${o.length}</p>
                <h2>Lo que conviene leer primero</h2>
                <div class="lp-article-grid">
                    ${t.map(r=>`
                        <article class="lp-article-card" data-animate data-lp-title="${C(r.articulo_label||"Artículo")}" data-lp-detail="${C(Ae(r))}">
                            <div>
                                <strong>${g(r.articulo_label||"Artículo")}</strong>
                                <span>${g(oe(r))}</span>
                            </div>
                            <p>${g(ae(r.cleanText,300))}</p>
                            <small>${g(r._keyReason||"Artículo seleccionado por relevancia normativa")}</small>
                            <em>Leer completo ›</em>
                        </article>
                    `).join("")}
                </div>
            `)}
        </section>
    `).join("");return`
        <div id="lp-slide-container" class="lp-slide-container">
            <section class="lp-slide lp-cover active">
                <div class="lp-cover-mark" aria-hidden="true">${ne({color:"#ffffff",lens:"#e57a9a"})}</div>
                <div class="lp-cover-overlay"></div>
                <div class="lp-cover-top">
                    <img class="lp-lockup" src="${xe}" alt="Buscador Jurídico">
                </div>
                <div class="lp-cover-body">
                    <p class="lp-eyebrow" data-animate>Marco Legal Energético</p>
                    <h1 data-animate data-lp-fit-height="230">${g(e.shortName)}</h1>
                    ${e.officialTitle!==e.shortName?`<p class="lp-cover-official" data-animate>${g(e.officialTitle)}</p>`:""}
                    <div class="lp-cover-rule" data-animate></div>
                    <p class="lp-cover-meta" data-animate>${g(e.typeLabel)} · ${g(e.law.siglas||"")}</p>
                    ${e.publishedLabel?`<p class="lp-cover-date" data-animate>Publicado el ${g(e.publishedLabel)}${e.reformLabel?` · Última reforma: ${g(e.reformLabel)}`:""}</p>`:""}
                </div>
                <div class="lp-cover-footer"><span></span><span></span><span></span></div>
            </section>

            ${Ge(e)}

            <section class="lp-slide">
                ${I("RESUMEN GENERAL",`
                    <p class="lp-eyebrow" data-animate>${g(e.law.siglas||e.typeLabel)}</p>
                    <h2 data-animate data-lp-fit-height="104">${g(e.shortName)}</h2>
                    <div class="lp-summary-layout">
                        <div class="lp-summary-text" data-animate data-lp-title="Resumen general" data-lp-detail="${C(e.summary||`Este instrumento todavía no tiene un resumen. Las siguientes láminas muestran su estructura y los ${e.noun.many} que conviene leer primero.`)}">${e.summaryLabel?`<span class="lp-summary-label">${g(e.summaryLabel)}</span>`:""}${g(e.summary||`Este instrumento todavía no tiene un resumen. Las siguientes láminas muestran su estructura y los ${e.noun.many} que conviene leer primero.`)}</div>
                        <div class="lp-kpis" data-animate>
                            ${[[e.metrics.totalArticles,e.noun.Many],[e.metrics.chapters,"Capítulos"],[e.metrics.transitorios,"Transitorios"]].filter(([t])=>t>0).map(([t,n])=>We(t,n)).join("")}
                        </div>
                    </div>
                    <div class="lp-info-strip">
                        ${J("Tipo",e.typeLabel)}
                        ${J("Publicación",e.publishedLabel||"Sin fecha registrada")}
                        ${J("Fuente",e.law.url_original?"Texto oficial enlazado":"Sin enlace oficial")}
                    </div>
                `)}
            </section>

            <section class="lp-slide">
                ${I("ESTRUCTURA JURÍDICA",`
                    <p class="lp-eyebrow" data-animate>Estructura detectada</p>
                    <h2 data-animate>Mapa normativo del instrumento</h2>
                    <div class="lp-normative-map">
                        <div class="lp-normative-kpis" data-animate>
                            ${e.levels.map(t=>Je(t.value,t.label,t.kpiNote)).join("")}
                        </div>
                        <div class="lp-normative-main">
                            ${Xe(e)}
                            ${Ke(e.structureRows)}
                        </div>
                    </div>
                `)}
            </section>

            <section class="lp-slide lp-treemap-slide">
                ${I("MAPA COMPLETO",`
                    <p class="lp-eyebrow" data-animate>Vista integral</p>
                    <h2 data-animate>Cómo se reparte el instrumento</h2>
                    <div class="lp-treemap-layout" data-animate>
                        <div class="lp-treemap-chart" aria-label="Treemap del instrumento"></div>
                        ${Ve(e)}
                    </div>
                    <p class="lp-note lp-treemap-note" data-animate>Cada bloque es un ${e.noun.one}; su tamaño refleja la extensión del texto. Haz clic en uno para leerlo.</p>
                `)}
            </section>

            ${e.themeLabels.length?`<section class="lp-slide">
                ${I("TEMAS PRINCIPALES",`
                    <p class="lp-eyebrow" data-animate>Temas</p>
                    <h2 data-animate>De qué se ocupa</h2>
                    <div class="lp-theme-cloud" data-animate>
                        ${e.themeLabels.slice(0,18).map((t,n)=>`
                            <span class="lp-theme lp-theme-${n%3}" data-lp-title="Tema principal" data-lp-detail="${C(t)}">${g(t)}</span>
                        `).join("")}
                    </div>
                `)}
            </section>`:""}

            ${a}

            <section class="lp-slide lp-close-slide lp-backcover">
                <div class="lp-close-mark" aria-hidden="true">${ne({color:"#ffffff",lens:"#e57a9a"})}</div>
                <div class="lp-bc-main">
                    <span class="lp-bc-brand" data-animate>Buscador Jurídico · Sector energético</span>
                    <h2 data-animate>Gracias.</h2>
                    <span class="lp-bc-rule" data-animate></span>
                    <p data-animate>${g(e.shortName)}. Consulta siempre el texto oficial vigente para interpretación jurídica, reformas y disposiciones aplicables.</p>
                    ${Ye(e.law.url_original)}
                </div>
                <div class="lp-bc-qr" data-animate>
                    ${De(be(),{size:184})}
                    <span>buscador-juridico.com</span>
                    <small>Al escanear: liga al sitio y fecha de elaboración</small>
                </div>
                <dl class="lp-bc-seal">
                    ${(()=>{const t=K();return[["Día",t.dia],["Fecha",t.fecha],["Hora",t.hora]].map(([n,r])=>`<div><dt>${n}</dt><dd>${g(r)}</dd></div>`).join("")})()}
                </dl>
            </section>
        </div>

        <aside id="lp-interaction-detail" class="lp-interaction-detail" aria-live="polite">
            <button type="button" aria-label="Cerrar detalle">×</button>
            <strong>Detalle</strong>
            <p></p>
        </aside>

        <div class="lp-controls" aria-label="Controles de presentación">
            <button id="lp-prev-slide" type="button">‹</button>
            <span><b id="lp-current-slide">1</b>/<b id="lp-total-slides">1</b></span>
            <button id="lp-next-slide" type="button">›</button>
            <button id="lp-fullscreen" type="button">Pantalla completa</button>
            <button id="lp-download-pdf" type="button">${ie('<span class="lp-long">Descargar </span>PDF')}</button>
            <button id="lp-download-pptx" type="button">${ie('<span class="lp-long">Descargar </span>PPTX')}</button>
            <button id="lp-close" type="button">Cerrar</button>
        </div>
        <div class="lp-progress-track"><div id="lp-progress"></div></div>
    `}let $e=0;function Qe(e,o){var f;const a=e.querySelector(".lp-slide-container");if(!a)return;(f=document.getElementById("lp-print-host"))==null||f.remove();const t=document.createElement("div");t.id="lp-print-host";const n=a.cloneNode(!0);n.removeAttribute("id"),n.querySelectorAll("[id]").forEach(u=>u.removeAttribute("id")),t.append(n),document.body.append(t);const r=document.title;document.title=o.fileBase,document.documentElement.classList.add("lp-print-mode");const i=document.createElement("style");i.id="lp-print-page",i.textContent="@page{size:13.333in 7.5in !important;margin:0 !important}",document.head.append(i);const c=()=>{window.removeEventListener("afterprint",c),i.remove(),document.documentElement.classList.remove("lp-print-mode"),document.title=r,t.remove()};window.addEventListener("afterprint",c),setTimeout(()=>window.print(),80)}function I(e,o){return`
        <div class="lp-shell lp-accent-${pe[$e++%pe.length]}">
            <header class="lp-header">
                <div class="lp-brand">Buscador Jurídico</div>
                <div class="lp-title">${g(e)}</div>
                <img src="/img/logo-mark.svg" alt="">
            </header>
            <main class="lp-content">${o}</main>
            <footer class="lp-footer"></footer>
        </div>
    `}function We(e,o){return`<div class="lp-kpi" data-lp-title="${C(o)}" data-lp-detail="${C(`${e} ${o.toLowerCase()} identificados en este instrumento.`)}"><strong data-count="${C(e)}">${g(e)}</strong><span>${g(o)}</span></div>`}function Je(e,o,a){return`
        <button type="button" class="lp-structure-kpi" data-lp-title="${C(o)}" data-lp-detail="${C(`${e} ${o.toLowerCase()} identificados. ${a}.`)}">
            <strong data-count="${C(e)}">${g(e)}</strong>
            <span>${g(o)}</span>
            <small>${g(a)}</small>
        </button>
    `}function J(e,o){return`<div><span>${g(e)}</span><strong>${g(o)}</strong></div>`}function Ye(e){const o=ge(e);return o?`
        <a data-animate class="lp-source-link" href="${C(o)}" target="_blank" rel="noopener noreferrer" title="Abrir fuente oficial en nueva pestaña">
            <span>Consultar fuente oficial</span>
            <strong>${g(o)}</strong>
        </a>
    `:'<small data-animate class="lp-source-link lp-source-link-muted">Fuente oficial no registrada en el acervo</small>'}function Ae(e){return[oe(e),e._keyReason,e.cleanText||e.texto].filter(Boolean).join(`

`)}function Xe(e){const o=e.levels,a=Math.max(...o.map(t=>t.value),1);return`<div class="lp-normative-flow" data-animate>
        <div class="lp-flow-head">
            <span>Estructura normativa</span>
            <strong>${g(e.metrics.totalArticles)} ${e.noun.many}</strong>
        </div>
        ${o.map((t,n)=>`
            <div class="lp-flow-row lp-flow-${t.color}" data-lp-title="${C(t.label)}" data-lp-detail="${C(t.note)}">
                <div class="lp-flow-index">${n+1}</div>
                <div class="lp-flow-copy">
                    <strong>${g(t.label)}</strong>
                    <span>${g(t.note)}</span>
                </div>
                <div class="lp-flow-meter">
                    <i style="width:${Math.max(7,t.value/a*100)}%"></i>
                </div>
                <b>${g(t.value)}</b>
            </div>
        `).join("")}
    </div>`}function Ve(e){return`<div class="lp-treemap-fallback">
        ${e.treemapData.filter(a=>a.parent&&a.value).slice(0,42).map((a,t)=>{var n;return`
            <button type="button" class="lp-treemap-tile lp-treemap-tile-${t%4}" data-lp-title="${C(a.name)}" data-lp-detail="${C(((n=a.custom)==null?void 0:n.detail)||a.name)}" style="--tile-size:${Math.max(44,Math.min(140,Number(a.value||1)*16))}px">
                <span>${g(a.name)}</span>
            </button>
        `}).join("")}
    </div>`}function Ke(e){return`<div class="lp-mini-table lp-structure-outline" data-animate>
        <div class="lp-mini-head"><span>Nivel</span><span>Primeros apartados</span></div>
        ${(e.length?e:[{nivel:"N/D",nombre:"Sin estructura cargada"}]).slice(0,9).map(a=>`
            <div class="lp-mini-row"><span>${g(a.nivel)}</span><strong>${g(a.nombre)}</strong></div>
        `).join("")}
    </div>`}function ze(e,o=O(null)){const a=new Map,t=["#9B2247","#1E5B4F","#9B2247","#7A1A38","#B24C6C","#6F6F72","#8A6A22","#2F7568"];e.forEach((r,i)=>{const c=r.titulo_nombre||"Estructura general",f=r.capitulo_nombre||r.seccion_nombre||Ze(r,i),u=`g-${V(c)}`,b=`${u}-c-${V(f)}`;a.has(u)||a.set(u,{id:u,name:c,parent:"",color:t[a.size%t.length],custom:{count:0,detail:c},children:new Map});const x=a.get(u);if(x.custom.count+=1,!x.children.has(b)){const z=x.children.size;x.children.set(b,{id:b,name:f,parent:u,color:de(x.color,z%2===0?-10:10),custom:{count:0,detail:`${c}

${f}`},children:[]})}const A=x.children.get(b);A.custom.count+=1,A.children.push({id:`${b}-a-${i}`,name:ft(r.articulo_label)||`Art. ${i+1}`,parent:b,value:Math.max(1,Math.ceil((r.cleanText||r.texto||"").length/850)),color:de(A.color||x.color,i%4*7-8),custom:{count:1,detail:Ae(r)}})});const n=[];return a.forEach(r=>{n.push({id:r.id,name:r.name,parent:r.parent,color:r.color,custom:{count:r.custom.count,detail:`${r.name}

${r.custom.count} ${o.many}`}}),r.children.forEach(i=>{n.push({id:i.id,name:i.name,parent:i.parent,color:i.color,custom:{count:i.custom.count,detail:`${i.custom.detail}

${i.custom.count} ${o.many}`}}),n.push(...i.children)})}),n}function Ze(e,o){return e.tipo_articulo==="transitorio"||/transitorio/i.test(e.articulo_label||"")?"Transitorios":`Bloque ${Math.floor(o/20)+1}`}function de(e,o){const a=String(e||"#9B2247").replace("#",""),t=parseInt(a,16);if(Number.isNaN(t))return"#9B2247";const n=Math.round(2.55*o),r=Math.max(0,Math.min(255,(t>>16)+n)),i=Math.max(0,Math.min(255,(t>>8&255)+n)),c=Math.max(0,Math.min(255,(t&255)+n));return`#${((1<<24)+(r<<16)+(i<<8)+c).toString(16).slice(1).toUpperCase()}`}function Ce(){if(document.getElementById("law-presentation-web-style"))return;const e=document.createElement("style");e.id="law-presentation-web-style",e.innerHTML=`
        .law-presentation-overlay{--lp-scale:1;position:fixed;inset:0;z-index:9999;background:#1E1E1E;color:#2b2b2b;overflow:hidden;font-family:'Manrope',sans-serif}
        .law-presentation-embed{--lp-scale:1;position:relative;width:100%;height:auto;aspect-ratio:1333/750;min-height:0;background:#fff;border:1px solid rgba(165,127,44,.35);border-radius:10px;box-shadow:0 16px 36px rgba(0,0,0,.16);overflow:hidden;font-family:'Manrope',sans-serif}
        .law-presentation-embed.hidden{display:none}
        .lp-slide-container{width:1333px;height:750px;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(var(--lp-scale));transform-origin:center center;box-shadow:0 22px 60px rgba(0,0,0,.45);background:#fff}
        .lp-slide{position:absolute;inset:0;display:none;width:1333px;height:750px;background:#fff;opacity:0;transition:opacity .25s ease}
        .lp-slide.active{display:block;opacity:1}
        .lp-slide.lp-animate-ready [data-animate]{animation:lpFadeUp .48s ease both}
        [data-lp-fit-height]{overflow-wrap:anywhere}
        .lp-shell{width:100%;height:100%;display:flex;flex-direction:column;background:#fff;overflow:hidden}
        .lp-header{height:74px;display:grid;grid-template-columns:1fr 2fr 1fr;align-items:center;padding:14px 34px;background:#fff;border-bottom:2px solid #9B2247}
        .lp-brand{font-family:'Fraunces',Georgia,serif;font-weight:700;font-size:21px;color:#9B2247;display:flex;gap:10px;align-items:center}
        .lp-brand:before{content:'';width:4px;height:25px;background:#9B2247;border-radius:2px}
        .lp-title{text-align:center;font-family:'Fraunces',Georgia,serif;font-weight:700;font-size:24px;text-transform:uppercase;letter-spacing:.02em;color:#2b2b2b}
        .lp-title:before,.lp-title:after{content:'·';color:#9B2247;margin:0 14px}
        .lp-header img{height:39px;justify-self:end}
        .lp-content{flex:1;padding:42px 58px 36px}
        .lp-content h2{font-family:'Fraunces',Georgia,serif;font-size:38px;line-height:1.08;color:#2b2b2b;margin:6px 0 28px;max-width:980px}
        .lp-eyebrow{text-transform:uppercase;letter-spacing:.16em;color:#9B2247;font-weight:800;font-size:13px}
        .lp-footer{height:9px;background:#9B2247}
        .lp-cover{background:#080a19;color:#fff;overflow:hidden}
        .lp-cover-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;opacity:1}
        .lp-cover-overlay{position:absolute;inset:0;background:rgba(68,12,32,.36);z-index:1}
        .lp-cover-top{position:relative;z-index:2;height:86px;background:rgba(255,255,255,.96);display:flex;align-items:center;gap:24px;padding:18px 56px;color:#2b2b2b}
        .lp-cover-top img:first-child{height:56px}.lp-cover-top img:nth-child(3){height:48px}.lp-cover-top span{height:48px;width:1px;background:#98989A}.lp-cover-top p{font-size:11px;line-height:1.25;max-width:430px;color:#555}
        .lp-cover-body{position:relative;z-index:2;padding:96px 72px 0 28%;max-width:1180px}
        .lp-cover h1{font-family:'Fraunces',Georgia,serif;font-size:58px;line-height:1.02;margin:18px 0 28px;color:#fff;text-wrap:balance;text-shadow:0 2px 12px rgba(0,0,0,.32)}
        .lp-cover-rule{width:520px;height:6px;background:#e57a9a;margin-bottom:28px}.lp-cover-meta{font-size:22px;font-weight:800}.lp-cover-date{margin-top:16px;font-size:15px;color:rgba(255,255,255,.78)}
        .lp-cover-footer{position:absolute;left:0;right:0;bottom:0;height:18px;display:grid;grid-template-columns:1fr 1fr 1fr;z-index:3}.lp-cover-footer span:nth-child(1){background:#9B2247}.lp-cover-footer span:nth-child(2){background:#1E5B4F}.lp-cover-footer span:nth-child(3){background:#9B2247}
        [data-lp-detail]{cursor:pointer}.lp-summary-layout{display:grid;grid-template-columns:1.45fr 1fr;gap:36px}.lp-summary-text{font-size:22px;line-height:1.46;color:#333;background:#F8F9FA;border-left:7px solid #9B2247;padding:28px;transition:transform .2s ease,box-shadow .2s ease}
        .lp-summary-text:hover,.lp-kpi:hover,.lp-theme:hover,.lp-article-card:hover,.lp-bar-row:hover{transform:translateY(-3px);box-shadow:0 14px 28px rgba(0,0,0,.11)}
        .lp-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.lp-kpi{background:#F8F9FA;border:1px solid #E5E5E5;padding:26px 12px;text-align:center;transition:transform .2s ease,box-shadow .2s ease}.lp-kpi strong{display:block;font-family:'Fraunces';font-size:44px;color:#9B2247}.lp-kpi span{text-transform:uppercase;letter-spacing:.08em;font-weight:800;font-size:12px;color:#666}
        .lp-info-strip{margin-top:34px;display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.lp-info-strip div{border-top:3px solid #9B2247;background:#F8F9FA;padding:18px}.lp-info-strip span{display:block;color:#9B2247;font-size:11px;text-transform:uppercase;letter-spacing:.12em;font-weight:800}.lp-info-strip strong{display:block;margin-top:7px;font-size:15px;color:#333}
        .lp-normative-map{display:flex;flex-direction:column;gap:24px}.lp-normative-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.lp-structure-kpi{border:1px solid #E5E5E5;border-top:4px solid #9B2247;background:#fff;text-align:left;border-radius:8px;padding:15px 16px;box-shadow:0 8px 18px rgba(0,0,0,.05);cursor:pointer;transition:transform .2s ease,box-shadow .2s ease}.lp-structure-kpi:hover{transform:translateY(-3px);box-shadow:0 14px 28px rgba(0,0,0,.1)}.lp-structure-kpi strong{display:block;font-family:'Fraunces';font-size:34px;line-height:1;color:#9B2247}.lp-structure-kpi span{display:block;margin-top:7px;text-transform:uppercase;font-size:11px;font-weight:900;letter-spacing:.1em;color:#2b2b2b}.lp-structure-kpi small{display:block;margin-top:5px;font-size:10px;color:#777}.lp-normative-main{display:grid;grid-template-columns:1.08fr .92fr;gap:28px;align-items:start}.lp-normative-flow{background:#fff;border:1px solid #E5E5E5;border-radius:8px;padding:20px;box-shadow:0 10px 24px rgba(0,0,0,.06)}.lp-flow-head{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #E5E5E5;padding-bottom:13px;margin-bottom:16px}.lp-flow-head span{font-size:11px;text-transform:uppercase;letter-spacing:.14em;font-weight:900;color:#9B2247}.lp-flow-head strong{font-size:12px;color:#9B2247}.lp-flow-row{display:grid;grid-template-columns:38px 1fr 190px 34px;align-items:center;gap:14px;padding:12px 0;border-bottom:1px solid rgba(152,152,154,.18);cursor:pointer}.lp-flow-row:last-child{border-bottom:0}.lp-flow-index{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#9B2247;color:#fff;font-weight:900;font-size:12px}.lp-flow-copy strong{display:block;font-size:16px;color:#2b2b2b}.lp-flow-copy span{display:block;margin-top:3px;font-size:11px;color:#666;line-height:1.3}.lp-flow-meter{height:12px;background:#ECECEC;border-radius:999px;overflow:hidden}.lp-flow-meter i{display:block;height:100%;border-radius:999px;transform-origin:left center}.lp-flow-row b{font-size:16px;color:#9B2247}.lp-flow-guinda .lp-flow-meter i,.lp-flow-guinda .lp-flow-index{background:#9B2247}.lp-flow-verde .lp-flow-meter i,.lp-flow-verde .lp-flow-index{background:#1E5B4F}.lp-flow-dorado .lp-flow-meter i,.lp-flow-dorado .lp-flow-index{background:#9B2247}.lp-flow-gris .lp-flow-meter i,.lp-flow-gris .lp-flow-index{background:#98989A}.lp-structure-outline{border-radius:8px;overflow:hidden;box-shadow:0 10px 24px rgba(0,0,0,.05)}
        .lp-treemap-slide .lp-content{padding-top:36px}.lp-treemap-layout{position:relative;height:438px;border:1px solid #E5E5E5;border-radius:10px;background:#fff;box-shadow:0 12px 28px rgba(0,0,0,.08);overflow:hidden}.lp-treemap-chart{position:absolute;inset:16px;z-index:2}.lp-treemap-fallback{position:absolute;inset:16px;z-index:1;display:flex;align-content:flex-start;align-items:stretch;gap:7px;flex-wrap:wrap;overflow:hidden}.lp-treemap-chart[data-rendered="true"] + .lp-treemap-fallback{display:none}.lp-treemap-tile{min-width:var(--tile-size);height:calc(var(--tile-size) * .72);flex:1 1 var(--tile-size);border:0;border-radius:7px;background:#9B2247;color:#fff;text-align:left;padding:8px 10px;overflow:hidden;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25);transition:transform .18s ease,filter .18s ease}.lp-treemap-tile:hover{transform:translateY(-2px);filter:brightness(1.08)}.lp-treemap-tile span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font-size:10px;line-height:1.2;font-weight:900;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.45)}.lp-treemap-tile-1{background:#1E5B4F}.lp-treemap-tile-2{background:#9B2247}.lp-treemap-tile-3{background:#7A1A38}.lp-treemap-note{margin-top:14px;font-size:12px}
        .lp-structure-layout{display:grid;grid-template-columns:1.1fr .9fr;gap:42px}.lp-bars{padding-top:12px}.lp-bar-row{display:grid;grid-template-columns:125px 1fr 50px;align-items:center;gap:16px;margin-bottom:24px;font-size:18px;font-weight:800;padding:8px;border-radius:6px;transition:transform .2s ease,box-shadow .2s ease}.lp-bar-row div{height:18px;background:#F1F2F4;overflow:hidden}.lp-bar-row i{display:block;height:100%;transform-origin:left center}.lp-bar-guinda{background:#9B2247}.lp-bar-verde{background:#1E5B4F}.lp-bar-dorado{background:#9B2247}.lp-bar-gris{background:#98989A}.lp-bar-row strong{color:#9B2247}
        .lp-mini-table{border:1px solid #E5E5E5;background:#fff}.lp-mini-head,.lp-mini-row{display:grid;grid-template-columns:105px 1fr}.lp-mini-head{background:#9B2247;color:#fff;text-transform:uppercase;font-size:12px;font-weight:800;letter-spacing:.08em}.lp-mini-head span,.lp-mini-row span,.lp-mini-row strong{padding:12px 14px}.lp-mini-row{border-top:1px solid #E5E5E5}.lp-mini-row span{color:#9B2247;font-weight:800}.lp-mini-row strong{font-size:14px;color:#333}
        .lp-theme-cloud{display:grid;grid-template-columns:repeat(3,1fr);gap:17px}.lp-theme{display:flex;align-items:center;min-height:52px;border-radius:6px;border:1px solid currentColor;padding:12px 16px;text-transform:uppercase;font-size:13px;font-weight:800;letter-spacing:.06em;background:#F8F9FA;transition:transform .2s ease,box-shadow .2s ease}.lp-theme-0{color:#9B2247}.lp-theme-1{color:#1E5B4F}.lp-theme-2{color:#9B2247}.lp-note{margin-top:34px;background:#F8F9FA;border:1px solid #E5E5E5;padding:16px 20px;color:#666;font-size:15px}
        .lp-article-grid{display:grid;grid-template-columns:1fr;gap:18px}.lp-article-card{position:relative;min-height:196px;max-height:208px;overflow:hidden;border:1px solid #E5E5E5;border-left:8px solid #9B2247;background:#F8F9FA;padding:18px 24px 34px;transition:transform .2s ease,box-shadow .2s ease}.lp-article-card div{display:flex;align-items:baseline;gap:16px;min-width:0}.lp-article-card strong{font-family:'Fraunces';font-size:25px;color:#9B2247;white-space:nowrap}.lp-article-card span{font-size:12px;color:#666;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lp-article-card p{margin:10px 0 9px;font-size:15.5px;line-height:1.34;color:#333;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}.lp-article-card small{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:#9B2247;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lp-article-card em{position:absolute;right:22px;bottom:13px;z-index:1;font-style:normal;font-size:10px;text-transform:uppercase;letter-spacing:.1em;font-weight:900;color:#9B2247;background:#fff;border:1px solid rgba(155,34,71,.18);border-radius:999px;padding:6px 10px;box-shadow:0 6px 14px rgba(0,0,0,.07)}
        .lp-close-slide{background:#F7F7F5;overflow:hidden}.lp-close-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.24;filter:saturate(.85) contrast(.92)}.lp-close-overlay{position:absolute;inset:0;background:#fff}.lp-close-slide:after{content:'';position:absolute;right:0;top:0;bottom:0;width:25%;background:#8a1d40;z-index:1}.lp-close-panel{position:relative;z-index:2;padding:58px 68px;color:#2b2b2b;width:64%;max-width:780px}.lp-close-logos{display:inline-flex;align-items:center;gap:18px;background:#fff;padding:12px 18px;border:1px solid #E5E5E5;box-shadow:0 10px 24px rgba(0,0,0,.08);margin-bottom:52px}.lp-close-logos img{height:42px;width:auto}.lp-close-logos span{width:1px;height:38px;background:#98989A}.lp-close-panel h2{font-family:'Fraunces';font-size:38px;line-height:1.1;margin:16px 0 24px;color:#9B2247;text-shadow:none;max-width:700px}.lp-close-panel p{font-size:20px;line-height:1.42;color:#2b2b2b;max-width:660px}.lp-source-link{display:inline-flex;flex-direction:column;gap:4px;margin-top:34px;max-width:560px;padding:13px 16px;border:1px solid rgba(165,127,44,.38);border-left:4px solid #9B2247;border-radius:8px;background:rgba(255,255,255,.82);color:#7A1A38;text-decoration:none;box-shadow:0 8px 18px rgba(0,0,0,.06);transition:transform .2s ease,box-shadow .2s ease,background .2s ease}.lp-source-link:hover{transform:translateY(-2px);box-shadow:0 14px 28px rgba(0,0,0,.12);background:#fff}.lp-source-link span{font-size:11px;text-transform:uppercase;letter-spacing:.12em;font-weight:900;color:#9B2247}.lp-source-link strong{font-size:12.5px;line-height:1.35;color:#9B2247;word-break:break-word}.lp-source-link-muted{color:#9B2247;font-size:14px;font-weight:700;word-break:break-word}
        .lp-controls{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:10001;display:flex;align-items:center;gap:12px;background:rgba(30,30,30,.88);border:1px solid rgba(255,255,255,.14);box-shadow:0 12px 30px rgba(0,0,0,.35);backdrop-filter:blur(10px);padding:9px 14px;border-radius:999px;color:#fff;font-size:13px}
        .law-presentation-embed .lp-controls{position:absolute;bottom:14px;z-index:5}
        .law-presentation-embed #lp-close{display:none}
        .law-presentation-embed .lp-progress-track{position:absolute}
        .law-presentation-embed .lp-interaction-detail{position:absolute;right:18px;top:18px;max-height:calc(100% - 90px)}
        .lp-controls button{border:0;border-radius:999px;background:rgba(255,255,255,.1);color:#fff;padding:8px 13px;font-weight:800;cursor:pointer}.lp-controls button:hover:not(:disabled){background:var(--guinda-500,#9B2247)}.lp-controls button:disabled{opacity:1;background:transparent;color:rgba(255,255,255,.35);cursor:not-allowed}.lp-controls span{min-width:48px;text-align:center}
        .lp-progress-track{position:fixed;left:0;right:0;bottom:0;height:5px;background:rgba(255,255,255,.12);z-index:10002}.lp-progress-track div{height:100%;background:#e57a9a;width:0;transition:width .22s ease}
        .lp-interaction-detail{position:fixed;right:28px;top:28px;width:390px;max-height:calc(100vh - 120px);z-index:10003;background:rgba(255,255,255,.97);border:1px solid rgba(165,127,44,.35);border-left:5px solid #9B2247;box-shadow:0 18px 44px rgba(0,0,0,.28);border-radius:8px;padding:18px 20px;color:#2b2b2b;display:none;overflow:auto}.lp-interaction-detail.active{display:block}.lp-interaction-detail button{position:sticky;float:right;right:0;top:0;border:0;background:#fff;color:#9B2247;font-size:22px;cursor:pointer}.lp-interaction-detail strong{display:block;font-family:'Fraunces';font-size:20px;color:#9B2247;margin-bottom:8px;padding-right:28px}.lp-interaction-detail p{font-size:13px;line-height:1.55;color:#555;padding-right:8px;white-space:pre-line}
        .law-presentation-embed .lp-progress-track{position:absolute;z-index:6}
        .law-presentation-embed .lp-interaction-detail{position:absolute;right:18px;top:18px;max-height:calc(100% - 90px);z-index:7}
        .lp-cover .lp-eyebrow{color:#F2C97A;text-shadow:0 1px 6px rgba(0,0,0,.35)}
        .lp-cover-top p{font-weight:700;color:#7A1A38}
        .lp-summary-label{display:block;margin-bottom:10px;font-size:12px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#9B2247}
        .lp-kpis{align-content:start}
        .lp-article-card{min-height:214px;max-height:232px}.lp-article-card p{font-size:17px;line-height:1.42}.lp-article-card strong{font-size:27px}
        .lp-article-card em{background:#9B2247;color:#fff;border-color:#9B2247}
        .lp-theme{font-size:14px;text-transform:none;letter-spacing:0;font-weight:700}
        .law-presentation-embed{overflow:visible;margin-bottom:84px}
        .law-presentation-embed .lp-slide-container{overflow:hidden;border-radius:10px}
        .law-presentation-embed .lp-controls{bottom:-64px;background:#2b2326;max-width:calc(100% - 16px);overflow-x:auto;scrollbar-width:none}
        .lp-controls button{white-space:nowrap}
        .law-presentation-embed .lp-progress-track{bottom:0;border-radius:0 0 10px 10px;overflow:hidden}
        .lp-cover-top .lp-lockup{height:46px;width:auto}
        .lp-close-logos .lp-lockup{height:44px;width:auto}
        .lp-header img[src$="logo-mark.svg"]{height:40px}
        .lp-brand{font-size:19px}
        .lp-cover{background:#801c3b}
        .lp-cover-mark{position:absolute;right:80px;top:150px;width:330px;z-index:2;filter:drop-shadow(0 24px 50px rgba(0,0,0,.35))}
        .lp-cover-overlay{display:none}
        .lp-cover-body{padding:110px 470px 0 72px!important;max-width:none!important}
        .lp-cover h1{font-size:54px}
        .lp-cover-rule{width:360px;background:#d6b46a}
        .lp-close-slide{background:#fbf8f4}
        .lp-close-slide:after,.lp-close-overlay{display:none}
        .lp-close-mark{position:absolute;right:120px;top:50%;width:240px;transform:translateY(-50%);z-index:2;filter:drop-shadow(0 18px 40px rgba(0,0,0,.3))}
        .lp-shell{--acc:#9B2247;--acc-soft:#9B224714}
        .lp-accent-verde{--acc:#1E5B4F;--acc-soft:#1E5B4F14}
        .lp-accent-dorado{--acc:#9B2247;--acc-soft:#9B224717}
        .lp-accent-petroleo{--acc:#24607A;--acc-soft:#24607A14}
        .lp-header{border-bottom:3px solid var(--acc);background:#fff}
        .lp-brand{color:var(--acc)}.lp-brand:before{background:var(--acc)}
        .lp-title:before,.lp-title:after{color:var(--acc)}
        .lp-shell .lp-eyebrow{color:var(--acc)}
        .lp-footer{height:10px;background:#9b2247}
        .lp-summary-text{border-left-color:var(--acc)}
        .lp-kpi{border-top:4px solid #9B2247;border-radius:10px}.lp-kpi:nth-child(2){border-top-color:#1E5B4F}.lp-kpi:nth-child(2) strong{color:#1E5B4F}.lp-kpi:nth-child(3){border-top-color:#9B2247}.lp-kpi:nth-child(3) strong{color:#9B2247}
        .lp-info-strip div{border-radius:10px}.lp-info-strip div:nth-child(2){border-top-color:#1E5B4F}.lp-info-strip div:nth-child(3){border-top-color:#24607A}
        .lp-structure-kpi:nth-child(2){border-top-color:#1E5B4F}.lp-structure-kpi:nth-child(2) strong{color:#1E5B4F}.lp-structure-kpi:nth-child(3){border-top-color:#9B2247}.lp-structure-kpi:nth-child(3) strong{color:#9B2247}.lp-structure-kpi:nth-child(4){border-top-color:#24607A}.lp-structure-kpi:nth-child(4) strong{color:#24607A}
        .lp-mini-head{background:var(--acc)}
        .lp-article-card{border-radius:12px;border-left-color:var(--acc);background:#f8f9fa}.lp-article-card strong{color:var(--acc)}
        .lp-article-card+.lp-article-card{border-left-color:#9B2247}.lp-article-card+.lp-article-card strong{color:#8a6a22}
        .lp-article-card em{background:var(--acc);border-color:var(--acc)}
        .lp-theme{border-radius:999px;justify-content:center}.lp-theme-0{background:#9B224712}.lp-theme-1{background:#1E5B4F12}.lp-theme-2{background:#9B224714}
        .lp-treemap-layout{border-radius:14px}
        .lp-treemap-fallback{align-content:stretch}.lp-treemap-tile{height:auto;min-height:calc(var(--tile-size) * .72)}.lp-treemap-tile span{font-size:11px}
        .lp-content h2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
        .lp-summary-text{display:-webkit-box;-webkit-line-clamp:11;-webkit-box-orient:vertical;overflow:hidden}
        .lp-close-panel h2{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
        .lp-cover h1{display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}
        .lp-cover-official{margin:-8px 0 22px;max-width:640px;font-size:15px;line-height:1.45;color:rgba(255,255,255,.82);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
        #lp-print-host{display:none}
        @media print{
          html.lp-print-mode body>*:not(#lp-print-host){display:none!important}
          html.lp-print-mode #lp-print-host{display:block!important}
          #lp-print-host .lp-slide-container{position:static!important;transform:none!important;width:1333px!important;height:auto!important;box-shadow:none!important}
          #lp-print-host .lp-slide{display:block!important;position:relative!important;opacity:1!important;break-after:page;width:1333px;height:750px;overflow:hidden}
          #lp-print-host [data-animate]{animation:none!important;opacity:1!important;transform:none!important}
        }
        /* DeckProposal (sistema de diseño): portada marino con monograma de agua, antetítulo oro y título display. */
        .lp-cover{background:var(--navy-950,#0b1526)!important;color:#f2ede4}
        .lp-cover .lp-cover-overlay{display:none}
        .lp-cover .lp-cover-top{background:transparent!important;color:#f2ede4}
        .lp-cover .lp-cover-mark{opacity:.08}
        .lp-cover .lp-eyebrow{color:#e8cf8f!important;letter-spacing:.18em;font-family:var(--font-sans)}
        .lp-cover h1{font-family:var(--font-display)!important;font-weight:500!important;font-size:56px!important;line-height:1.05!important;letter-spacing:-.02em;color:#f2ede4!important}
        .lp-cover .lp-cover-rule{width:64px!important;height:3px!important;background:#d0a94e!important}
        .lp-cover .lp-cover-official,.lp-cover .lp-cover-meta,.lp-cover .lp-cover-date{color:#c9d1df!important}
        .lp-content h2,.lp-brand,.lp-title{font-family:var(--font-display)!important;font-weight:500!important}
        .lp-content h2{color:#12213a}
        .lp-footer,.lp-cover-footer{background:#9b2247!important}
        /* DeckBackCover: cierre, QR en tarjeta glass y sello con autor, día, fecha y hora. */
        .lp-backcover{box-sizing:border-box;background:var(--navy-950,#0b1526)!important;color:#f2ede4;display:grid!important;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:1fr auto;gap:24px 48px;padding:56px 72px 40px}
        .lp-backcover.lp-slide:not(.active){display:none!important}
        .lp-backcover .lp-close-mark{position:absolute;left:-70px;bottom:-90px;width:420px;opacity:.07;pointer-events:none}
        .lp-bc-main{position:relative;display:flex;flex-direction:column;justify-content:center;gap:18px}
        .lp-bc-brand{font:700 11px/1 var(--font-sans);letter-spacing:.18em;text-transform:uppercase;color:#e8cf8f}
        .lp-backcover h2{margin:0;font:500 56px/1.05 var(--font-display);letter-spacing:-.02em;color:#f2ede4}
        .lp-bc-rule{width:64px;height:3px;background:#d0a94e}
        .lp-bc-main p{margin:0;max-width:520px;font:400 16px/1.5 var(--font-sans);color:#c9d1df}
        .lp-bc-qr{position:relative;align-self:center;display:flex;flex-direction:column;align-items:center;gap:12px;padding:18px;border-radius:16px;background:rgba(242,237,228,.06);border:1px solid rgba(242,237,228,.14)}
        .lp-bc-qr span{font:500 12px/1 var(--font-mono);color:#e8cf8f}
        .lp-bc-qr small{max-width:184px;font:500 10px/14px var(--font-sans);color:#9aa6bc;text-align:center}
        .lp-bc-seal{position:relative;grid-column:1/-1;margin:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;padding-top:16px;border-top:1px solid rgba(242,237,228,.16)}
        .lp-bc-seal div{display:flex;flex-direction:column;gap:6px}
        /* DeckProposal: índice con numerales display guinda y folio en mono. */
        .lp-index{list-style:none;margin:8px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 48px;counter-reset:none}
        .lp-index li{display:grid;grid-template-columns:72px minmax(0,1fr) auto;align-items:baseline;gap:16px;padding:16px 0;border-bottom:1px solid #e6dccb}
        .lp-index-num{font:500 40px/1 var(--font-display);color:#9b2247}
        .lp-index-text{display:flex;flex-direction:column;gap:4px}
        .lp-index-text strong{font:500 22px/1.2 var(--font-display);color:#12213a}
        .lp-index-text small{font:400 15px/1.4 var(--font-sans);color:#5e6475}
        .lp-index-folio{font:600 13px/1 var(--font-mono);color:#5e6475}
        .lp-bc-seal dt{font:700 9.5px/1 var(--font-sans);letter-spacing:.16em;text-transform:uppercase;color:#9aa6bc}
        .lp-bc-seal dd{margin:0;font:500 14px/20px var(--font-mono);color:#f2ede4}
        @keyframes lpFadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
        @media (max-width:700px){.law-presentation-embed{min-height:0}.lp-controls{bottom:12px;gap:6px;padding:7px;max-width:96vw;overflow:auto}.lp-controls button{padding:7px 9px;font-size:11px}.lp-long{display:none}#lp-fullscreen{display:none}}
    `,document.head.appendChild(e)}function et(e,o,a){const t=e.addSlide();ee(t,{cover:!0}),a.cover&&t.addImage({data:a.cover,x:8.9,y:1.2,w:4.6,h:5.06,transparency:90}),te(t,a,.63,.5,!0),t.addText("MARCO LEGAL ENERGÉTICO",{x:.63,y:1.55,w:6.8,h:.3,fontFace:w,fontSize:11,bold:!0,color:p.oroClaro,charSpace:2}),t.addText(o.shortName,{x:.6,y:1.95,w:8.2,h:2.1,valign:"top",fontFace:T,fontSize:Le(o.shortName,8.2,2.1,54,18),color:"F2EDE4",margin:0}),o.officialTitle&&o.officialTitle!==o.shortName&&t.addText(xt(o.officialTitle,260),{x:.63,y:4.1,w:7.6,h:.8,valign:"top",fontFace:w,fontSize:11,color:p.bruma,margin:0}),t.addShape(F.rect,{x:.63,y:5,w:.9,h:.05,fill:{color:p.oro},line:{color:p.oro}}),t.addText([{text:o.typeLabel.toUpperCase(),options:{bold:!0}},...o.law.siglas?[{text:`  ·  ${o.law.siglas}`}]:[]],{x:.63,y:5.2,w:6.8,h:.35,fontFace:w,fontSize:12,color:"F2EDE4"}),t.addText([o.publishedLabel&&`Publicado el ${o.publishedLabel}`,o.reformLabel&&`Última reforma: ${o.reformLabel}`].filter(Boolean).join(`
`)||" ",{x:.63,y:5.6,w:5.8,h:.6,fontFace:w,fontSize:11,color:p.bruma,breakLine:!1})}function tt(e,o,a){const t=e.addSlide();U(t,a,"ÍNDICE"),H(t,"Contenido","Qué verás en esta presentación");const n=Ee(o,{treemap:!1}),r=Math.ceil(n.length/2);n.forEach((i,c)=>{const u=.82+Math.floor(c/r)*6.1,b=1.75+c%r*1.4;t.addText(String(c+1).padStart(2,"0"),{x:u,y:b,w:.9,h:.7,margin:0,fontFace:T,fontSize:30,color:p.guinda,valign:"top"}),t.addText(i.title,{x:u+1,y:b,w:4,h:.4,margin:0,fontFace:T,fontSize:17,color:p.navy,valign:"top"}),t.addText(i.note,{x:u+1,y:b+.42,w:4,h:.35,margin:0,fontFace:w,fontSize:11,color:p.muted,valign:"top"}),t.addText(String(i.slide).padStart(2,"0"),{x:u+5,y:b,w:.6,h:.35,margin:0,align:"right",fontFace:"IBM Plex Mono",fontSize:11,color:p.muted,valign:"top"}),t.addShape(F.rect,{x:u+1,y:b+.95,w:4.6,h:.01,fill:{color:p.grisClaro},line:{color:p.grisClaro}})})}function ot(e,o,a){const t=e.addSlide();U(t,a,"RESUMEN GENERAL"),H(t,o.law.siglas||o.typeLabel,o.shortName);const n=o.summary?`${o.summaryLabel?`${o.summaryLabel.toUpperCase()}
`:""}${o.summary}`:`Este instrumento todavía no tiene un resumen. Las siguientes láminas muestran su estructura y los ${o.noun.many} que conviene leer primero.`;t.addText(n,{x:.75,y:1.65,w:6.45,h:2.15,fontFace:w,fontSize:14,color:p.texto,breakLine:!1,fit:"shrink",valign:"mid"}),[{value:o.metrics.totalArticles,label:o.noun.Many.toUpperCase()},{value:o.metrics.chapters,label:"CAPÍTULOS"},{value:o.metrics.transitorios,label:"TRANSITORIOS"}].filter(i=>i.value>0).forEach((i,c)=>lt(t,7.75+c*1.65,1.65,1.42,1.38,i.value,i.label)),G(t,.75,4.25,"Tipo de instrumento",o.typeLabel),G(t,.75,4.82,"Publicación",o.publishedLabel||"Sin fecha registrada"),G(t,.75,5.39,"Última reforma",o.reformLabel||"Sin reformas registradas"),G(t,.75,5.96,"Fuente oficial",o.law.url_original?"Documento disponible en DOF / fuente original":"Sin URL original registrada"),t.addShape(F.rect,{x:7.75,y:3.55,w:4.6,h:2.35,fill:{color:"F8F9FA"},line:{color:p.grisClaro}}),t.addText("Puntos de revisión",{x:8.05,y:3.85,w:4,h:.28,fontFace:T,fontSize:17,bold:!0,color:p.guinda}),t.addText(`Esta presentación resume la estructura del instrumento y los ${o.noun.many} que conviene leer primero. No sustituye la consulta del texto oficial.`,{x:8.05,y:4.35,w:3.95,h:1.05,fontFace:w,fontSize:11,color:p.muted,fit:"shrink"})}function at(e,o,a){const t=e.addSlide();U(t,a,"ESTRUCTURA JURÍDICA"),H(t,"Estructura detectada","Distribución por niveles normativos");const n=o.levels.map(i=>({label:i.label,value:i.value,color:p[i.color]})),r=Math.max(...n.map(i=>i.value),1);n.forEach((i,c)=>{const f=1.65+c*.78;t.addText(i.label,{x:.85,y:f,w:1.35,h:.28,fontFace:w,fontSize:11,bold:!0,color:p.texto}),t.addShape(F.rect,{x:2.35,y:f+.04,w:4.85,h:.25,fill:{color:"F1F2F4"},line:{color:"F1F2F4"}}),t.addShape(F.rect,{x:2.35,y:f+.04,w:Math.max(.25,i.value/r*4.85),h:.25,fill:{color:i.color},line:{color:i.color}}),t.addText(String(i.value),{x:7.45,y:f-.03,w:.5,h:.3,fontFace:w,fontSize:11,bold:!0,color:i.color})}),t.addText("Primeros apartados registrados",{x:8.2,y:1.2,w:3.8,h:.3,fontFace:T,fontSize:17,bold:!0,color:p.guinda}),st(t,o.structureRows.slice(0,8),8.2,1.72,4.35,4.5)}function rt(e,o,a){const t=e.addSlide();U(t,a,"TEMAS PRINCIPALES"),H(t,"Temas","De qué se ocupa"),o.themeLabels.slice(0,18).forEach((r,i)=>{const c=i%3,f=Math.floor(i/3),u=.82+c*4.08,b=1.55+f*.72,x=[p.guinda,p.verde,p.dorado][c];t.addShape(F.roundRect,{x:u,y:b,w:3.55,h:.45,fill:{color:x,transparency:90},line:{color:x,transparency:25},radius:.08}),t.addText(String(r).toUpperCase(),{x:u+.18,y:b+.11,w:3.2,h:.18,fontFace:w,fontSize:8.5,bold:!0,color:x,charSpace:.55,fit:"shrink"})})}function nt(e,o,a){const t=re(o.keyArticles,2);t.forEach((n,r)=>{const i=e.addSlide();U(i,a,`${o.noun.Many.toUpperCase()} CLAVE`),H(i,`${o.noun.Many} clave · ${r+1} de ${t.length}`,"Lo que conviene leer primero"),n.forEach((c,f)=>ct(i,c,.82,1.45+f*2.65,11.7,2.15))})}function it(e,o,a){const t=e.addSlide();ee(t,{dark:!0}),a.cover&&t.addImage({data:a.cover,x:-.8,y:3.4,w:4.6,h:5.06,transparency:93}),te(t,a,.75,.55,!0),t.addText("BUSCADOR JURÍDICO · SECTOR ENERGÉTICO",{x:.8,y:1.75,w:7.5,h:.3,fontFace:w,fontSize:11,bold:!0,color:p.oroClaro,charSpace:2}),t.addText("Gracias.",{x:.78,y:2.15,w:7.5,h:.95,margin:0,fontFace:T,fontSize:46,color:"F2EDE4"}),t.addShape(F.rect,{x:.8,y:3.22,w:.9,h:.05,fill:{color:p.oro},line:{color:p.oro}}),t.addText(`${o.shortName}. Consulta siempre el texto oficial vigente para interpretación jurídica, reformas y disposiciones aplicables.`,{x:.8,y:3.45,w:7.4,h:.9,valign:"top",margin:0,fontFace:w,fontSize:14,color:p.bruma,fit:"shrink"}),t.addText(ge(o.law.url_original)||"Fuente oficial no registrada en el acervo",{x:.8,y:4.5,w:7.4,h:.38,fontFace:w,fontSize:10,color:p.oroClaro,fit:"shrink"}),a.qr&&(t.addShape(F.roundRect,{x:9.35,y:1.45,w:3.2,h:3.75,rectRadius:.12,fill:{color:"F2EDE4",transparency:94},line:{color:"F2EDE4",transparency:86}}),t.addImage({data:a.qr,x:9.65,y:1.7,w:2.6,h:2.6}),t.addText("buscador-juridico.com",{x:9.35,y:4.4,w:3.2,h:.3,align:"center",fontFace:"IBM Plex Mono",fontSize:10,color:p.oroClaro}),t.addText("Al escanear: liga al sitio y fecha de elaboración",{x:9.5,y:4.7,w:2.9,h:.4,align:"center",fontFace:w,fontSize:8,color:"9AA6BC"})),t.addShape(F.rect,{x:.8,y:5.95,w:N.w-1.6,h:.01,fill:{color:"3A4558"},line:{color:"3A4558"}});const n=K();[["DÍA",n.dia],["FECHA",n.fecha],["HORA",n.hora]].forEach(([r,i],c)=>{const f=.8+c*((N.w-1.6)/3);t.addText(r,{x:f,y:6.1,w:2.8,h:.25,margin:0,fontFace:w,fontSize:8,bold:!0,color:"9AA6BC",charSpace:1.6}),t.addText(i,{x:f,y:6.4,w:3.6,h:.4,margin:0,fontFace:"IBM Plex Mono",fontSize:12,color:"F2EDE4"})})}function U(e,o,a){ee(e),te(e,o,.42,.25),e.addText(a,{x:4.2,y:.36,w:5.1,h:.25,fontFace:w,fontSize:8.5,bold:!0,align:"center",color:p.guinda,charSpace:2}),e.addShape(F.rect,{x:0,y:7.34,w:8,h:.16,fill:{color:p.guinda},line:{color:p.guinda}}),e.addShape(F.rect,{x:8,y:7.34,w:5.333,h:.16,fill:{color:p.dorado},line:{color:p.dorado}})}function ee(e,o={}){const a=o.dark||o.cover?p.navy950:p.white;e.background={color:a},e.addShape(F.rect,{x:0,y:0,w:N.w,h:N.h,fill:{color:a},line:{color:a}}),e.addShape(F.rect,{x:0,y:0,w:N.w*.72,h:.07,fill:{color:p.guinda},line:{color:p.guinda}}),e.addShape(F.rect,{x:N.w*.72,y:0,w:N.w*.28,h:.07,fill:{color:p.oro},line:{color:p.oro}})}function te(e,o,a,t,n=!1){const r=n?o.logoLight:o.logo,i=.46;r&&e.addImage({data:r,x:a,y:t,w:i*Ne,h:i})}function H(e,o,a){e.addText(String(o||"").toUpperCase(),{x:.75,y:.9,w:4.2,h:.25,fontFace:w,fontSize:8,bold:!0,color:p.guinda,charSpace:1.8}),e.addText(a,{x:.75,y:1.12,w:11.4,h:.5,valign:"top",margin:0,fontFace:T,fontSize:Le(a,11.4,.5,25,11),bold:!0,color:p.texto})}function lt(e,o,a,t,n,r,i){e.addShape(F.rect,{x:o,y:a,w:t,h:n,fill:{color:"F8F9FA"},line:{color:p.grisClaro}}),e.addText(String(r),{x:o,y:a+.22,w:t,h:.45,fontFace:T,fontSize:25,bold:!0,align:"center",color:p.guinda}),e.addText(i,{x:o+.08,y:a+.88,w:t-.16,h:.25,fontFace:w,fontSize:7.5,bold:!0,align:"center",color:p.muted,charSpace:.8,fit:"shrink"})}function G(e,o,a,t,n){e.addText(t.toUpperCase(),{x:o,y:a,w:1.75,h:.22,fontFace:w,fontSize:7.5,bold:!0,color:p.guinda,charSpace:.8}),e.addText(n,{x:o+1.9,y:a-.02,w:4.8,h:.28,fontFace:w,fontSize:10,color:p.texto,fit:"shrink"})}function st(e,o,a,t,n,r){e.addShape(F.rect,{x:a,y:t,w:n,h:r,fill:{color:p.white},line:{color:p.grisClaro}}),e.addShape(F.rect,{x:a,y:t,w:n,h:.36,fill:{color:p.guinda},line:{color:p.guinda}}),e.addText("NIVEL",{x:a+.18,y:t+.1,w:.7,h:.15,fontFace:w,fontSize:7,bold:!0,color:p.white}),e.addText("APARTADO",{x:a+1,y:t+.1,w:n-1.2,h:.15,fontFace:w,fontSize:7,bold:!0,color:p.white}),(o.length?o:[{nivel:"N/D",nombre:"Sin estructura cargada"}]).slice(0,8).forEach((c,f)=>{const u=t+.47+f*.45;e.addText(c.nivel,{x:a+.18,y:u,w:.8,h:.22,fontFace:w,fontSize:7.2,bold:!0,color:p.dorado}),e.addText(c.nombre,{x:a+1,y:u-.02,w:n-1.2,h:.28,fontFace:w,fontSize:8.5,color:p.texto,fit:"shrink"})})}function ct(e,o,a,t,n,r){e.addShape(F.rect,{x:a,y:t,w:n,h:r,fill:{color:"F8F9FA"},line:{color:p.grisClaro}}),e.addShape(F.rect,{x:a,y:t,w:.12,h:r,fill:{color:p.guinda},line:{color:p.guinda}}),e.addText(o.articulo_label||"Artículo",{x:a+.35,y:t+.25,w:2.2,h:.33,fontFace:T,fontSize:17,bold:!0,color:p.guinda,fit:"shrink"}),e.addText(oe(o),{x:a+2.65,y:t+.31,w:n-3,h:.22,fontFace:w,fontSize:8.5,color:p.muted,fit:"shrink"}),e.addText(ae(o.cleanText,430),{x:a+.35,y:t+.78,w:n-.7,h:.95,fontFace:w,fontSize:11.2,color:p.texto,breakLine:!1,fit:"shrink"}),e.addText(o._keyReason||"Artículo seleccionado por relevancia normativa",{x:a+.35,y:t+1.78,w:n-.7,h:.22,fontFace:w,fontSize:8,bold:!0,color:p.dorado,charSpace:.45,fit:"shrink"})}function pt(e,o){if(o!=null&&o.length)return o.filter(t=>t.nombre).slice(0,12).map(t=>({nivel:bt(t.nivel),nombre:t.nombre}));const a=[];return q(e.map(t=>t.titulo_nombre).filter(Boolean)).forEach(t=>a.push({nivel:"TÍTULO",nombre:t})),q(e.map(t=>t.capitulo_nombre).filter(Boolean)).forEach(t=>a.push({nivel:"CAP.",nombre:t})),q(e.map(t=>t.seccion_nombre).filter(Boolean)).forEach(t=>a.push({nivel:"SECC.",nombre:t})),a.slice(0,12)}function dt(e){return e.filter(o=>o.articulo_label).slice(0,12).map(o=>({nivel:me(o).kind==="resolutivo"?"RES.":"APART.",nombre:o.articulo_label}))}function ue(e){return/pre[aá]mbulo|gu[ií]a|nota editorial/i.test(e.articulo_label||"")||["preambulo","guia","nota"].includes(e.tipo_articulo)}const ut=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];function fe(e){const o=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(e||""));return o?`${Number(o[3])} de ${ut[Number(o[2])-1]} de ${o[1]}`:""}function ft(e){return String(e||"").replace(/^Art[íi]culo\s+/i,"Art. ")}function mt(e,o=O(null)){const a=[{pattern:/\bobjeto\b|\bfinalidad\b/i,reason:"Define objeto o finalidad del instrumento",weight:80},{pattern:/\bsecretar[ií]a\b|\bSENER\b/i,reason:"Relaciona atribuciones de la Secretaría de Energía",weight:70},{pattern:/\bplaneaci[oó]n\b|\bprograma\b|\bestrategia\b/i,reason:"Contiene reglas de planeación o política energética",weight:65},{pattern:/\bpermiso\b|\bautorizaci[oó]n\b|\bsolicitud\b/i,reason:"Regula permisos, autorizaciones o trámites",weight:55},{pattern:/\bsanci[oó]n\b|\binfracci[oó]n\b|\bmultas?\b/i,reason:"Incluye régimen de cumplimiento o sanciones",weight:50},{pattern:/\btransitorio\b/i,reason:"Disposición transitoria relevante",weight:45}];return e.map((t,n)=>{let r=Math.max(0,30-n),i=`Primeros ${o.many} del instrumento`;for(const c of a)if(c.pattern.test(`${t.articulo_label||""} ${t.cleanText||""}`)){r+=c.weight,i=c.reason;break}return t.capitulo_nombre&&(r+=8),(t.cleanText||"").length>800&&(r+=6),{...t,_keyScore:r,_keyReason:i}}).sort((t,n)=>n._keyScore-t._keyScore).filter((t,n,r)=>r.findIndex(i=>i.articulo_label===t.articulo_label)===n)}async function gt(){const[e,o,a]=await Promise.all([Y(_e),Y(xe),Y(qe)]);return{logo:e,logoLight:o,cover:a}}async function Y(e){try{const o=await fetch(e);if(!o.ok)return null;const a=await o.blob();return await new Promise(t=>{const n=new FileReader;n.onload=()=>t(n.result),n.onerror=()=>t(null),n.readAsDataURL(a)})}catch{return null}}function ht(e){const o=(e.tipo||e.titulo||"").toLowerCase();return o.includes("reglamento")?"Reglamento":o.includes("acuerdo")?"Acuerdo":o.includes("decreto")?"Decreto":o.includes("nom")||o.includes("norma")?"Norma Oficial Mexicana":o.includes("manual")?"Manual / Lineamiento":o.includes("dacg")?"Disposición administrativa":o.includes("ley")?"Ley":"Instrumento jurídico"}function bt(e){const o=String(e||"Nivel").toUpperCase();return o==="CAPITULO"?"CAP.":o==="SECCION"?"SECC.":o}function X(e){return String(e||"").replace(/<[^>]+>/g," ").replace(/[#*_`|]/g," ").replace(/\s+/g," ").trim()}function oe(e){return[e.titulo_nombre,e.capitulo_nombre,e.seccion_nombre].filter(Boolean).join(" · ")||"Ubicación general del instrumento"}function ae(e,o){return e?e.length>o?`${e.slice(0,o).trim()}...`:e:"Sin texto disponible para este artículo."}function g(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function C(e){return g(e).replace(/`/g,"&#96;")}function Le(e,o,a,t=34,n=12,r=1.18){const i=String(e||"").length||1;for(let c=t;c>n;c-=1){const f=Math.max(1,Math.floor(o*72/(c*.55)));if(Math.ceil(i/f)*c*r<=a*72)return c}return n}const xt=(e,o)=>String(e||"").length>o?`${String(e).slice(0,o-1).trimEnd()}…`:String(e||"");function V(e){return String(e||"instrumento").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,70)||"instrumento"}function q(e){return[...new Set(e.map(o=>String(o||"").trim()).filter(Boolean))]}function re(e,o){const a=[];for(let t=0;t<e.length;t+=o)a.push(e.slice(t,t+o));return a.length?a:[[]]}export{Oe as generateLawPresentation,yt as openLawPresentationDeck,wt as renderLawPresentationEmbed};
