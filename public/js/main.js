import { fillIcons, icon } from './icons.js?v=20270102-2';
import { facilities } from './facilities.js';
import { insuranceOptions,coverageGuide } from './coverage.js';
import { norm, distance } from './data.js';
import { initSession, account, access } from './account.js?v=20270102-2';
import { guide, routing, findSite, external, verification } from './guide.js?v=20270102-2';
import { visits, saveAppointment } from './visits.js?v=20270102-2';
import { report } from './report.js?v=20270102-2';
import { initFeedback, showFeedbackForm, scrollToFeedback } from './feedback.js?v=20270102-2';
import { $, opt, esc, view, state, enhanceControls, locate } from './ui.js?v=20270102-2';
import { normalizeText, queryMatches, siteTypeIcon } from './ux-model.js?v=20270102-2';
import { showDirectoryMap, releaseMap, focusDirectorySite } from './maps.js?v=20270102-2';
import { photoMarkup, locationMarkup, bindPhotoFallback, siteCoordinates } from './site-media.js';

fillIcons();
bindPhotoFallback(document.body);
const ready=initSession().then(()=>{showFeedbackForm();return true;},()=>false);
initFeedback();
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
    el.addEventListener('change',()=>scheduleDirectory());
}
enhanceControls(document.querySelector('.filters'));
const reading=$('#reading'), slider=$('#font-size'), theme=$('#theme'), preferences=$('#reading-options');
const getPref=k=>{try{return localStorage.getItem(k)}catch{return null}}, putPref=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
function textSize(v){v=Math.max(100,Math.min(160,Number(v)||100));slider.value=v;document.documentElement.style.fontSize=v+'%';document.documentElement.dataset.largeText=String(v>110);$('#font-size-value').textContent=v+'%';putPref('ta:text-size',v);updateHeaderSize();}
function updateHeaderSize(){document.documentElement.style.setProperty('--header-height',document.querySelector('header').getBoundingClientRect().height+'px');}
textSize(getPref('ta:text-size')||100);
if('ResizeObserver' in window)new ResizeObserver(updateHeaderSize).observe(document.querySelector('header'));
function togglePrefs(open){preferences.hidden=!open;reading.setAttribute('aria-expanded',String(open));if(open)$('#close-reading').focus();}
reading.onclick=()=>togglePrefs(preferences.hidden);
$('#close-reading').onclick=()=>{togglePrefs(false);reading.focus();};
$('#font-down').onclick=()=>textSize(Number(slider.value)-10);
$('#font-up').onclick=()=>textSize(Number(slider.value)+10);
$('#font-reset').onclick=()=>textSize(100);
slider.oninput=()=>textSize(slider.value);
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
let themeChoice=getPref('ta:theme')||'auto';
if(!['auto','dark','light'].includes(themeChoice))themeChoice='auto';
function setTheme(t){themeChoice=t;document.documentElement.dataset.theme=t==='auto'?(systemTheme.matches?'dark':'light'):t;for(const b of theme.querySelectorAll('[data-theme-choice]'))b.setAttribute('aria-pressed',String(b.dataset.themeChoice===t));putPref('ta:theme',t);}
setTheme(themeChoice);theme.onclick=e=>{const b=e.target.closest('[data-theme-choice]');if(b)setTheme(b.dataset.themeChoice);};
systemTheme.addEventListener('change',()=>{if(themeChoice==='auto')setTheme('auto');});
const reduce=$('#reduce-motion');reduce.checked=getPref('ta:reduced-motion')==='true';
function motion(){document.documentElement.dataset.reducedMotion=String(reduce.checked);putPref('ta:reduced-motion',reduce.checked);}
reduce.onchange=motion;motion();
document.addEventListener('click',e=>{if(!preferences.hidden&&!preferences.contains(e.target)&&!reading.contains(e.target))togglePrefs(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!preferences.hidden){togglePrefs(false);reading.focus();}});
$('#hero-center-count').textContent=facilities.length+' sedes';
const expo=$('#expo-dialog');$('#open-expo').onclick=()=>expo.showModal();$('#close-expo').onclick=()=>expo.close();expo.addEventListener('close',()=>document.dispatchEvent(new Event('ta:dialog-change')));
const bento=$('#bento');
const groups=[['Hospital','Hospitales','Atención especializada y referencias.'],['Policlínico','Policlínicos','Servicios médicos ambulatorios.'],['Centro de salud','Centros de salud','Atención primaria y orientación.'],['Posta','Postas médicas','Atención local y preventiva.']];if(facilities.some(c=>c.type==='Clínica'))groups.push(['Clínica','Clínicas','Servicios de atención privada.']);
bento.innerHTML=groups.map(([type,name,desc],i)=>'<button type="button" class="bento-card" data-bento-filter="'+i+'"><span class="tile">'+icon(siteTypeIcon(type),27)+'</span><strong>'+name+'</strong><span class="bento-desc">'+desc+'</span><span class="bento-count">'+facilities.filter(c=>c.type===type).length+' sedes <span aria-hidden="true">'+icon('arrow',20)+'</span></span></button>').join('');
bento.onclick=e=>{const f=e.target.closest('[data-bento-filter]');if(f){Object.values(filters).forEach(x=>x.value='');query.value='';filters.type.value=groups[Number(f.dataset.bentoFilter)][0];openDirectory();}};
let mapMode=false, limit=8, lastFilter=null, lastMap=null, lastCompare=null;
const searchable=new Map(facilities.map(c=>[c.id,normalizeText([c.name,c.district,c.type,c.address,...c.services,...c.modes].join(' '))]));
const favoritesKey='ta:favorite-sites';let favorites=new Set();try{favorites=new Set(JSON.parse(localStorage.getItem(favoritesKey)||'[]').filter(findSite));}catch{}
const chips=$('#insurance-chips');
chips.innerHTML=['',...insuranceOptions.filter(m=>m!=='No lo sé')].map(m=>'<button type="button" data-mode="'+esc(m)+'" aria-pressed="false">'+esc(m||'Todas las coberturas')+'</button>').join('');
chips.onclick=e=>{const b=e.target.closest('[data-mode]');if(b){filters.modes.value=b.dataset.mode;scheduleDirectory();}};
function switchMode(toMap){mapMode=toMap;$('#map-mode').setAttribute('aria-pressed',String(toMap));$('#list-mode').setAttribute('aria-pressed',String(!toMap));$('#directory-map').hidden=!toMap;directory.hidden=toMap;if(!toMap){releaseMap($('#map-canvas'));lastMap=null;}renderDirectory();}
$('#map-mode').onclick=()=>switchMode(true);$('#list-mode').onclick=()=>switchMode(false);
const matches=(c,value)=>queryMatches(searchable.get(c.id),value) &&
    Object.entries(filters).every(([k,el])=>!el.value || [c[k]].flat().includes(el.value));
const action=(c,name,title,style='text-btn')=>'<button class="'+style+'" data-action="'+name+'" data-center="'+esc(c.id)+'">'+title+'</button>';
function card(c,compact){
    const service=filters.services.value || c.services.find(s=>norm(s)===norm(query.value));
    const hours=c.serviceHours?.[service];
    return '<article class="center-card">'+photoMarkup(c,compact?'compare':'card')+'<span class="type-label">'+icon(siteTypeIcon(c.type),18)+esc(c.type)+' · '+esc(c.district)+'</span><h3>'+esc(c.name)+'</h3>'+
        '<p>'+esc(c.address)+'</p><div class="tags">'+c.modes.map(m=>'<span class="tag">'+esc(m)+'</span>').join('')+'</div>'+
        (compact && service && !c.services.includes(service)?'<p class="notice">'+esc(service)+' no figura en esta ficha.</p>':'')+
        '<p class="meta">'+esc(c.services.join(' · '))+'</p><p class="hours"><strong>'+esc(hours?service:'Horario de referencia')+'</strong><br>'+esc(hours || c.hours || 'Por confirmar')+'</p>'+
        '<details><summary>Datos y fuentes</summary><p>'+esc(c.phone || 'Teléfono sin confirmar')+'</p><p>'+verification(c)+'</p>'+external(c.source,'Fuente de la sede')+locationMarkup(c)+'</details>'+
        '<div class="detail-links">'+action(c,'route','Cómo llegar')+action(c,'requirements','Ver requisitos')+'</div>'+
        (compact?'':'<div class="card-main-actions">'+action(c,'book','Preparar cita','btn primary')+'<button class="icon-button favorite-button" aria-label="'+(favorites.has(c.id)?'Quitar de favoritos':'Guardar favorito')+'" aria-pressed="'+favorites.has(c.id)+'" title="Favorito" data-action="favorite" data-center="'+esc(c.id)+'">'+icon('star',22)+'</button></div>')+action(c,'compare',selected.has(c.id)?'Quitar de la comparación':'+ Comparar','pick')+'</article>';
}
function renderDirectory(force=false) {
    const hits=facilities.filter(c=>matches(c,query.value));
    for(const el of Object.values(filters))el.refreshPicker?.();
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
      $('#map-list').innerHTML=hits.map(c=>'<article class="map-site"><strong>'+esc(c.name)+'</strong><p>'+esc(c.district)+' · '+esc(c.modes.join(', '))+'</p><p>'+esc(c.address)+'</p><div class="map-site-actions">'+action(c,'map-focus','Ver en mapa')+action(c,'book','Preparar visita','btn outline')+'</div></article>').join('')||'<p>Sin coincidencias.</p>';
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
function hideSuggestions(){suggestions.replaceChildren();suggestions.hidden=true;home.setAttribute('aria-expanded','false');}
function openDirectory(scroll=true) {
    section.hidden=false;scheduleDirectory();markSection('#centros');
    if(scroll) {section.scrollIntoView({block:'start'});section.focus({preventScroll:true});}
}
function reset() {query.value='';Object.values(filters).forEach(x=>x.value='');home.value='';homeInput();scheduleDirectory();}
function search(value) {
    Object.values(filters).forEach(x=>x.value="");
    hideSuggestions();rememberSearch(value);home.value=value;query.value=value;$('#hero-search button').disabled=false;
    $('#search-status').textContent='Resultados de «'+value+'».';
    if(location.hash!=='#centros') history.pushState(null,'','#centros');
    navLock=Date.now()+750;openDirectory();setTimeout(scheduleNav,800);
}
const recentKey='ta:recent-searches';let recents=[];try{recents=JSON.parse(localStorage.getItem(recentKey)||'[]').filter(x=>typeof x==='string').slice(0,4);}catch{}
function rememberSearch(value){recents=[value,...recents.filter(v=>normalizeText(v)!==normalizeText(value))].slice(0,4);putPref(recentKey,JSON.stringify(recents));}
function highlight(text,q){const expr=normalizeText(q).split(/[^a-z0-9]+/).filter(w=>w.length>=2).join('|');if(!expr)return esc(text);return text.split(new RegExp('('+expr+')','gi')).map((part,i)=>i%2?'<mark>'+esc(part)+'</mark>':esc(part)).join('');}
function homeInput(){
 hideSuggestions();const v=home.value.trim(),status=$('#search-status');$('#hero-search button[type=submit]').disabled=!v;
 if(!v){status.textContent='Busca por sede, distrito o especialidad.';if(document.activeElement===home&&recents.length){suggestions.innerHTML='<p class="suggestion-heading">Búsquedas recientes</p>'+recents.map(r=>'<button type="button" data-recent="'+esc(r)+'"><span class="result-icon">'+icon('clock',19)+'</span><span class="result-text"><strong>'+esc(r)+'</strong></span></button>').join('');suggestions.hidden=false;home.setAttribute('aria-expanded','true');}return;}
 const all=facilities.filter(c=>queryMatches(searchable.get(c.id),v)),hits=all.slice(0,6);
 status.textContent=all.length?all.length+' coincidencias. Elige una sede o pulsa Buscar.':'Sin coincidencias. Prueba otra búsqueda.';
 suggestions.innerHTML=hits.length?'<p class="suggestion-heading">Establecimientos encontrados</p>'+hits.map(c=>'<button type="button" data-suggestion="'+esc(c.id)+'"><span class="result-icon">'+icon(siteTypeIcon(c.type),22)+'</span><span class="result-text"><strong>'+highlight(c.name,v)+'</strong><small>'+esc(c.district)+' · '+esc(c.type)+'</small></span></button>').join(''):'';
 suggestions.hidden=!hits.length;home.setAttribute('aria-expanded',String(hits.length>0));
}
home.setAttribute('aria-controls','suggestions');home.setAttribute('aria-expanded','false');home.addEventListener('focus',homeInput);
home.addEventListener('input',homeInput);
$('#hero-search').onsubmit=e=>{e.preventDefault();const v=home.value.trim();if(v) search(v);else homeInput();};
suggestions.onclick=e=>{const b=e.target.closest('[data-suggestion]');if(b) search(findSite(b.dataset.suggestion).name);else{const recent=e.target.closest('[data-recent]');if(recent)search(recent.dataset.recent);}};
$('#hero-search').onkeydown=e=>{
    const buttons=[...suggestions.querySelectorAll('button')];
    if(e.key==='Escape') {home.focus();hideSuggestions();return;}
    if(!buttons.length || !['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();const next=buttons.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1);
    (buttons[next] || home).focus();
};
let filterTimer;function scheduleDirectory(){clearTimeout(filterTimer);$('#count').textContent='Buscando establecimientos…';directory.setAttribute('aria-busy','true');filterTimer=setTimeout(()=>{renderDirectory();directory.removeAttribute('aria-busy');},250);}query.addEventListener('input',scheduleDirectory);$('#clear').onclick=reset;
async function nearby(){
 let origin=null;
 view('Encuentra atención cerca de ti','<p class="sub">Usa tu ubicación para ordenar las sedes documentadas por distancia en línea recta. También puedes elegir el destino manualmente.</p><div class="stack"><button type="button" class="btn primary" data-do="nearest">'+icon('near',20)+' Usar mi ubicación</button><p class="micro" id="nearby-status" role="status"></p><div id="nearby-list" class="stack"></div><label>Elegir establecimiento<select id="route-site">'+opt(facilities.map(c=>[c.id,c.name]),'','Elige una sede')+'</select></label><button id="choose-route" class="btn outline" data-do="next" disabled>Preparar ruta</button></div>',{
  change:()=>$('#choose-route').disabled=!$('#route-site').value,
  next:()=>routing(findSite($('#route-site').value),origin),
  nearest:async button=>{const status=$('#nearby-status'),list=$('#nearby-list');button.disabled=true;status.textContent='Solicitando tu ubicación…';try{origin=await locate();if(!status.isConnected)return;const ranked=facilities.map(c=>({c,p:siteCoordinates(c)})).filter(x=>x.p).map(({c,p})=>({c,km:distance(origin,[p[1],p[0]])})).sort((a,b)=>a.km-b.km).slice(0,5);status.textContent=ranked.length?'Sedes más cercanas en línea recta. No indica tiempo de viaje ni disponibilidad.':'No hay sedes con coordenadas documentadas.';list.innerHTML=ranked.map(({c,km})=>'<button type="button" class="list-button" data-do="near-route" data-center="'+esc(c.id)+'"><span><strong>'+esc(c.name)+'</strong><small>'+km.toFixed(1)+' km en línea recta · '+esc(c.district)+'</small></span>'+icon('arrow',18)+'</button>').join('');}catch(err){if(status.isConnected)status.textContent=err?.code===1?'Permiso de ubicación denegado. Elige una sede manualmente.':'No se pudo obtener tu ubicación. Elige una sede manualmente.';}finally{button.disabled=false;}},
  'near-route':button=>routing(findSite(button.dataset.center),origin)
 });
}
const nav=$('#nav'),menu=$('#menu');
function toggle(open){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Cerrar menú':'Abrir menú');menu.innerHTML=icon(open?'close':'menu');}
menu.onclick=()=>toggle(!nav.classList.contains('open'));
matchMedia('(max-width:1160px)').addEventListener('change',()=>toggle(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus();}});
nav.addEventListener('focusout',e=>{if(e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget!==menu)toggle(false);});
const local=async fn=>{try{if(await ready)return await fn();throw Error();}catch{view('Conexión no disponible','<p>No pudimos acceder a tu cuenta. Revisa tu conexión y vuelve a cargar la página. El directorio y las guías siguen disponibles.</p>');}};
document.addEventListener('click',async e=>{
    const el=e.target.closest('[data-action],a[href^="#"]');
    if(!e.target.closest('#hero-search')) hideSuggestions();
    if(nav.classList.contains('open')&&!e.composedPath().includes(menu)) toggle(false);
    if(!el) return;
    if(el.getAttribute('href')==='#centros'){e.preventDefault();if(location.hash!=='#centros')history.pushState(null,'','#centros');navLock=Date.now()+750;openDirectory();setTimeout(scheduleNav,800);return;}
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
        case 'favorite': {if(!c)return;const active=!favorites.has(c.id);active?favorites.add(c.id):favorites.delete(c.id);putPref(favoritesKey,JSON.stringify([...favorites]));el.setAttribute('aria-pressed',String(active));el.setAttribute('aria-label',active?'Quitar de favoritos':'Guardar favorito');$('#announcement').textContent=active?'Sede guardada en favoritos.':'Sede quitada de favoritos.';return;}
        case 'favorites':return view('Mis establecimientos favoritos','<p class="sub">Favoritos conservados en este navegador.</p><div class="stack">'+([...favorites].map(id=>{const site=findSite(id);return site?'<button type="button" class="list-button" data-action="route" data-center="'+esc(id)+'"><span><strong>'+esc(site.name)+'</strong><small>'+esc(site.district)+'</small></span>'+icon('arrow',20)+'</button>':'';}).join('')||'<p class="empty">Pulsa la estrella en cualquier sede del directorio.</p>')+'</div>');
        case 'account': return local(()=>account(visits));
        case 'feedback-login': return local(()=>access(scrollToFeedback,{action:'feedback'}));
        case 'consult': return local(visits);
        case 'requirements': return guide('requirements',f,save);
        case 'book': return guide('book',f,save);
        case 'map-focus':return focusDirectorySite($('#map-canvas'),c?.id);
        case 'route': return routing(c);
        case 'locate': return nearby();
        case 'report': return report();
        case 'privacy': return view('Privacidad y datos','<p>El directorio es de consulta libre. Tu perfil y recordatorios se guardan en Supabase con acceso limitado a tu cuenta. Los comentarios públicos muestran tu alias y tu opinión, no tu correo. La ubicación se solicita solo cuando la eliges. No incluyas datos clínicos ni documentos en comentarios o reportes.</p>');
        case 'reset': return reset();
    }
});
const navLinks=[...nav.querySelectorAll('a')],sections=navLinks.map(a=>({a,s:$(a.hash)})).filter(x=>x.s);
function markSection(hash){for(const {a} of sections){const active=a.hash===hash;a.classList.toggle('current',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}}
let navFrame=0,navLock=0;
function markScroll(){navFrame=0;if(Date.now()<navLock)return;const y=document.querySelector('header').getBoundingClientRect().bottom+45;let current=sections[0];for(const item of sections){if(item.s.getBoundingClientRect().top<=y)current=item;}if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-8)current=sections.at(-1);markSection(current.a.hash);}
function scheduleNav(){if(!navFrame)navFrame=requestAnimationFrame(markScroll);}
function hash(){const h=location.hash;if(sections.some(x=>x.a.hash===h)){navLock=Date.now()+750;markSection(h);if(h==='#centros')openDirectory();setTimeout(scheduleNav,800);}else scheduleNav();}
nav.addEventListener('click',e=>{const a=e.target.closest('a');if(a){navLock=Date.now()+750;markSection(a.hash);setTimeout(scheduleNav,800);}});
addEventListener('scroll',scheduleNav,{passive:true});addEventListener('resize',scheduleNav,{passive:true});addEventListener('hashchange',hash);hash();renderDirectory();
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const motion=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('revealed');motion.unobserve(entry.target);}},{threshold:.12});
 document.querySelectorAll('.quick-grid,.bento-grid,.about-grid,.app-card,.faq,.contact-inner').forEach(el=>motion.observe(el));
}
ready.then(ok=>{
    if(!ok || !state.user) return;
    const raw=sessionStorage.getItem('te-acompano:volver');
    if(!raw)return;
    sessionStorage.removeItem('te-acompano:volver');
    let next;try{next=JSON.parse(raw);}catch{return;}if(!next)return;
    if(next.action==='save' && findSite(next.selection?.center)) saveAppointment(next.selection);
    else if(next.action==='account') account(visits);
    else if(next.action==='feedback') scrollToFeedback();
    else visits();
});
