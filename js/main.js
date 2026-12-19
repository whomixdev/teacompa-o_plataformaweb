import { fillIcons, icon } from './icons.js';
import { facilities } from './facilities.js';
import { norm } from './data.js';
import { initSession, account } from './account.js';
import { guide, routing, findSite, external, verification } from './guide.js?v=20261219';
import { visits, saveAppointment } from './visits.js?v=20261219';
import { report } from './report.js';
import { $, opt, esc, view, state } from './ui.js';

fillIcons();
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
    const values=[...new Set(facilities.flatMap(c=>c[k]))].sort((a,b)=>a.localeCompare(b,'es'));
    el.innerHTML=opt(values,saved?.[k],labels[k]);
    el.addEventListener('change',renderDirectory);
}
const reading=$('#reading');
function enlarge(on) {
    document.documentElement.classList.toggle('large',on);
    reading.setAttribute('aria-pressed',String(on));
    reading.textContent=on?'A− Texto normal':'A+ Ampliar texto';
    try { localStorage.setItem('ta:large',String(on)); } catch {}
}
try { enlarge(localStorage.getItem('ta:large')==='true'); } catch {}
reading.onclick=()=>enlarge(!document.documentElement.classList.contains('large'));
const matches=(c,value)=>norm([c.name,c.district,c.type,...c.services].join(' ')).includes(norm(value.trim())) &&
    Object.entries(filters).every(([k,el])=>!el.value || [c[k]].flat().includes(el.value));
const action=(c,name,title,style='text-btn')=>'<button class="'+style+'" data-action="'+name+'" data-center="'+esc(c.id)+'">'+title+'</button>';
function card(c,compact){
    const service=filters.services.value || c.services.find(s=>norm(s)===norm(query.value));
    const hours=c.serviceHours?.[service];
    return '<article class="center-card"><span class="type-label">'+icon('center',18)+esc(c.type)+' · '+esc(c.district)+'</span><h3>'+esc(c.name)+'</h3>'+
        '<p>'+esc(c.address)+'</p><div class="tags">'+c.modes.map(m=>'<span class="tag">'+esc(m)+'</span>').join('')+'</div>'+
        (compact && service && !c.services.includes(service)?'<p class="notice">'+esc(service)+' no figura en esta ficha.</p>':'')+
        '<p class="meta">'+esc(c.services.join(' · '))+'</p><p class="hours"><strong>'+esc(hours?service:'Horario de referencia')+'</strong><br>'+esc(hours || c.hours || 'Por confirmar')+'</p>'+
        '<details><summary>Datos y fuentes</summary><p>'+esc(c.phone || 'Teléfono sin confirmar')+'</p><p>'+verification(c)+'</p>'+external(c.source,'Fuente de la sede')+'</details>'+
        '<div class="detail-links">'+action(c,'route','Cómo llegar')+action(c,'requirements','Ver requisitos')+'</div>'+
        (compact?'':action(c,'book','Preparar cita','btn outline'))+action(c,'compare',selected.has(c.id)?'Quitar de la comparación':'+ Comparar','pick')+'</article>';
}
function renderDirectory() {
    const hits=facilities.filter(c=>matches(c,query.value));
    const state=Object.fromEntries(Object.entries(filters).map(([k,el])=>[k,el.value]));
    try { sessionStorage.setItem(key,JSON.stringify({...state,query:query.value,ids:[...selected]})); } catch {}
    $('#count').textContent=hits.length+' '+(hits.length===1?'establecimiento':'establecimientos');
    directory.innerHTML=hits.map(c=>card(c,false)).join('') || '<div class="empty"><h3>Sin coincidencias</h3><p>Prueba otro nombre o cambia los filtros.</p><button class="text-btn" data-action="reset">Ver todas las sedes</button></div>';
    const panel=$('#compare');
    panel.hidden=!selected.size;
    panel.innerHTML=selected.size?'<h3 tabindex="-1">Comparar sedes · '+selected.size+' de 3</h3>'+(selected.size===1?'<p>Marca otra sede para ver las diferencias.</p>':'<div class="directory">'+[...selected].map(id=>card(findSite(id),true)).join('')+'</div>')+
        '<button class="text-btn" data-action="clear-compare">Vaciar comparación</button>':'';
    for(const button of directory.querySelectorAll('.pick')){
        button.disabled=selected.size===3 && !selected.has(button.dataset.center);
        button.setAttribute('aria-pressed',String(selected.has(button.dataset.center)));
    }
}
function hideSuggestions(){clearTimeout(timer);suggestions.replaceChildren();suggestions.hidden=true;}
function openDirectory(scroll=true) {
    section.hidden=false;renderDirectory();
    if(scroll) {section.scrollIntoView({block:'start'});section.focus({preventScroll:true});}
}
function reset() {query.value='';Object.values(filters).forEach(x=>x.value='');home.value='';homeInput();renderDirectory();}
function search(value) {
    hideSuggestions();home.value=value;query.value=value;$('#hero-search button').disabled=false;
    $('#search-status').textContent='Resultados de «'+value+'».';
    if(location.hash!=='#centros') location.hash='centros';
    openDirectory();
}
let timer;
function homeInput() {
    hideSuggestions();
    const v=home.value.trim(), status=$('#search-status');
    $('#hero-search button').disabled=!v;
    if(!v) {status.textContent='Busca por sede, distrito o especialidad.';return;}
    status.innerHTML='<span class="spinner" aria-hidden="true"></span> Buscando…';
    timer=setTimeout(()=>{
        const all=facilities.filter(c=>matches(c,v)),hits=all.slice(0,5);
        status.textContent=all.length?all.length+' coincidencias. Elige una sede o pulsa Buscar.':'Sin coincidencias. Revisa los filtros del directorio o prueba otra búsqueda.';
        suggestions.innerHTML=hits.map(c=>'<button type="button" data-suggestion="'+esc(c.id)+'"><strong>'+esc(c.name)+'</strong><small>'+esc(c.district)+'</small></button>').join('');
        suggestions.hidden=!hits.length;
    },130);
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
query.addEventListener('input',renderDirectory);$('#clear').onclick=reset;
async function nearby() {
    view('Calcular desde mi ubicación','<p>Elige el establecimiento de destino. Podrás usar tu ubicación actual o escribir desde dónde sales.</p><div class="stack"><label>Establecimiento<select id="route-site">'+opt(facilities.map(c=>[c.id,c.name]),'','Elige una sede')+'</select></label><button id="choose-route" class="btn primary" data-do="next" disabled>Preparar ruta</button></div>',{change:()=>$('#choose-route').disabled=!$('#route-site').value,next:()=>routing(findSite($('#route-site').value))});
}
const nav=$('#nav'),menu=$('#menu');
function toggle(open){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Cerrar menú':'Abrir menú');menu.innerHTML=icon(open?'close':'menu');}
menu.onclick=()=>toggle(!nav.classList.contains('open'));
matchMedia('(max-width:1190px)').addEventListener('change',()=>toggle(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus();}});
nav.addEventListener('focusout',e=>{if(e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget!==menu)toggle(false);});
const local=async fn=>await ready?fn():view('Almacenamiento local inaccesible','<p>Permite que este navegador guarde datos del sitio para usar tu cuenta. El directorio y las guías siguen disponibles.</p>');
document.addEventListener('click',async e=>{
    const el=e.target.closest('[data-action],a[href^="#"]');
    if(!e.target.closest('#hero-search')) hideSuggestions();
    if(!e.composedPath().includes(menu)) toggle(false);
    if(!el) return;
    if(el.getAttribute('href')==='#centros'){e.preventDefault();if(location.hash!=='#centros')location.hash='centros';openDirectory();return;}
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
        case 'reset': return reset();
    }
});
function hash(){if(location.hash==='#centros')openDirectory();}
addEventListener('hashchange',hash);hash();
const navLinks=[...nav.querySelectorAll('a')];
let ticking=false;
function active() {
    const current=navLinks.filter(a=>{const s=$(a.hash);return !s.hidden && s.getBoundingClientRect().top<=145;}).at(-1) || navLinks[0];
    navLinks.forEach(a=>{a.classList.toggle('current',a===current);if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    ticking=false;
}
addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(active);}},{passive:true});active();
const mobile=matchMedia('(max-width:760px)'),quick=$('.quick'),hero=$('.hero'),pic=$('.hero-visual');
function moveQuick(){if(mobile.matches)pic.before(quick);else hero.after(quick);quick.classList.toggle('in-hero',mobile.matches);}
mobile.addEventListener('change',moveQuick);moveQuick();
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
