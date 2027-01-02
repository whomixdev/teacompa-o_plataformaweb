import {listFeedback,createFeedback} from './cloud.js?v=20270102-2';
import {state,esc,$,enhanceControls} from './ui.js?v=20270102-2';

const examples=[
 ['Fácil','Encontré el centro de salud de mi distrito sin tener que revisar varias páginas.'],
 ['Fácil','Me sirvió saber qué documentos revisar antes de salir de casa.'],
 ['Regular','Al principio no sabía cuál era mi cobertura; la explicación me ayudó.'],
 ['Fácil','El tamaño del texto facilita leer la información sin pedir ayuda.'],
 ['Fácil','La opción de comparar sedes me permitiría escoger con más calma.'],
 ['Regular','Me gustaría que los horarios se actualizaran con mayor frecuencia.'],
 ['Fácil','Pude ver la dirección y abrir la ruta desde el teléfono.'],
 ['Difícil','Quisiera una explicación más corta de los pasos para sacar una referencia.'],
 ['Fácil','Me gusta que se pueda preparar una visita para un familiar.'],
 ['Regular','Sería útil ver más centros en otros distritos.'],
 ['Fácil','El buscador por especialidad me ahorraría tiempo.'],
 ['Fácil','Guardar recordatorios sería práctico para organizar las visitas.'],
 ['Regular','Me gustaría tener un acceso más rápido a mis sedes favoritas.'],
 ['Fácil','La información se entiende mejor que una lista larga de teléfonos.'],
 ['Difícil','Necesitaría una opción para escuchar todos los requisitos sin leerlos.'],
 ['Fácil','Poder cambiar entre mapa y lista me parece útil.'],
 ['Regular','Sería bueno saber cuándo se verificó la información de cada sede.']
];
const label={Fácil:'easy',Regular:'regular',Difícil:'difficult'};
const date=d=>new Intl.DateTimeFormat('es-PE',{dateStyle:'medium',timeZone:'America/Lima'}).format(new Date(d));
const card=(r,demo=false)=>'<article class="feedback-card"><div class="feedback-card-head"><span class="feedback-avatar" aria-hidden="true">'+esc(r.display_name.slice(0,1).toUpperCase())+'</span><div><strong>'+esc(r.display_name)+'</strong><small>'+esc(demo?'Ejemplo ilustrativo':date(r.created_at))+'</small></div><span class="feedback-rating '+label[r.ease]+'">'+esc(r.ease)+'</span></div><p>'+esc(r.body)+'</p></article>';
let rows=[],limit=6,loaded=false,loading=false;
function render(){const list=$('#feedback-list');list.innerHTML=rows.slice(0,limit).map(r=>card(r)).join('')||(loaded?'<div class="feedback-empty"><strong>Aún no hay experiencias publicadas.</strong><p>Tu opinión puede ser la primera.</p></div>':'');$('#feedback-more').hidden=rows.length<=limit;$('#feedback-count').textContent=loaded?rows.length+(rows.length===1?' opinión publicada':' opiniones recientes'):'Opiniones de la comunidad';}
export async function refreshFeedback(){if(loading)return;loading=true;const status=$('#feedback-status');status.textContent=loaded?'':'Cargando opiniones…';try{rows=await listFeedback();loaded=true;render();status.textContent='';}catch{status.textContent='No pudimos cargar las opiniones. Puedes volver a intentarlo.';}finally{loading=false;}}
export function showFeedbackForm(){const root=$('#feedback-compose');if(state.user){root.innerHTML='<form id="feedback-form" class="stack"><h3>Cuéntanos tu experiencia</h3><p>Tu nombre público y tu opinión serán visibles para todos. No compartas datos médicos, DNI ni información privada.</p><label>Nombre público<input required minlength="2" maxlength="60" name="display_name" value="'+esc(state.user.name?.split(' ')[0]||'')+'"></label><fieldset class="feedback-ease"><legend>¿Qué tan fácil fue utilizar la plataforma?</legend><label><input type="radio" name="ease" value="Fácil" required> Fácil</label><label><input type="radio" name="ease" value="Regular"> Regular</label><label><input type="radio" name="ease" value="Difícil"> Difícil</label></fieldset><label>Tu comentario<textarea name="body" required minlength="10" maxlength="1000" rows="4" placeholder="¿Qué te ayudó? ¿Qué mejorarías?"></textarea></label><label class="check-label"><input type="checkbox" required> Acepto que mi comentario sea público.</label><button type="submit" class="btn primary">Publicar comentario</button><p id="feedback-form-status" role="status"></p></form>';const form=$('#feedback-form');form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector('button[type=submit]'),status=$('#feedback-form-status');if(btn.disabled)return;const data=Object.fromEntries(new FormData(form));btn.disabled=true;btn.setAttribute('aria-busy','true');btn.textContent='Publicando…';status.textContent='';try{await Promise.all([createFeedback({display_name:data.display_name.trim(),ease:data.ease,body:data.body.trim()}),new Promise(r=>setTimeout(r,500))]);form.reset();limit=6;await refreshFeedback();status.textContent='Tu comentario se guardó correctamente.';}catch(err){status.textContent='No se pudo publicar. Revisa tu sesión y conexión e inténtalo otra vez.';}finally{btn.disabled=false;btn.removeAttribute('aria-busy');btn.textContent='Publicar comentario';}};}else{root.innerHTML='<div class="stack"><h3>Tu opinión cuenta</h3><p>Inicia sesión con tu cuenta para publicar una experiencia. No necesitas una cuenta para leer las opiniones.</p><button class="btn primary" data-action="feedback-login">Iniciar sesión para comentar</button></div>';}}
export function initFeedback(){showFeedbackForm();const exampleRoot=$('#feedback-examples');let expanded=false;function drawExamples(){exampleRoot.innerHTML=examples.slice(0,expanded?17:4).map((r,i)=>card({display_name:'Ejemplo '+(i+1),ease:r[0],body:r[1]},true)).join('');$('#example-more').textContent=expanded?'Mostrar menos ejemplos':'Ver los 17 ejemplos';$('#example-more').setAttribute('aria-expanded',String(expanded));}drawExamples();$('#example-more').onclick=()=>{expanded=!expanded;drawExamples();};$('#feedback-more').onclick=()=>{limit+=6;render();};$('#feedback-refresh').onclick=refreshFeedback;refreshFeedback();setInterval(()=>{if(!document.hidden)refreshFeedback();},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshFeedback();});}
export function scrollToFeedback(){showFeedbackForm();$('#contacto').scrollIntoView({block:'start'});$('#feedback-compose input')?.focus({preventScroll:true});}
