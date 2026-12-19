import { facilities } from './facilities.js';
import { insuranceOptions, coverageGuide } from './coverage.js';
import { $, btn, esc, field, select, view, formData, state, locate } from './ui.js';

export const findSite = id => facilities.find(c => c.id === id);
export const external = (url, label, style = 'text-btn') => '<a class="' + style + '" target="_blank" rel="noopener noreferrer" href="' + esc(url) + '">' + esc(label) + '</a>';
export function mapsUrl(c, origin = '') {
    const url = new URL('https://www.google.com/maps/dir/');
    url.searchParams.set('api', '1');
    url.searchParams.set('destination', [c.name, c.address, c.district, 'Lima, Perú'].join(', '));
    if (origin) url.searchParams.set('origin', String(origin));
    return url.href;
}
export function routing(c) {
    view('Cómo llegar', '<p class="sub">' + esc(c.name) + ' · ' + esc(c.address) + ', ' + esc(c.district) + '</p><div class="stack"><button type="button" class="btn primary" data-do="geo">Calcular desde mi ubicación</button><p role="status" id="route-status"></p><form class="stack">' + field('origin','O escribe tu punto de partida','','required maxlength="180" autocomplete="off" placeholder="Dirección o distrito"') + '<button class="btn outline">Preparar ruta</button></form><div id="route-result">' + external(mapsUrl(c), 'Elegir el origen en Google Maps') + '</div></div>', {
        geo: async el => {
            const status = $('#route-status');
            el.disabled = true; status.textContent = 'Buscando tu ubicación…';
            try {
                state.origin = await locate();
                if (status.isConnected) show(state.origin);
            } catch {
                status.textContent = 'Puedes escribir el origen o elegirlo en Google Maps.';
            } finally { el.disabled = false; }
        },
        submit: e => show(formData(e.target).origin.trim())
    });
    function show(origin) {
        if (!origin) return;
        $('#route-status').textContent = 'Ruta preparada. Google Maps calculará el recorrido.';
        $('#route-result').innerHTML = external(mapsUrl(c, origin), 'Ver recorrido en Google Maps', 'btn primary');
        $('#route-result a').focus();
    }
}
function sources(c) {
    const urls = [...new Set([c.source, ...(c.sources || [])].map(s => typeof s === 'string' ? s : s?.url).filter(Boolean))];
    return '<div class="detail-links">' + urls.map((url,i) => external(url, i ? 'Fuente complementaria ' + i : 'Fuente oficial de la sede')).join('') + '</div>';
}
export function siteDetails(c) {
    return '<div class="box stack"><div><p class="type-label">' + esc(c.district) + '</p><h3>' + esc(c.name) + '</h3><p>' + esc(c.address) + '</p></div><div><strong>Horario publicado</strong><p>' + esc(c.hours) + '</p></div><div><strong>Cómo solicitar atención</strong><p>' + esc(c.booking) + '</p></div>' + (c.phone ? '<p>Teléfono · ' + esc(c.phone) + '</p>' : '') + (c.notes ? '<p>' + esc(c.notes) + '</p>' : '') + sources(c) + '</div>';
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
            change:e=>refresh(e.target.name==='center'),
            speak(){
                speechSynthesis.cancel();
                const voice=new SpeechSynthesisUtterance($('#plan').innerText);
                voice.lang='es-PE'; speechSynthesis.speak(voice);
            },
            stop:()=>speechSynthesis.cancel(),
            save:()=>save(formData(form))
        });
    const form=$('#dialog form'), fields=form.elements;
    form.onsubmit=e=>e.preventDefault();
    fields.center.required=book;
    function refresh(rebuild){
        window.speechSynthesis?.cancel();
        const site=findSite(fields.center.value);
        if(rebuild){
            const value=fields.service.value || initial.service;
            if(site?.modes.length===1 && !fields.mode.value) fields.mode.value=site.modes[0];
            fields.service.innerHTML='<option value="">Elige un servicio</option>'+(site?.services||[]).map(s=>'<option '+(s===value || site.services.length===1?'selected':'')+'>'+esc(s)+'</option>').join('');
            fields.service.disabled=!site;
        }
        const f=formData(form), g=coverageGuide[f.mode];
        const {steps,mismatch}=plan(site,f);
        const channel=site && channels[site.id];
        let html='';
        if(site || g){
            const heading=[f.service,f.mode].filter(Boolean).join(' · ') || 'Preparar la visita';
            html='<section class="plan" id="plan"><p class="eyebrow">'+esc(fields.who.selectedOptions[0].text)+' · '+esc(fields.stage.selectedOptions[0].text)+'</p><h3>'+esc(heading)+'</h3>';
            if(site) html+='<p>'+esc(site.name)+' · '+esc(site.address)+', '+esc(site.district)+'</p>';
            if(mismatch) html+='<p class="notice">Cobertura sin confirmar para esta sede.</p>';
            html+='<h4>Antes de salir</h4><ol>'+steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>';
            if(site){
                const hours=site.serviceHours?.[f.service];
                html+='<p><strong>'+esc(hours?f.service:'Horario de referencia')+'</strong> · '+esc(hours || site.hours || 'Sin horario publicado')+'</p>';
                if(!hours && f.service) html+='<p>Confirma el turno de '+esc(f.service)+' con la sede.</p>';
                if(!mismatch && (!channel || site.id==='policlinico-los-proceres')) html+='<p>'+esc(site.booking)+'</p>';
                if(site.phone) html+='<p>Contacto · '+esc(site.phone)+'</p>';
                html+='<p class="micro">Costo sin confirmar. '+verification(site)+'</p>';
            }
            html+='</section>';
            if('speechSynthesis' in window) html+='<div class="actions">'+btn('Escuchar mi guía','speak')+btn('Detener','stop')+'</div>';
            if(g) html+='<details><summary>Más sobre '+esc(f.mode)+'</summary><p>'+esc(g.text)+'</p><ul>'+g.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>'+external(g.url,'Consultar cobertura oficial')+'</details>';
            if(site) {
                html+='<div class="actions">'+external(channel?.[1] || site.bookingUrl || site.source,'Ver canal oficial','btn primary')+external(mapsUrl(site),'Cómo llegar','btn outline')+
                    (f.mode && f.service && save?btn('Ya tengo cita · guardar visita','save'):'')+'</div>'+
                    '<details><summary>Ficha completa y fuentes de la sede</summary>'+siteDetails(site)+'</details>';
            }
        }
        $('#guide-info').innerHTML=html;
    }
    refresh(true);
}
