import {facilities} from './facilities.js';
import {esc,opt} from './ui.js';
import {daysAhead, distance} from './data.js';

const root=document.querySelector('#expo');
const form=root.querySelector('form');
const fields=form.elements;
const results=root.querySelector('#expo-results');
const map=root.querySelector('#expo-map');
const status=root.querySelector('#expo-status');
const panel=root.querySelector('#expo-case');
const key='te-acompano:expo-v1';
const districts={
 'San Juan de Miraflores':[-12.158,-76.971],
 'Santiago de Surco':[-12.146,-77.006],
 'Surquillo':[-12.116,-77.018],
 'Villa El Salvador':[-12.214,-76.938],
 'Villa María del Triunfo':[-12.161,-76.945],
 'Chorrillos':[-12.174,-77.018],
 'Barranco':[-12.148,-77.022],
 'Lurín':[-12.276,-76.871],
 'Pachacámac':[-12.231,-76.859]
};
const allDistricts=[...new Set(facilities.map(c=>c.district))].sort();
const services=[...new Set(facilities.flatMap(c=>c.services))].sort((a,b)=>a.localeCompare(b,'es'));
fields.service.innerHTML=opt(services,'Oftalmología');
fields.district.innerHTML=opt(allDistricts,'Santiago de Surco');
fields.date.min=daysAhead(0);
fields.date.value=daysAhead(1);

function scenario(site,date){
 const day=new Date(date+'T12:00:00Z').getUTCDay();
 const seed=[...site.id+date].reduce((n,c,i)=>n+c.charCodeAt(0)*(i+1),0);
 return {load:25+seed%70, traffic:[0,3,5].includes(day)?'Alto':[1,6].includes(day)?'Medio':'Bajo'};
}
function proximity(site,origin){
 if(site.district===origin)return 0;
 if(!districts[site.district]||!districts[origin])return Infinity;
 return distance(districts[site.district],districts[origin]);
}
function destination(site){return [site.name,site.address,site.district,'Lima, Perú'].join(', ');}
function maps(site,origin=''){
 const url=new URL('https://www.google.com/maps/dir/');
 url.searchParams.set('api','1');
 url.searchParams.set('destination',destination(site));
 if(origin)url.searchParams.set('origin',origin);
 return url;
}
function link(url,label){return '<a class="btn outline" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';}
function suggestDate(site,date){
 const base=new Date(date+'T12:00:00Z');
 return Array.from({length:7},(_,i)=>{
  const next=new Date(base.getTime()+i*86400000).toISOString().slice(0,10);
  return {date:next,...scenario(site,next)};
 }).sort((a,b)=>['Bajo','Medio','Alto'].indexOf(a.traffic)-['Bajo','Medio','Alto'].indexOf(b.traffic)||a.load-b.load)[0];
}
let shortlist=[], selected;
form.addEventListener('submit',e=>{
 e.preventDefault();
 selected={service:fields.service.value,origin:fields.district.value,date:fields.date.value,patient:fields.patient.value};
 map.replaceChildren();
 if(!visit)panel.replaceChildren();
 const matches=facilities.filter(c=>c.services.includes(selected.service)).map(site=>({site,km:proximity(site,selected.origin),...scenario(site,selected.date)}));
 matches.sort((a,b)=>a.km===b.km?a.load-b.load:a.km-b.km);
 const near=matches[0];
 if(!near){results.replaceChildren();status.textContent='Este servicio no tiene sedes en el directorio.';return;}
 const alternative=matches.filter(m=>m!==near&&m.load<near.load).sort((a,b)=>a.km===b.km?a.load-b.load:a.km-b.km)[0];
 shortlist=[near,...(alternative?[alternative]:[])];
 status.textContent='Cercanía basada en distritos. Google Maps calcula el recorrido real.';
 results.innerHTML=shortlist.map(({site,traffic,load},i)=>{
  const rec=suggestDate(site,selected.date);
  return '<article class="expo-card"><p class="eyebrow">'+(i?'Alternativa con menor ocupación':'Primera opción por cercanía')+'</p><h3>'+esc(site.name)+'</h3><p>'+esc(site.type+' · '+site.district)+'</p><p>'+esc(site.address)+'</p><p>'+esc(site.phone||'Consulta el contacto en la fuente oficial')+'</p><p>'+esc(site.serviceHours?.[selected.service]||site.hours)+'</p><p>'+esc(site.modes.join(' · '))+'</p><p>El '+esc(selected.date)+': tráfico '+traffic.toLowerCase()+' y ocupación del '+load+' % (simulados).</p><p><strong>Fecha sugerida:</strong> '+esc(rec.date)+' · tráfico '+rec.traffic.toLowerCase()+' · ocupación '+rec.load+' %.</p><div class="expo-actions">'+link(site.source,'Fuente oficial')+link(maps(site,selected.origin+', Lima, Perú'),'Cómo llegar')+'<button class="btn outline" data-map="'+i+'">Ver mapa</button><button class="btn outline" data-date="'+rec.date+'">Aplicar fecha sugerida</button><button class="btn primary" data-book="'+i+'">Elegir turno de prueba</button></div></article>';
 }).join('');
});
function renderMap(site){
 const url=new URL('https://maps.google.com/maps');
 url.searchParams.set('q',destination(site));
 url.searchParams.set('output','embed');
 map.innerHTML='<h3>Mapa de '+esc(site.name)+'</h3><iframe loading="lazy" title="Google Maps: '+esc(site.name)+'" src="'+esc(url)+'" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe><div class="expo-actions">'+link(maps(site),'Cómo llegar desde Google Maps')+'</div>';
}
const stages=['Solicitud enviada','Cita confirmada','Atención completada','Receta emitida y pedido en preparación','Listo para recoger','Pedido recogido'];
const actions=['Confirmar desde la sede','Completar atención','Emitir receta de prueba','Marcar listo desde farmacia','Confirmar recojo'];
let visit;
try{visit=JSON.parse(localStorage.getItem(key));}catch{}
function persist(){
 try{if(visit)localStorage.setItem(key,JSON.stringify(visit));else localStorage.removeItem(key);}catch{}
}
function showVisit(){
 if(!visit){panel.replaceChildren();return;}
 panel.innerHTML='<h3>Mi visita · Demostración</h3><p><strong>'+esc(visit.site)+'</strong> · '+esc(visit.service)+'</p><p>'+esc(visit.date+' · '+visit.time+' · '+visit.patient)+'</p><ol>'+stages.map((s,i)=>'<li '+(i===visit.step?'aria-current="step"':'')+'>'+(i<visit.step?'✓ ':'')+s+'</li>').join('')+'</ol>'+
 (visit.step>=3?'<p><strong>Farmacia de demostración</strong> · Pedido de un medicamento ficticio · Recojo de 09:00 a 17:00.</p>':'')+
 (visit.step>=4?'<p>Código de recojo: <output>'+esc(visit.code)+'</output></p>':'')+
 '<div class="expo-actions">'+(actions[visit.step]?'<button class="btn primary" data-next>'+actions[visit.step]+'</button>':'')+'<button class="btn outline" data-reset>Reiniciar demostración</button></div>';
}
root.addEventListener('click',e=>{
 const el=e.target.closest('button');
 if(!el)return;
 if(el.dataset.map!==undefined){renderMap(shortlist[Number(el.dataset.map)].site);map.scrollIntoView({block:'nearest'});}
 if(el.dataset.date){fields.date.value=el.dataset.date;form.requestSubmit();}
 if(el.dataset.book!==undefined){
  if(visit){showVisit();panel.scrollIntoView({block:'nearest'});return;}
  const site=shortlist[Number(el.dataset.book)].site;
  panel.innerHTML='<h3>Turnos simulados · '+esc(site.name)+'</h3><p>'+esc(selected.date)+'</p><div class="expo-actions">'+['09:30','11:00','15:00'].map(t=>'<button class="btn primary" data-time="'+t+'">'+t+'</button>').join('')+'</div>';
  panel.dataset.site=site.name;panel.scrollIntoView({block:'nearest'});
 }
 if(el.dataset.time){
  visit={...selected,site:panel.dataset.site,time:el.dataset.time,step:0,code:'TA-'+String(Date.now()).slice(-5)};
  persist();showVisit();
 }
 if(el.hasAttribute('data-next')&&visit&&visit.step<stages.length-1){visit.step++;persist();showVisit();}
 if(el.hasAttribute('data-reset')){visit=null;persist();showVisit();form.querySelector('button').focus();}
});
showVisit();
