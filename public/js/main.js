import { fillIcons, icon } from './icons.js';
import { facilities } from './facilities.js';
import { insuranceOptions,coverageGuide } from './coverage.js';
import { norm } from './data.js';
import { initSession, account } from './account.js';
import { guide, routing, findSite, external, verification } from './guide.js?v=20261219';
import { visits, saveAppointment } from './visits.js?v=20261219';
import { report } from './report.js';
import { $, opt, esc, view, state } from './ui.js';
import { showDirectoryMap, releaseMap } from './maps.js';
import { photoMarkup, locationMarkup, bindPhotoFallback } from './site-media.js';

fillIcons();
bindPhotoFallback(document.body);
const ready=initSession().then(()=>true,()=>false);
const directory=$('#directory'), section=$('#centros'), query=$('#center-q'), home=$('#hero-q'), suggestions=$('#suggestions');
const filters={district:$('#filter-district'),type:$('#filter-type'),services:$('#filter-service'),modes:$('#filter-mode')};
const labels={district:'Todos los distritos',type:'Todos los tipos',services:'Todos los servicios',modes:'Todas las coberturas'};
const key='te-acompano:directorio';
let saved;
try { saved=JSON.parse(sessionStorage.getItem(key)); } catch {}
const selected=new Set(Array.isArray(saved?.ids)?saved.ids.filter(findSite).slice(0,3):[]);
query.value=typeof saved?.query==='string'?saved.query:'';
for(const [k,el] of Object.entries(filters)) {
    const values=(k==='modes'?insuranceOptions.filter(m=>m!=='No lo sé'):[...new Set(facilities.flatMap(c=>c[k]))]).sort((a,b)=>a.localeCompare(b,'es'));
    el.innerHTML=opt(values,saved?.[k],labels[k]);
    el.addEventListener('change',()=>renderDirectory());
}
const reading=$('#reading'), slider=$('#font-size'), theme=$('#theme');
const getPref=k=>{try{return localStorage.getItem(k)}catch{return null}}, putPref=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
function textSize(v){v=Math.max(100,Math.min(160,Number(v)||100));slider.value=v;document.documentElement.style.fontSize=v+'%';document.documentElement.dataset.largeText=String(v>110);$('#font-size-value').textContent=v+'%';putPref('ta:text-size',v);}
textSize(getPref('ta:text-size')||100);
reading.onclick=()=>{const panel=$('#reading-options');panel.hidden=!panel.hidden;reading.setAttribute('aria-expanded',String(!panel.hidden));};
slider.oninput=()=>textSize(slider.value);
function setTheme(t){document.documentElement.dataset.theme=t;theme.setAttribute('aria-pressed',String(t==='dark'));theme.textContent=t==='dark'?'Modo claro':'Modo oscuro';putPref('ta:theme',t);}
setTheme(getPref('ta:theme')==='dark'?'dark':'light');theme.onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
const expo=$('#expo-dialog');$('#open-expo').onclick=()=>expo.showModal();$('#close-expo').onclick=()=>expo.close();
const bento=$('#bento');
const groups=[['Hospital','Hospitales','Atención especializada y referencias.'],['Policlínico','Policlínicos','Servicios médicos ambulatorios.'],['Centro de salud','Centros de salud','Atención primaria y orientación.'],['Posta','Postas médicas','Atención local y preventiva.']];
bento.innerHTML=groups.map(([type,name,desc],i)=>'<button type="button" class="bento-card" data-bento-filter="'+i+'"><span class="tile">'+icon('center',24)+'</span><strong>'+name+'</strong><span class="bento-desc">'+desc+'</span><span class="bento-count">'+facilities.filter(c=>c.type===type).length+' sedes <span aria-hidden="true">→</span></span></button>').join('');
bento.onclick=e=>{const f=e.target.closest('[data-bento-filter]');if(f){Object.values(filters).forEach(x=>x.value='');query.value='';filters.type.value=groups[Number(f.dataset.bentoFilter)][0];openDirectory();}};
let mapMode=false, limit=8, lastFilter=null, lastMap=null, lastCompare=null;
const searchable=new Map(facilities.map(c=>[c.id,norm([c.name,c.district,c.type,...c.services].join(" "))]));
const chips=$('#insurance-chips');
chips.innerHTML=['',...insuranceOptions.filter(m=>m!=='No lo sé')].map(m=>'<button type="button" data-mode="'+esc(m)+'" aria-pressed="false">'+esc(m||'Todas las coberturas')+'</button>').join('');
chips.onclick=e=>{const b=e.target.closest('[data-mode]');if(b){filters.modes.value=b.dataset.mode;renderDirectory();}};
function switchMode(toMap){mapMode=toMap;$('#map-mode').setAttribute('aria-pressed',String(toMap));$('#list-mode').setAttribute('aria-pressed',String(!toMap));$('#directory-map').hidden=!toMap;directory.hidden=toMap;if(!toMap){releaseMap($('#map-canvas'));lastMap=null;}renderDirectory();}
$('#map-mode').onclick=()=>switchMode(true);$('#list-mode').onclick=()=>switchMode(false);
const matches=(c,value)=>searchable.get(c.id).includes(norm(value.trim())) &&
    Object.entries(filters).every(([k,el])=>!el.value || [c[k]].flat().includes(el.value));
const action=(c,name,title,style='text-btn')=>'<button class="'+style+'" data-action="'+name+'" data-center="'+esc(c.id)+'">'+title+'</button>';
function card(c,compact){
    const service=filters.services.value || c.services.find(s=>norm(s)===norm(query.value));
    const hours=c.serviceHours?.[service];
    return '<article class="center-card">'+photoMarkup(c,compact?'compare':'card')+'<span class="type-label">'+icon('center',18)+esc(c.type)+' · '+esc(c.district)+'</span><h3>'+esc(c.name)+'</h3>'+
        '<p>'+esc(c.address)+'</p><div class="tags">'+c.modes.map(m=>'<span class="tag">'+esc(m)+'</span>').join('')+'</div>'+
        (compact && service && !c.services.includes(service)?'<p class="notice">'+esc(service)+' no figura en esta ficha.</p>':'')+
        '<p class="meta">'+esc(c.services.join(' · '))+'</p><p class="hours"><strong>'+esc(hours?service:'Horario de referencia')+'</strong><br>'+esc(hours || c.hours || 'Por confirmar')+'</p>'+
        '<details><summary>Datos y fuentes</summary><p>'+esc(c.phone || 'Teléfono sin confirmar')+'</p><p>'+verification(c)+'</p>'+external(c.source,'Fuente de la sede')+locationMarkup(c)+'</details>'+
        '<div class="detail-links">'+action(c,'route','Cómo llegar')+action(c,'requirements','Ver requisitos')+'</div>'+
        (compact?'':action(c,'book','Preparar cita','btn outline'))+action(c,'compare',selected.has(c.id)?'Quitar de la comparación':'+ Comparar','pick')+'</article>';
}
function renderDirectory(force=false) {
    const hits=facilities.filter(c=>matches(c,query.value));
    const filter=Object.fromEntries(Object.entries(filters).map(([k,el])=>[k,el.value]));
    const signature=JSON.stringify([query.value,filter]);
    if(signature!==lastFilter){limit=8;lastFilter=signature;force=true;}
    chips.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===filters.modes.value)));
    try { sessionStorage.setItem(key,JSON.stringify({...filter,query:query.value,ids:[...selected]})); } catch {}
    $('#count').textContent=hits.length+' '+(hits.length===1?'establecimiento':'establecimientos');
    if(!mapMode && (force || directory.dataset.rendered!==signature || !directory.children.length)){
      directory.innerHTML=hits.slice(0,limit).map(c=>card(c,false)).join('') || '<div class="empty"><h3>Sin coincidencias documentadas</h3><p>Prueba otro nombre o cambia los filtros.</p><button class="text-btn" data-action="reset">Ver todas las sedes</button></div>';
      directory.dataset.rendered=signature;
    }
    $('#directory-more').hidden=mapMode||limit>=hits.length;
    $('#load-more').textContent='Ver más establecimientos ('+Math.max(0,hits.length-limit)+')';
    if(mapMode && lastMap!==signature){
      lastMap=signature;
      $('#map-list').innerHTML=hits.map(c=>'<article class="map-site"><strong>'+esc(c.name)+'</strong><p>'+esc(c.district)+' · '+esc(c.modes.join(', '))+'</p><p>'+esc(c.address)+'</p><div class="map-site-actions">'+action(c,'route','Cómo llegar')+action(c,'book','Preparar visita','btn outline')+'</div></article>').join('')||'<p>Sin coincidencias.</p>';
      showDirectoryMap($('#map-canvas'),hits,$('#map-status'));
    }
    const panel=$('#compare'), compareSignature=JSON.stringify([[...selected],signature]);
    if(lastCompare!==compareSignature){
      lastCompare=compareSignature;panel.hidden=!selected.size;
      panel.innerHTML=selected.size?'<div class="compare-heading"><h3 tabindex="-1">Comparar sedes <span>'+selected.size+' de 3</span></h3><button class="text-btn" data-action="clear-compare">Vaciar</button></div>'+(selected.size===1?'<p>Marca otra sede para ver las diferencias.</p>':'<div class="directory">'+[...selected].map(id=>card(findSite(id),true)).join('')+'</div>'):'';
    }
    for(const button of directory.querySelectorAll('.pick')){
        const active=selected.has(button.dataset.center);
        button.textContent=active?'Quitar de la comparación':'+ Comparar';
        button.disabled=selected.size===3 && !active;
        button.setAttribute('aria-pressed',String(active));
    }
}
$('#load-more').onclick=()=>{const hits=facilities.filter(c=>matches(c,query.value));const before=limit;limit+=8;directory.insertAdjacentHTML('beforeend',hits.slice(before,limit).map(c=>card(c,false)).join(''));renderDirectory();};
function hideSuggestions(){clearTimeout(timer);suggestions.replaceChildren();suggestions.hidden=true;}
function openDirectory(scroll=true) {
    section.hidden=false;renderDirectory();
    if(scroll) {section.scrollIntoView({block:'start'});section.focus({preventScroll:true});}
}
function reset() {query.value='';Object.values(filters).forEach(x=>x.value='');home.value='';homeInput();renderDirectory();}
function search(value) {
    Object.values(filters).forEach(x=>x.value="");
    hideSuggestions();home.value=value;query.value=value;$('#hero-search button').disabled=false;
    $('#search-status').textContent='Resultados de «'+value+'».';
    if(location.hash!=='#centros') history.pushState(null,'','#centros');
    openDirectory();
}
let timer;
function homeInput() {
    hideSuggestions();
    const v=home.value.trim(), status=$('#search-status');
    $('#hero-search button').disabled=!v;
    if(!v) {status.textContent='Busca por sede, distrito o especialidad.';return;}
    const all=facilities.filter(c=>searchable.get(c.id).includes(norm(v))),hits=all.slice(0,5);
    status.textContent=all.length?all.length+' coincidencias. Elige una sede o pulsa Buscar.':'Sin coincidencias. Prueba otra búsqueda.';
    suggestions.innerHTML=hits.map(c=>'<button type="button" data-suggestion="'+esc(c.id)+'"><strong>'+esc(c.name)+'</strong><small>'+esc(c.district)+'</small></button>').join('');
    suggestions.hidden=!hits.length;
}
home.addEventListener('input',homeInput);
$('#hero-search').onsubmit=e=>{e.preventDefault();const v=home.value.trim();if(v) search(v);else homeInput();};
suggestions.onclick=e=>{const b=e.target.closest('[data-suggestion]');if(b) search(findSite(b.dataset.suggestion).name);};
$('#hero-search').onkeydown=e=>{
    const buttons=[...suggestions.querySelectorAll('button')];
    if(e.key==='Escape') {hideSuggestions();home.focus();return;}
    if(!buttons.length || !['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();const next=buttons.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1);
    (buttons[next] || home).focus();
};
let filterTimer;query.addEventListener('input',()=>{clearTimeout(filterTimer);filterTimer=setTimeout(renderDirectory,90);});$('#clear').onclick=reset;
async function nearby() {
    view('Calcular desde mi ubicación','<p>Elige el establecimiento de destino. Podrás usar tu ubicación actual o escribir desde dónde sales.</p><div class="stack"><label>Establecimiento<select id="route-site">'+opt(facilities.map(c=>[c.id,c.name]),'','Elige una sede')+'</select></label><button id="choose-route" class="btn primary" data-do="next" disabled>Preparar ruta</button></div>',{change:()=>$('#choose-route').disabled=!$('#route-site').value,next:()=>routing(findSite($('#route-site').value))});
}
const nav=$('#nav'),menu=$('#menu');
function toggle(open){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Cerrar menú':'Abrir menú');menu.innerHTML=icon(open?'close':'menu');}
menu.onclick=()=>toggle(!nav.classList.contains('open'));
matchMedia('(max-width:1340px)').addEventListener('change',()=>toggle(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus();}});
nav.addEventListener('focusout',e=>{if(e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget!==menu)toggle(false);});
const local=async fn=>await ready?fn():view('Almacenamiento local inaccesible','<p>Permite que este navegador guarde datos del sitio para usar tu cuenta. El directorio y las guías siguen disponibles.</p>');
document.addEventListener('click',async e=>{
    const el=e.target.closest('[data-action],a[href^="#"]');
    if(!e.target.closest('#hero-search')) hideSuggestions();
    if(nav.classList.contains('open')&&!e.composedPath().includes(menu)) toggle(false);
    if(!el) return;
    if(el.getAttribute('href')==='#centros'){e.preventDefault();if(location.hash!=='#centros')history.pushState(null,'','#centros');openDirectory();return;}
    const c=findSite(el.dataset.center), f=c?{center:c.id,service:filters.services.value || c.services.find(s=>norm(s)===norm(query.value)),mode:filters.modes.value || (c.modes.length===1?c.modes[0]:'')}:{service:filters.services.value,mode:filters.modes.value};
    const save=f=>local(()=>saveAppointment(f));
    switch(el.dataset.action){
        case 'clear-compare':
            selected.clear();renderDirectory();section.focus();return;
        case 'compare': {
            const removing=selected.has(c.id);
            if(removing) selected.delete(c.id);
            else if(selected.size<3) selected.add(c.id);
            renderDirectory();
            const target=(!removing && selected.size>=2?$('#compare h3'):directory.querySelector('.pick[data-center="'+c.id+'"]')) || $('#compare h3') || section;
            target.focus();target.scrollIntoView({block:'nearest'});return;
        }
        case 'account': return local(()=>account(visits));
        case 'consult': return local(visits);
        case 'requirements': return guide('requirements',f,save);
        case 'book': return guide('book',f,save);
        case 'route': return routing(c);
        case 'locate': return nearby();
        case 'report': return report();
        case 'privacy': return view('Privacidad y datos','<p>El directorio es de consulta libre. En modo local, los perfiles y las visitas se guardan únicamente en este navegador; utiliza datos ficticios en pruebas. Cuando la sincronización está configurada, se guardan en tu cuenta. La ubicación se solicita solo cuando la eliges y la navegación externa usa su propia política de privacidad. No incluyas datos clínicos ni documentos en los reportes.</p>');
        case 'reset': return reset();
    }
});
function hash(){if(location.hash==='#centros')openDirectory();}
addEventListener('hashchange',hash);hash();renderDirectory();
const navLinks=[...nav.querySelectorAll('a')];
const sections=navLinks.map(a=>({a,s:$(a.hash)})).filter(x=>x.s);
const markCurrent=a=>navLinks.forEach(l=>{l.classList.toggle('current',l===a);if(l===a)l.setAttribute('aria-current','location');else l.removeAttribute('aria-current');});
if('IntersectionObserver' in window){
 const visible=new Set();
 const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting)visible.add(entry.target);else visible.delete(entry.target);}const current=sections.find(x=>visible.has(x.s));if(current)markCurrent(current.a);},{rootMargin:'-95px 0px -52% 0px'});
 sections.forEach(({s})=>observer.observe(s));
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const motion=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('revealed');motion.unobserve(entry.target);}}, {threshold:.12});
   document.querySelectorAll('.quick-grid,.bento-grid,.about-grid,.app-card,.faq,.contact-inner').forEach(el=>motion.observe(el));
 }
}
ready.then(ok=>{
    if(!ok || !state.user) return;
    const raw=sessionStorage.getItem('te-acompano:volver');
    if(!raw)return;
    sessionStorage.removeItem('te-acompano:volver');
    const next=JSON.parse(raw);
    if(next.action==='save' && findSite(next.selection?.center)) saveAppointment(next.selection);
    else if(next.action==='account') account(visits);
    else visits();
});
