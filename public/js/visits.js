import {cloudEnabled} from './cloud.js?v=20270102-1';
import { plan } from './plan.js';
import { $, btn, field, select, view, formData, fact, esc, state, error } from './ui.js?v=20270102-1';
import { access } from './account.js?v=20270102-1';
import { appointments, saveVisit, updateChecklist, updateVisit } from './storage.js?v=20270102-1';
import { findSite, mapsUrl, routing } from './guide.js?v=20270102-1';
import { showSlot } from './data.js';
import {icon} from './icons.js?v=20270102-1';
const visitNumber=a=>'TA-'+a.id.replace(/^TA-/,'').slice(0,8).toUpperCase();
import { consultation as legacy } from './consult.js';
const tasks=['Revisé los requisitos de la sede','Preparé los documentos que me indicaron','Coordiné la ruta y el acompañamiento'];
export function saveAppointment(f) {
    const family=Boolean(f.who && f.who!=='self'); const resume={action:'save',selection:f};
    return access(p=>{
        const c=findSite(f.center);
        if(!c) return;
        view('Guardar mi visita','<p class="sub">Elige una fecha prevista o registra un turno que la sede ya confirmó. Guardar esta ficha no reserva una cita.</p>' + fact([['Sede',c.name],['Servicio',f.service],['Cobertura',f.mode]]) + '<form class="stack"><div class="form-grid">' + field('patient','Nombre del paciente',family?'':p.name,'required maxlength="120"') + field('companion','Acompañante (opcional)',family?p.name:p.family,'maxlength="120"') + field('date','Fecha prevista o confirmada','','type="date" required') + field('time','Hora (Lima)','','type="time" required') + '</div>'+select('bookingStatus','Estado de la cita',['Por confirmar con la sede','Confirmada por la sede (según tú)'],'Por confirmar con la sede')+'<button class="btn primary">Guardar en mis visitas</button></form>',{submit:async e=>{
            const v=formData(e.target);
            const a={kind:'visit',status:'Registrada',bookingStatus:v.bookingStatus,id:crypto.randomUUID(),owner:p.emailKey,center:c.id,service:f.service,who:f.who,stage:f.stage,mode:f.mode,slot:v.date+'T'+v.time,patient:v.patient.trim(),companion:v.companion.trim(),checklist:[]};
            if(!a.patient) return error('Indica el nombre del paciente.');
            await saveVisit(a);return detail(a,true);
        }});
    },resume);
}
export async function visits() {
    return access(async p=>{
        const all=await appointments(p.emailKey), current=all.filter(a=>a.kind==='visit'), old=all.filter(a=>a.kind!=='visit');
        const entries=list=>list.map(a=>'<button class="list-button" data-do="open" data-id="'+esc(a.id)+'"><span><strong>'+esc(findSite(a.center)?.name || 'Sede')+'</strong><small>'+esc(visitNumber(a))+' · '+esc(showSlot(a.slot))+' · '+esc(a.service)+(a.demo?' · Demostración':'')+(a.status==='Cancelada'?' · Recordatorio cancelado':'')+'</small></span>'+icon('right',19)+'</button>').join('');
        const active=current.filter(a=>a.status!=='Cancelada'),cancelled=current.filter(a=>a.status==='Cancelada');
        view('Mis visitas','<p class="sub">Hola, '+esc(p.name.split(' ')[0])+'. Consulta tus recordatorios'+(cloudEnabled?' sincronizados.':' de este navegador.')+'</p><label>Buscar por número, paciente o sede<input type="search" id="visit-search" placeholder="Ej. TA-12345678"></label><div class="stack" id="visit-list">'+(entries(active)||'<p class="empty">Todavía no tienes visitas guardadas.</p>')+'</div>'+(cancelled.length?'<details><summary>Recordatorios cancelados ('+cancelled.length+')</summary><div class="stack">'+entries(cancelled)+'</div></details>':'')+(old.length?'<details><summary>Citas de demostración anteriores</summary>'+btn('Consultar ejemplos','legacy')+'</details>':'')+'<div class="actions">'+btn('Preparar una cita','book','primary')+'</div>',{input:e=>{if(e.target.id!=='visit-search')return;const q=e.target.value.trim().toUpperCase();$('#visit-list').innerHTML=entries(active.filter(a=>[visitNumber(a),a.id,a.patient,a.service,findSite(a.center)?.name].some(x=>String(x||'').toUpperCase().includes(q))))||'<p class="empty">No se encontraron visitas con esa búsqueda.</p>';},open:el=>detail(current.find(a=>a.id===el.dataset.id)),legacy:()=>legacy(),book:()=>document.querySelector('.quick [data-action=book]').click()});

    });
}
function detail(a,saved=false) {
    if(!a)return;const c=findSite(a.center);if(!c)return;
    const tips=a.stage?plan(c,a).steps:[]; const summary=[c.name,c.address+', '+c.district,showSlot(a.slot),a.service].concat(tips).join('. ');
    view('Mi visita', (saved?'<div class="visit-saved">'+icon('tick',24)+'<div><strong>Visita guardada</strong><p>Tu recordatorio está en Mi cuenta.</p></div></div>':'')+'<p class="sub">'+(a.demo?'Visita de demostración · datos ficticios':'Fecha y hora registradas por ti · Lima')+'</p>' + fact([['Número de visita',visitNumber(a)],['Estado',a.status||'Registrada'],['Confirmación de la sede',a.bookingStatus||'Según lo registrado por ti'],['Paciente',a.patient],['Sede',c.name],['Dirección',c.address+', '+c.district],['Fecha y hora',showSlot(a.slot)],['Servicio',a.service],['Cobertura',a.mode],['Acompañante',a.companion]]) + '<div class="actions">'+btn('Cómo llegar','route','primary')+('speechSynthesis' in window?btn('Escuchar mi visita','speak'):'')+'</div><h3>Antes de salir</h3>'+tips.map(t=>'<p>'+esc(t)+'</p>').join('')+'<div class="stack">'+tasks.map((v,i)=>'<label class="check-label"><input type="checkbox" data-task="'+i+'" '+(a.checklist?.includes(i)?'checked':'')+'>'+v+'</label>').join('')+'</div><div class="actions">'+btn('Compartir con mi acompañante','preview')+(a.status!=='Cancelada'?btn('Editar recordatorio','edit')+btn('Agregar a calendario','calendar')+btn('Cancelar recordatorio','cancel'):'')+btn('Volver a mis citas','list')+'</div>',{
        route:()=>routing(c),list:visits,edit:()=>editReminder(a),cancel:()=>cancelReminder(a),calendar:()=>calendarReminder(a,c),
        speak(){speechSynthesis.cancel();const voice=new SpeechSynthesisUtterance(summary);voice.lang='es-PE';speechSynthesis.speak(voice);},
        change:async e=>{if(e.target.dataset.task===undefined) return;const i=Number(e.target.dataset.task),checked=e.target.checked;try {await updateChecklist(a,a.owner,i,checked);a.checklist=tasks.map((_,i)=>i).filter(i=>$('#dialog [data-task="'+i+'"]')?.checked);}catch(err){e.target.checked=!checked;throw err;}},
        preview(){
            const text=c.name+'\n'+showSlot(a.slot)+'\n'+c.address+', '+c.district+'\n'+mapsUrl(c);
            view('Compartir mi visita','<p>Tu acompañante verá la sede, la fecha, la hora y la ruta.</p><label>Mensaje<textarea readonly rows="6">'+esc(text)+'</textarea></label><div class="actions">'+btn(navigator.share?'Elegir destinatario':'Copiar mensaje','share','primary')+btn('Volver','back')+'</div><p id="share-status" role="status"></p>',{
                back:()=>detail(a),share:async()=>{try{if(navigator.share) await navigator.share({title:'Mi visita · Te Acompaño',text});else{await navigator.clipboard.writeText(text);$('#share-status').textContent='Mensaje copiado.';}}catch(e){if(e.name!=='AbortError'){const area=$('#dialog textarea');area.select();$('#share-status').textContent='Puedes copiar el mensaje seleccionado.';}}}
            });
        }
    });
}

function editReminder(a){
 view('Editar recordatorio','<p class="sub">Actualiza la fecha prevista o confirmada de tu recordatorio.</p><form class="stack"><div class="form-grid">'+field('patient','Paciente',a.patient,'required maxlength="120"')+field('companion','Acompañante',a.companion,'maxlength="120"')+field('date','Fecha prevista o confirmada',a.slot.slice(0,10),'type="date" required')+field('time','Hora (Lima)',a.slot.slice(11,16),'type="time" required')+'</div>'+select('bookingStatus','Estado de la cita',['Por confirmar con la sede','Confirmada por la sede (según tú)'],a.bookingStatus||'Por confirmar con la sede')+'<button class="btn primary" type="submit">Guardar cambios</button>'+btn('Volver','back')+'</form>',{back:()=>detail(a),submit:async e=>{const f=formData(e.target);if(!f.patient.trim())return error('Indica el nombre del paciente.');detail(await updateVisit(a,{patient:f.patient.trim(),companion:f.companion.trim(),slot:f.date+'T'+f.time,bookingStatus:f.bookingStatus}));}});
}
function cancelReminder(a){view('¿Cancelar recordatorio?','<p>Se conservará en tu historial como cancelado. Esto no cancela una cita con el establecimiento.</p><div class="actions">'+btn('Conservar recordatorio','back')+btn('Cancelar recordatorio','confirm','primary')+'</div>',{back:()=>detail(a),confirm:async()=>detail(await updateVisit(a,{status:'Cancelada'}))});}
function calendarReminder(a,c){
 const clean=v=>String(v).replace(/[\r\n,;]/g,' ');
 const begin=new Date(a.slot+'-05:00'),end=new Date(begin.getTime()+30*60000);
 if(!Number.isFinite(+begin))return error('Fecha no válida.');
 const format=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 const body=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Te Acompaño//Recordatorio//ES','BEGIN:VEVENT','UID:'+clean(a.id)+'@te-acompano','DTSTAMP:'+format(new Date()),'DTSTART:'+format(begin),'DTEND:'+format(end),'SUMMARY:'+clean('Recordatorio · '+c.name),'LOCATION:'+clean(c.address+', '+c.district),'DESCRIPTION:Recordatorio personal. Confirma tu cita con la sede.','END:VEVENT','END:VCALENDAR'].join('\r\n');
 const url=URL.createObjectURL(new Blob([body],{type:'text/calendar;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download=visitNumber(a)+'.ics';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
