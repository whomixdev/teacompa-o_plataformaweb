import { facilities } from './facilities.js';
import { routeMarkup, bindRoute } from './maps.js?v=20270102-2';
import { mapsDirections, photoMarkup, locationMarkup } from './site-media.js';
import { insuranceOptions, coverageGuide, compatibleFacilities } from './coverage.js';
import { $, btn, esc, field, select, view, formData, state, locate } from './ui.js?v=20270102-2';

export const findSite = id => facilities.find(c => c.id === id);
export const external = (url, label, style = 'text-btn') => '<a class="' + style + '" target="_blank" rel="noopener noreferrer" href="' + esc(url) + '">' + esc(label) + '</a>';
export const mapsUrl = mapsDirections;
export function routing(c,origin=null) {
    if(!c)return;
    view('Cómo llegar',routeMarkup(c));
    const root=$('#dialog-content');bindRoute(root,c,origin);root.querySelector('.route-panel').open=true;
}
function sources(c) {
    const urls = [...new Set([c.source, ...(c.sources || [])].map(s => typeof s === 'string' ? s : s?.url).filter(Boolean))];
    return '<div class="detail-links">' + urls.map((url,i) => external(url, i ? 'Fuente complementaria ' + i : 'Fuente oficial de la sede')).join('') + '</div>';
}
export function siteDetails(c) {
    return '<div class="box stack">'+photoMarkup(c,'detail')+locationMarkup(c)+'<div><p class="type-label">' + esc(c.district) + '</p><h3>' + esc(c.name) + '</h3><p>' + esc(c.address) + '</p></div><div><strong>Horario publicado</strong><p>' + esc(c.hours) + '</p></div><div><strong>Cómo solicitar atención</strong><p>' + esc(c.booking) + '</p></div>' + (c.phone ? '<p>Teléfono · ' + esc(c.phone) + '</p>' : '') + (c.notes ? '<p>' + esc(c.notes) + '</p>' : '') + sources(c) + '</div>';
}
import { plan, channels, patients, stages } from './plan.js';
export function verification(c) {
    const item=channels[c.id];
    return item ? external(item[1],item[0])+' · Verificación del trámite: 19 dic 2026' : 'Fecha de verificación de la sede no disponible.';
}
export function guide(kind, initial = {}, save) {
    const book=kind==='book';
    const c=findSite(initial.center);
    view(book?'Preparar una cita':'Ver requisitos',
        '<p class="sub">Elige para quién es la visita y revisa qué llevar. Solo el establecimiento confirma la cita.</p>'+
        '<form class="stack"><div class="form-grid">'+
        select('who','¿Para quién?',patients,initial.who)+select('stage','Tipo de atención',stages,initial.stage)+
        select('center','Establecimiento',facilities.map(s=>[s.id,s.name]),c?.id,'Elige una sede')+
        '<label>Servicio<select name="service"></select></label>'+
        select('mode','Cobertura o forma de pago',insuranceOptions,initial.mode,'Elige una opción')+
        '</div><div id="guide-info" class="stack" aria-live="polite"></div></form>',{
            change:e=>{if(!e.target.name)return;const rebuild=fields.center.value!==lastCenter;clearTimeout(timer);$('#guide-info').setAttribute('aria-busy','true');$('#guide-info').innerHTML='<div class="account-loading"><span class="busy-spinner"></span> Actualizando requisitos…</div>';timer=setTimeout(()=>{if(form.isConnected){refresh(rebuild);$('#guide-info').removeAttribute('aria-busy');}},240);},
            speak(){
                speechSynthesis.cancel();
                const voice=new SpeechSynthesisUtterance($('#plan').innerText);
                voice.lang='es-PE'; speechSynthesis.speak(voice);
            },
            stop:()=>speechSynthesis.cancel(),
            save:()=>save(formData(form)),
            alternative:el=>{const f=formData(form);fields.center.value=el.dataset.center;fields.center.refreshPicker?.();fields.mode.value=f.mode;fields.mode.refreshPicker?.();refresh(true);}
        });
    let timer,lastCenter;const form=$('#dialog form'), fields=form.elements;
    form.onsubmit=e=>e.preventDefault();
    fields.center.required=book;
    function refresh(rebuild){
        window.speechSynthesis?.cancel();
        const site=findSite(fields.center.value);
        if(rebuild){lastCenter=fields.center.value;
            const value=fields.service.value || initial.service;
            if(site?.modes.length===1 && !fields.mode.value) fields.mode.value=site.modes[0];
            fields.service.innerHTML='<option value="">Elige un servicio</option>'+(site?.services||[]).map(s=>'<option '+(s===value || site.services.length===1?'selected':'')+'>'+esc(s)+'</option>').join('');
            fields.service.disabled=!site;fields.service.refreshPicker?.();fields.mode.refreshPicker?.();
        }
        const f=formData(form), g=coverageGuide[f.mode];
        const {steps,mismatch}=plan(site,f);
        const channel=site && channels[site.id];
        let html='';
        if(site || g){
            const heading=[f.service,f.mode].filter(Boolean).join(' · ') || 'Preparar la visita';
            html='<section class="plan" id="plan"><p class="eyebrow">'+esc(fields.who.selectedOptions[0].text)+' · '+esc(fields.stage.selectedOptions[0].text)+'</p><h3>'+esc(heading)+'</h3>';
            if(site) html+='<p>'+esc(site.name)+' · '+esc(site.address)+', '+esc(site.district)+'</p>';
            if(mismatch) html+='<p class="notice"><strong>'+esc(f.mode)+' no figura en las coberturas documentadas de esta sede.</strong> Consulta alternativas compatibles o confirma la atención directamente. No significa que la cobertura esté rechazada.</p>';
            if(f.mode==='No lo sé')html+='<p class="notice">Consulta primero qué seguro tienes. '+external(coverageGuide['No lo sé'].url,'Consultar mi seguro en SUSALUD')+'</p>';
            if(site&&!mismatch&&f.mode&&f.mode!=='No lo sé')html+='<p class="onboarding-note">Modalidad registrada: '+esc(f.mode)+'. La elegibilidad y el cupo deben confirmarse con la sede.</p>';
            html+='<h4>Antes de salir</h4><ol>'+steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>';
            if(site){
                const hours=site.serviceHours?.[f.service];
                html+='<p><strong>'+esc(hours?f.service:'Horario de referencia')+'</strong> · '+esc(hours || site.hours || 'Sin horario publicado')+'</p>';
                if(!hours && f.service) html+='<p>Confirma el turno de '+esc(f.service)+' con la sede.</p>';
                if(!mismatch && (!channel || site.id==='policlinico-los-proceres')) html+='<p>'+esc(site.booking)+'</p>';
                if(site.phone) html+='<p>Contacto · '+esc(site.phone)+'</p>';
                html+='<p class="micro">Consulta el costo vigente en la sede. '+verification(site)+'</p>';
            }
            html+='</section>';
            if('speechSynthesis' in window) html+='<div class="actions">'+btn('Escuchar mi guía','speak')+btn('Detener','stop')+'</div>';
            if(g) html+='<details><summary>Más sobre '+esc(f.mode)+'</summary><p>'+esc(g.text)+'</p><ul>'+g.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>'+external(g.url,'Consultar cobertura oficial')+'</details>';
            if(site) {
                if(mismatch){const alternatives=compatibleFacilities(facilities,f.mode,f.service);html+='<section class="stack"><h4>Otras sedes con '+esc(f.mode)+' documentado</h4>'+ (alternatives.slice(0,6).map(c=>'<button type="button" class="btn outline" data-do="alternative" data-center="'+esc(c.id)+'">'+esc(c.name)+' · '+esc(c.district)+'</button>').join('')||'<p>No hay sedes compatibles documentadas para este servicio. '+external(g.url,'Consultar fuente del seguro')+'</p>')+'</section>';}
                html+=routeMarkup(site);
                html+='<div class="actions">'+external(channel?.[1] || site.bookingUrl || site.source,'Ver canal oficial','btn primary')+
                    (f.mode && f.mode!=='No lo sé' && !mismatch && f.service && save?btn('Guardar visita','save'):'')+'</div>'+
                    '<details><summary>Ficha completa y fuentes de la sede</summary>'+siteDetails(site)+'</details>';
            }
        }
        $('#guide-info').innerHTML=html;if(site)bindRoute($('#guide-info'),site);
    }
    refresh(true);
}
