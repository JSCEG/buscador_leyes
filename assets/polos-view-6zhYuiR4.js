import{L as g}from"./leaflet-src-De2SSmXW.js";/* empty css                */import{N as ia,b as ra,n as na,s as U,c as ca}from"./map-common-D3fj8UOs.js";import{$ as da,a0 as C,a1 as L,a2 as K,a3 as pa,a4 as J,a5 as ua,a6 as fa,w as ma,z as X}from"./index-IpWHtfvp.js";import{t as ga}from"./tech-markers-CChKsjPV.js";import"./_commonjsHelpers-Cpj98o6Y.js";const Q=[[14.3,-118.4],[32.8,-86.6]],A=25,ba=11,ha=[{key:"electricidad",label:"Generación eléctrica",color:"#1E5B4F"},{key:"gas-natural",label:"Gas natural",color:"#2f6690"}],$a={declaratoria:"Declaratoria",convocatoria:"Convocatoria",fallo:"Fallo",cancelacion:"Cancelación",abrogacion:"Abrogación",otro:"Aviso"},l=c=>String(c??"").replace(/[&<>"']/g,p=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[p]),P=(c,p=0)=>Number(c).toLocaleString("es-MX",{maximumFractionDigits:p}),W=c=>{const p=c?new Date(`${c}T12:00:00`):null;return!p||Number.isNaN(p.getTime())?"":p.toLocaleDateString("es-MX",{day:"numeric",month:"long",year:"numeric"})};function va(c,p){const w=(c==null?void 0:c.figura)==="PODEBI"?"Polígono trazado con las coordenadas de la declaratoria":"Polígono de la cartografía de la Secretaría de Energía (julio de 2026)",h=Number(c==null?void 0:c.superficie_calculada_ha),s=Number(p.superficie_ha),i=h>0&&s>0&&Math.abs(h-s)/s>.1;return`${w}.${i?` El polígono suma ${P(h)} ha y la declaratoria indica ${P(s,2)} ha.`:""}`}const F='<div class="pl-sep" aria-hidden="true"><span></span><i></i><span></span></div>',ya=c=>{const p=String(c??"").match(/^([^:]{2,40}):\s([\s\S]*)$/);return p?`<b>${l(p[1])}:</b> ${l(p[2])}`:l(c)},Y=c=>/^https:\/\//i.test(c||"")?c:"";async function N(c,p){const w=await fetch(c,{signal:p,credentials:"same-origin"});if(!w.ok)throw new Error(`HTTP ${w.status}`);return w.json()}function Ma(c,{id:p=null,onRoute:w}){const h=new AbortController,s={data:null,features:new Map,selected:null,figura:"todas",estado:"",permits:{},nearLayer:null};let i=null,E,D=null;const y=new Map,$=a=>c.querySelector(a);c.innerHTML='<section class="pl-view" aria-busy="true"><div class="pl-loading"><i></i><i></i><i></i></div></section>',Promise.all([N("/polos/polos.json",h.signal),N("/polos/poligonos.geojson",h.signal).catch(()=>({features:[]}))]).then(([a,e])=>{s.data=a,(e.features||[]).forEach(t=>{var r;(r=t.properties)!=null&&r.id&&s.features.set(t.properties.id,t)}),aa(),p&&T(p,{route:!1})}).catch(a=>{a.name!=="AbortError"&&(c.innerHTML='<section class="pl-view"><p class="pl-error">No se pudo cargar la información de los polos. Intenta de nuevo en un momento.</p></section>')});function aa(){var f;const{data:a}=s,e=da(a.polos),t=Math.max(...Object.values(e.porFigura),1),r=e.porEstado,d=(a.definicion||"").indexOf(" La figura "),u=d>0?a.definicion.slice(0,d):a.definicion||"",n=d>0?a.definicion.slice(d+1):"";c.innerHTML=`
        <section class="pl-view">
            <header class="pl-head">
                <p class="pl-kicker">Plan México · Información oficial</p>
                <h1 class="pl-title">Polos de Desarrollo para el Bienestar</h1>
                <p class="pl-lead">Explora la ubicación, la superficie y las declaratorias de los polos en México.</p>
                <div class="pl-actions">
                    <button type="button" class="bu-btn bu-btn-primario" data-jump="pl-mapa" aria-controls="pl-mapa"><svg class="bu-i" aria-hidden="true" viewBox="0 0 24 24"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.6"/></svg>Ver mapa</button>
                    <button type="button" class="bu-btn bu-btn-contorno" data-jump="pl-estados" aria-controls="pl-estados">Por estado</button>
                    <p class="pl-cut">Corte al ${l(W(a.corte))}</p>
                </div>
                <details class="pl-about">
                    <summary>Definición y fundamento legal</summary>
                    <p class="pl-basis">${l(u)}</p>
                    ${n?`<p class="pl-basis">${l(n)}</p>`:""}
                    <p class="pl-cut">Fuente oficial · Diario Oficial de la Federación y sitios del Gobierno de México</p>
                </details>
            </header>

            <div class="pl-kpis">
                <div class="pl-kpi"><p class="pl-kpi-k">Vigentes</p><b>${e.total}</b><span>polos con declaratoria en el DOF</span>${e.abrogadas?`<small>${e.abrogadas} abrogada</small>`:""}</div>
                <div class="pl-kpi"><p class="pl-kpi-k">Territorio</p><b>${e.estados}</b><span>estados con al menos un polo</span></div>
                <div class="pl-kpi"><p class="pl-kpi-k">Superficie</p><b>${e.hectareas?P(e.hectareas):"—"}<em>ha</em></b><span>declaradas en el DOF</span>${e.conSuperficie<e.total?`<small>${e.conSuperficie} de ${e.total} polos con dato</small>`:""}</div>
                <div class="pl-kpi pl-kpi--bars">
                    <p class="pl-kpi-k">Por figura</p>
                    ${C.map(o=>`<div class="pl-bar"><span class="pl-bar-k">${o.clave}</span><span class="pl-bar-t"><i style="--w:${e.porFigura[o.clave]/t*100}%;--c:var(${o.token})"></i></span><b>${e.porFigura[o.clave]}</b></div>`).join("")}
                </div>
            </div>

            <h2 class="pl-h2">Tres figuras, tres autoridades</h2>
            <div class="pl-figuras">
                ${(a.figuras||[]).map(o=>{var m;return`
                <article class="pl-figura" style="--c:var(${((m=L[o.clave])==null?void 0:m.token)||"--brand"})">
                    <p class="pl-figura-k">${l(o.clave)} · ${e.porFigura[o.clave]??0} vigentes</p>
                    <h3>${l(o.nombre)}</h3>
                    <p>${l(o.descripcion)}</p>
                    <dl><dt>Declara</dt><dd>${l(o.autoridad)}</dd>${o.fundamento?`<dt>Fundamento</dt><dd>${l(o.fundamento)}</dd>`:""}</dl>
                </article>`}).join("")}
            </div>

            <h2 class="pl-h2" id="pl-mapa" tabindex="-1">Mapa de los polos</h2>
            <div class="pl-mapbox">
                <aside class="pl-side">
                    <div class="pl-filters">
                        <div class="pl-chips" role="group" aria-label="Figura">
                            <button type="button" data-figura="todas" aria-pressed="true" class="is-on">Todas</button>
                            ${C.map(o=>`<button type="button" data-figura="${o.clave}" aria-pressed="false" style="--c:var(${o.token})"><i></i>${o.clave}</button>`).join("")}
                        </div>
                        <label class="pl-sr" for="pl-estado">Estado</label>
                        <select id="pl-estado" class="pl-select"><option value="">Todos los estados</option>${r.map(([o,m])=>`<option value="${l(o)}">${l(o)} (${m})</option>`).join("")}</select>
                    </div>
                    <ol class="pl-list" data-list></ol>
                    <div class="pl-layers">
                        <p class="pl-mini">Capas de infraestructura</p>
                        ${ia.filter(o=>o.key!=="petroliferos").map(o=>`<label><input type="checkbox" data-network="${o.key}"> <span class="pl-swatch" style="--c:${o.swatch}"></span>${l(o.label)}</label>`).join("")}
                    </div>
                </aside>
                <div class="pl-mapcol">
                    <div class="pl-map" data-map role="region" aria-label="Mapa de polos de desarrollo"></div>
                    <p class="pl-legend">${C.map(o=>`<span class="pl-legend-pin">${K(o.clave)}${o.clave}</span>`).join("")}<span><i class="is-area"></i>Polígono del polo (al acercar)</span><span>Polo sin polígono: ubicación aproximada en su municipio</span></p>
                </div>
                <article class="pl-detail" data-detail hidden></article>
            </div>

            ${F}<h2 class="pl-h2" id="pl-estados" tabindex="-1">Polos por estado</h2>
            <ol class="pl-estados">
                ${r.map(([o,m])=>`<li><button type="button" data-estado="${l(o)}"><span>${l(o)}</span><span class="pl-bar-t"><i style="--w:${m/r[0][1]*100}%"></i></span><b>${m}</b></button></li>`).join("")}
            </ol>

            ${(f=a.incentivos)!=null&&f.length?`${F}<h2 class="pl-h2">Qué ofrece un polo</h2><ul class="pl-bullets">${a.incentivos.map(o=>`<li>${ya(o)}</li>`).join("")}</ul>`:""}


            ${F}<h2 class="pl-h2">Fuentes oficiales</h2>
            <ul class="pl-bullets pl-fuentes">${(a.fuentes||[]).map(o=>Y(o.url)?`<li><a class="pl-link pl-link--external" href="${l(o.url)}" rel="noopener">${l(o.titulo)}</a></li>`:`<li>${l(o.titulo)}</li>`).join("")}</ul>
        </section>`,S(),ea(),oa()}function z(){return s.data.polos.filter(a=>(s.figura==="todas"||a.figura===s.figura)&&(!s.estado||a.estado===s.estado))}function S(){j();const a=z().sort((e,t)=>(e.estatus==="abrogada")-(t.estatus==="abrogada")||e.estado.localeCompare(t.estado,"es")||e.nombre.localeCompare(t.nombre,"es"));$("[data-list]").innerHTML=a.map(e=>{var t;return`
            <li><button type="button" data-polo="${l(e.id)}" class="${e.id===s.selected?"is-on":""} ${e.estatus==="abrogada"?"is-off":""}" style="--c:${(t=L[e.figura])==null?void 0:t.color}">
                <i></i><span><b>${l(e.nombre)}</b><small>${l(e.figura)} · ${l(e.estado)}${e.estatus==="abrogada"?" · abrogada":""}</small></span>
            </button></li>`}).join("")||'<li class="pl-empty">Sin polos con este filtro.</li>';for(const e of c.querySelectorAll("[data-list] [data-polo]")){const t=e.dataset.polo;e.setAttribute("aria-pressed",String(t===s.selected)),e.addEventListener("pointerenter",r=>{r.pointerType==="mouse"&&G(t)}),e.addEventListener("pointerleave",()=>j(t)),e.addEventListener("focus",()=>{e.matches(":focus-visible")&&G(t)}),e.addEventListener("blur",()=>j(t))}}let O=null;function G(a){var t;j();const e=(t=y.get(a))==null?void 0:t.pin;e!=null&&e.getElement()&&(O=a,e.getElement().classList.add("pl-preview"),e.openTooltip())}function j(a=O){var t,r;if(!a||O!==a)return;const e=(t=y.get(a))==null?void 0:t.pin;(r=e==null?void 0:e.getElement())==null||r.classList.remove("pl-preview"),e==null||e.closeTooltip(),O=null}function ea(){i=g.map($("[data-map]"),{zoomControl:!0,attributionControl:!0,minZoom:3,zoomSnap:.25}).fitBounds(Q),typeof ResizeObserver=="function"&&(E=new ResizeObserver(()=>i==null?void 0:i.invalidateSize({pan:!1})),E.observe($("[data-map]"))),ra(g,i)("mapa"),D=na(g,i),i.createPane("polos").style.zIndex=420,i.createPane("estado").style.zIndex=360,s.data.polos.forEach(a=>{var f;const e=((f=L[a.figura])==null?void 0:f.color)||L.PODEBI.color,t=s.features.get(a.id),r=pa(a,t);if(!r)return;const d=g.featureGroup(),u=t?g.geoJSON(t,{pane:"polos",style:{color:e,weight:2,fillColor:e,fillOpacity:.22}}).bindTooltip(`${l(a.nombre)} · polígono de la declaratoria`,{sticky:!0}).on("click",()=>T(a.id)):null,n=g.marker(r.latlng,{icon:H(a,!1),riseOnHover:!0,keyboard:!0,title:a.nombre,alt:`${a.nombre}, ${a.figura}`}).bindTooltip(`${l(a.nombre)} · ${l(a.figura)}`,{direction:"top",offset:[0,-40]}).addTo(d);d.on("click",()=>T(a.id)),d.addTo(i),y.set(a.id,{group:d,pin:n,area:u,where:r,feature:t,polo:a})}),i.on("zoomend",V),setTimeout(()=>i==null?void 0:i.invalidateSize(),50)}function H(a,e){return g.divIcon({className:"pl-pin",html:K(a.figura,{abrogada:a.estatus==="abrogada",selected:e}),iconSize:[36,46],iconAnchor:[18,42],tooltipAnchor:[0,0]})}function I(a){y.forEach((e,t)=>{e.pin.setIcon(H(e.polo,t===a)),e.pin.setZIndexOffset(t===a?1e3:0)})}function V(){if(!i)return;const a=i.getZoom()>=ba;y.forEach(e=>{e.area&&(a&&i.hasLayer(e.group)?e.area.addTo(i):i.removeLayer(e.area))})}const R=a=>a.area?a.area.getBounds():a.group.getBounds();function B(){const a=new Set(z().map(t=>t.id));y.forEach((t,r)=>{a.has(r)?t.group.addTo(i):i.removeLayer(t.group)}),V(),S();const e=g.latLngBounds([]);a.forEach(t=>{const r=y.get(t);r&&e.extend(R(r))}),s.estado?ta(e):(Z(),e.isValid()&&s.figura!=="todas"?i.fitBounds(e.pad(.3),{maxZoom:10}):i.fitBounds(Q))}function Z(){s.stateLayer&&(i==null||i.removeLayer(s.stateLayer),s.stateLayer=null)}async function ta(a){const e=s.estado;a.isValid()&&i.fitBounds(a.pad(.3),{maxZoom:10});try{s.statesGeo||(s.statesGeo=N("/api/mapa/estados",h.signal));const t=await s.statesGeo;if(!i||s.estado!==e)return;const r=(t.features||[]).find(u=>{var n;return U((n=u.properties)==null?void 0:n.NOMGEO)===U(e)});if(Z(),!r)return;const d=ca("--brand","#9b2247");s.stateLayer=g.geoJSON(r,{pane:"estado",interactive:!1,style:{color:d,weight:2.5,fillColor:d,fillOpacity:.07}}).addTo(i),i.fitBounds(s.stateLayer.getBounds().pad(.05))}catch(t){t.name!=="AbortError"&&(s.statesGeo=null)}}function _(a){a.focus({preventScroll:!0}),a.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"})}function oa(){c.addEventListener("click",a=>{const e=a.target.closest("[data-jump]");if(e){_($("#"+e.dataset.jump));return}const t=a.target.closest("[data-figura]");if(t){s.figura=t.dataset.figura,c.querySelectorAll("[data-figura]").forEach(u=>{u.classList.toggle("is-on",u===t),u.setAttribute("aria-pressed",String(u===t))}),B();return}const r=a.target.closest("[data-estado]");if(r){s.estado=r.dataset.estado,$("#pl-estado").value=s.estado,B(),_($("#pl-mapa"));return}const d=a.target.closest("[data-polo]");if(d){T(d.dataset.polo);return}if(a.target.closest("[data-close]")){sa();return}a.target.closest("[data-near]")&&la()},{signal:h.signal}),$("#pl-estado").addEventListener("change",a=>{s.estado=a.target.value,B()}),c.querySelectorAll("[data-network]").forEach(a=>a.addEventListener("change",()=>{a.disabled=!0,D.toggle(a.dataset.network,a.checked,h.signal).catch(()=>{a.checked=!1}).finally(()=>{a.disabled=!1})}))}function sa(){s.selected=null,I(null),x(),$("[data-detail]").hidden=!0,S(),w(J(null))}function T(a,{route:e=!0}={}){var o,m,k,b,M,q;const t=(o=s.data)==null?void 0:o.polos.find(v=>v.id===a);if(!t)return;s.selected=a,I(a),x(),e&&w(J(a)),S();const r=y.get(a),d=window.matchMedia("(max-width: 900px)").matches?[0,0]:[380,0];r&&i.fitBounds(R(r).pad(r.area?.4:0),{maxZoom:r.area?15:10,paddingBottomRight:d});const u=$("[data-detail]");u.hidden=!1,u.style.setProperty("--c",(m=L[t.figura])==null?void 0:m.color);const n=(k=s.data.figuras)==null?void 0:k.find(v=>v.clave===t.figura),f=(b=r==null?void 0:r.feature)==null?void 0:b.properties;u.innerHTML=`
            <button type="button" class="pl-x" data-close aria-label="Cerrar ficha">×</button>
            <p class="pl-figura-k">${l(t.figura)}${t.estatus==="abrogada"?' · <span class="pl-off">declaratoria abrogada</span>':""}</p>
            <h3>${l(t.nombre)}</h3>
            <p class="pl-where">${l((t.municipios||[]).join(", "))}${(M=t.municipios)!=null&&M.length?", ":""}${l(t.estado)}</p>
            <dl class="pl-dl">
                ${n?`<dt>Declara</dt><dd>${l(n.autoridad)}</dd>`:""}
                ${t.superficie_ha?`<dt>Superficie</dt><dd>${P(t.superficie_ha,2)} ha</dd>`:""}
                ${(q=t.vocaciones)!=null&&q.length?`<dt>Vocaciones</dt><dd>${t.vocaciones.map(l).join(" · ")}</dd>`:""}
                <dt>Ubicación</dt><dd>${r!=null&&r.feature?va(f,t):"Aproximada, centro del municipio"}</dd>
            </dl>
            <h4>Trazabilidad oficial</h4>
            <ol class="pl-hitos">${ua(t).map(v=>`
                <li><time>${l(W(v.fecha))}</time><b>${l($a[v.tipo]||"Aviso")}</b><span>${Y(v.url)?`<a href="${l(v.url)}" rel="noopener">${l(v.titulo)}</a>`:l(v.titulo)}</span></li>`).join("")||'<li class="pl-empty">Sin publicaciones registradas.</li>'}</ol>
            <h4>Qué hay cerca <small>(${A} km)</small></h4>
            <div data-near-box><button type="button" class="pl-btn" data-near>Ver permisos de energía cercanos</button></div>`,u.scrollTop=0,window.matchMedia("(max-width: 900px)").matches&&u.scrollIntoView({behavior:"smooth",block:"start"})}function x(){s.nearLayer&&(i==null||i.removeLayer(s.nearLayer),s.nearLayer=null)}async function la(){var r;const a=s.selected,e=(r=y.get(a))==null?void 0:r.where,t=$("[data-near-box]");if(!(!e||!t)){t.innerHTML='<p class="pl-mini">Buscando permisos de la CNE alrededor del polo…</p>';try{const d=await Promise.all(ha.map(async n=>{var o,m;(o=s.permits)[m=n.key]||(o[m]=N(`/api/mapa/capa?tipo=${n.key}`,h.signal).then(k=>k.features||[]));const f=await s.permits[n.key];return{m:n,near:fa(f.filter(k=>{var b;return((b=k.properties)==null?void 0:b.vigente)!==!1}),e.latlng,A)}}));if(s.selected!==a)return;x(),s.nearLayer=g.layerGroup().addTo(i),d.forEach(({m:n,near:f})=>f.forEach(({feature:o})=>{const[m,k]=o.geometry.coordinates,b=o.properties,M=n.key==="electricidad"?ma(n.key,b).tech:"";(M?g.marker([k,m],{icon:g.divIcon({className:"pl-pin",html:ga(M,{variant:"dot",size:20}),iconSize:[28,28],iconAnchor:[14,14]})}):g.circleMarker([k,m],{radius:6,color:"#fff",weight:1.5,fillColor:n.color,fillOpacity:.95})).bindPopup(`<strong>${l(b.nombre)}</strong><br><small>${l(b.numeroPermiso)} · ${l(b.tecnologia||b.tipoPermiso||n.label)}</small><br><a href="${X({permit:b.numeroPermiso})}">Ficha del permiso</a>`).addTo(s.nearLayer)})),g.circle(e.latlng,{radius:A*1e3,color:L.PODEBI.color,weight:1,dashArray:"4 4",fill:!1,interactive:!1}).addTo(s.nearLayer);const u=d.flatMap(({m:n,near:f})=>f.map(o=>({...o,m:n}))).sort((n,f)=>n.km-f.km);t.innerHTML=`
                <ul class="pl-near-counts">${d.map(({m:n,near:f})=>`<li style="--c:${n.color}"><b>${f.length}</b> ${l(n.label.toLowerCase())}</li>`).join("")}</ul>
                ${u.length?`<ol class="pl-near">${u.slice(0,8).map(({feature:n,km:f,m:o})=>`<li style="--c:${o.color}"><a href="${X({permit:n.properties.numeroPermiso})}">${l(n.properties.nombre)}</a><small>${P(f,1)} km · ${l(n.properties.tecnologia||o.label)}</small></li>`).join("")}</ol>`:'<p class="pl-mini">No hay permisos vigentes de generación eléctrica ni de gas natural en este radio.</p>'}
                <p class="pl-mini">Permisos vigentes del registro público de la CNE con ubicación conocida.</p>`,i.fitBounds(g.latLng(e.latlng).toBounds(A*2200))}catch(d){d.name!=="AbortError"&&(t.innerHTML='<p class="pl-mini">No se pudieron consultar los permisos cercanos. <button type="button" class="pl-link" data-near>Reintentar</button></p>')}}}return{show(a){if(!s.data){p=a;return}a?T(a,{route:!1}):s.selected&&(s.selected=null,I(null),x(),$("[data-detail]").hidden=!0,S())},destroy(){h.abort(),E==null||E.disconnect(),i==null||i.remove(),i=null}}}export{Ma as renderPolosView};
