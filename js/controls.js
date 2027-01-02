import {icon} from './icons.js?v=20270102-2';
import {normalizeText,dateLabel} from './ux-model.js?v=20270102-2';
let seq=0;
const active=new Set();
function closeOthers(except){for(const item of active)if(item!==except){item.close();active.delete(item);}}
document.addEventListener('pointerdown',e=>{for(const item of active)if(!item.wrapper.contains(e.target))item.close();});
document.addEventListener('ta:dialog-change',()=>{for(const item of active)if(!item.wrapper.isConnected||item.wrapper.closest('dialog:not([open])'))item.close();});
function base(native,type){
 if(native.dataset.enhanced)return null;
 native.dataset.enhanced='1';
 const label=native.closest('label'),title=label?.textContent.trim().replace(/\s+/g,' ')||native.getAttribute('aria-label')||'Seleccionar opción';
 const field=document.createElement('div');field.className='site-picker-field';
 const wrapper=document.createElement('div');wrapper.className='site-picker';
 const trigger=document.createElement('button');trigger.type='button';trigger.className='site-picker-toggle';trigger.id='ta-control-'+(++seq);trigger.setAttribute('aria-expanded','false');
 const panel=document.createElement('div');panel.className=type==='date'?'calendar-panel':'site-picker-panel';panel.hidden=true;panel.id=trigger.id+'-panel';trigger.setAttribute('aria-controls',panel.id);
 const value=document.createElement('span');trigger.append(value);trigger.insertAdjacentHTML('beforeend',icon(type==='date'?'calendar':'chevron',18));wrapper.append(trigger,panel);
 if(label){const titleNode=document.createElement('label');titleNode.textContent=label.firstChild?.nodeType===3?label.firstChild.textContent.trim():native.getAttribute('aria-label')||title;titleNode.htmlFor=trigger.id;label.replaceWith(field);field.append(titleNode,native,wrapper);trigger.setAttribute('aria-label',titleNode.textContent);}else{native.after(wrapper);trigger.setAttribute('aria-label',native.getAttribute('aria-label')||title);}
 native.hidden=true;
 let init=()=>{};
 const item={wrapper,close:()=>toggle(false)};
 function place(){if(type!=='select'||panel.hidden)return;const bounds=trigger.getBoundingClientRect(),scroller=wrapper.closest('#dialog-content,.showcase-dialog .expo');const sr=scroller?.getBoundingClientRect();const below=Math.min(innerHeight,sr?.bottom??innerHeight)-bounds.bottom-12,above=bounds.top-Math.max(0,sr?.top??0)-12;wrapper.dataset.above=String(below<185&&above>below);const available=Math.max(below,wrapper.dataset.above==='true'?above:0);panel.style.setProperty('--picker-list-height',Math.max(75,Math.min(170,available-(panel.querySelector('input')?.hidden?22:70)))+'px');}
 function toggle(open){if(open&&native.disabled)return;panel.hidden=!open;wrapper.dataset.open=String(open);trigger.setAttribute('aria-expanded',String(open));if(open){closeOthers(item);active.add(item);if(type==='select'){const r=trigger.getBoundingClientRect(),sc=wrapper.closest('#dialog-content,.showcase-dialog .expo'),sr=sc?.getBoundingClientRect();if(sc&&Math.max(Math.min(innerHeight,sr.bottom)-r.bottom,r.top-sr.top)<160)trigger.scrollIntoView({block:'center',behavior:'instant'});}place();init();place();}else active.delete(item);}
 trigger.onclick=()=>toggle(panel.hidden);
 wrapper.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopPropagation();toggle(false);trigger.focus();}});
 wrapper.addEventListener('focusout',e=>{if(e.relatedTarget&&!wrapper.contains(e.relatedTarget))toggle(false);});
 native.addEventListener('invalid',e=>{e.preventDefault();trigger.focus();value.textContent=type==='date'?'Elige una fecha':native.selectedOptions?.[0]?.text||'Selecciona una opción';trigger.setAttribute('aria-invalid','true');});
 const set=(v)=>{native.value=v;trigger.removeAttribute('aria-invalid');toggle(false);trigger.focus();native.dispatchEvent(new Event('input',{bubbles:true}));native.dispatchEvent(new Event('change',{bubbles:true}));};
 return {native,wrapper,panel,trigger,value,set,toggle,place,setInit:fn=>init=fn};
}
function selectPicker(native){
 const c=base(native,'select');if(!c)return;
 const {panel,trigger,value,set}=c;
 const search=document.createElement('input');search.type='search';search.placeholder='Buscar opción';search.setAttribute('aria-label','Buscar opción');search.autocomplete='off';
 const choices=document.createElement('div');choices.className='site-picker-options';choices.setAttribute('role','listbox');choices.setAttribute('aria-label',trigger.getAttribute('aria-label'));panel.append(search,choices);
 function sync(){value.textContent=native.selectedOptions[0]?.text||'Seleccionar';trigger.disabled=native.disabled;trigger.setAttribute('aria-label',(trigger.dataset.label||trigger.getAttribute('aria-label').split(':')[0])+': '+value.textContent);if(!panel.hidden)render();}
 trigger.dataset.label=trigger.getAttribute('aria-label');
 function render(){const q=normalizeText(search.value);choices.replaceChildren();for(const option of native.options){if(option.disabled||!normalizeText(option.text).includes(q))continue;const b=document.createElement('button');b.type='button';b.className='site-picker-option';b.setAttribute('role','option');b.setAttribute('aria-selected',String(option.value===native.value));const t=document.createElement('span');t.textContent=option.text;b.append(t);if(option.value===native.value)b.insertAdjacentHTML('beforeend',icon('tick',16));b.onclick=()=>set(option.value);choices.append(b);}if(!choices.children.length){const p=document.createElement('p');p.className='micro';p.textContent='Sin coincidencias.';choices.append(p);}}
 c.setInit(()=>{search.hidden=native.options.length<8;search.value='';render();(search.hidden?choices.querySelector('[aria-selected=true]')||choices.querySelector('button')||trigger:search).focus({preventScroll:true});});
 search.addEventListener('input',e=>{e.stopPropagation();render();c.place();});
 c.wrapper.addEventListener('keydown',e=>{if(!panel.hidden&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)&&!(e.target===search&&['Home','End'].includes(e.key))){const opts=[...choices.querySelectorAll('button')];if(!opts.length)return;e.preventDefault();let i=opts.indexOf(document.activeElement);if(e.key==='Home')i=0;else if(e.key==='End')i=opts.length-1;else i=Math.max(0,Math.min(opts.length-1,i+(e.key==='ArrowDown'?1:-1)));opts[i].focus();}});
 native.addEventListener('change',sync);native.refreshPicker=sync;
 // Only observe this select's options/disabled flag, not the document.
 new MutationObserver(sync).observe(native,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','selected']});
 sync();
}
const localDate=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fromDate=v=>{const [y,m,d]=v.split('-').map(Number);return new Date(y,m-1,d,12)};
function datePicker(native){
 const c=base(native,'date');if(!c)return;
 const {panel,trigger,value,set}=c;
 let month;
 function sync(){value.textContent=native.value?dateLabel(native.value):'Seleccionar fecha';trigger.disabled=native.disabled;trigger.setAttribute('aria-label',(trigger.dataset.label||'Fecha')+': '+value.textContent);}
 trigger.dataset.label=trigger.getAttribute('aria-label');
 const button=(label,html,fn)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.innerHTML=html;b.onclick=fn;return b;};
 function render(){
  panel.replaceChildren();const header=document.createElement('div');header.className='calendar-heading';
  const current=new Date(month.getFullYear(),month.getMonth(),1,12),next=new Date(current.getFullYear(),current.getMonth()+1,1,12);
  const prev=button('Mes anterior',icon('left',22),()=>{month=new Date(current.getFullYear(),current.getMonth()-1,1,12);render();panel.querySelector('.calendar-heading button').focus();});
  const nextBtn=button('Mes siguiente',icon('right',22),()=>{month=next;render();panel.querySelector('.calendar-heading button:last-child').focus();});
  if(native.min&&localDate(new Date(current.getFullYear(),current.getMonth(),0,12))<native.min)prev.disabled=true;
  if(native.max&&localDate(next)>native.max)nextBtn.disabled=true;
  const caption=document.createElement('strong');caption.textContent=new Intl.DateTimeFormat('es-PE',{month:'long',year:'numeric'}).format(current);
  header.append(prev,caption,nextBtn);panel.append(header);
  const grid=document.createElement('div');grid.className='calendar-grid';grid.setAttribute('aria-label','Días del mes');
  for(const w of ['L','M','M','J','V','S','D']){const sp=document.createElement('span');sp.className='weekday';sp.textContent=w;grid.append(sp);}
  const blank=(current.getDay()+6)%7;for(let i=0;i<blank;i++)grid.append(document.createElement('span'));
  const end=new Date(current.getFullYear(),current.getMonth()+1,0).getDate(),today=localDate(new Date());
  for(let i=1;i<=end;i++){const d=new Date(current.getFullYear(),current.getMonth(),i,12),iso=localDate(d),b=button(new Intl.DateTimeFormat('es-PE',{dateStyle:'full'}).format(d),String(i),()=>set(iso));b.dataset.date=iso;b.setAttribute('aria-pressed',String(iso===native.value));if(iso===today)b.className='today';b.disabled=Boolean((native.min&&iso<native.min)||(native.max&&iso>native.max));grid.append(b);}
  grid.addEventListener('keydown',e=>{const b=e.target.closest('button[data-date]');if(!b||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const d=fromDate(b.dataset.date);d.setDate(d.getDate()+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key]));const iso=localDate(d);if((native.min&&iso<native.min)||(native.max&&iso>native.max))return;month=d;render();panel.querySelector('[data-date="'+iso+'"]')?.focus();});
  panel.append(grid);const footer=document.createElement('div');footer.className='calendar-foot';
  const todayBtn=button('Seleccionar hoy','Hoy',()=>set(today));todayBtn.className='text-btn';todayBtn.disabled=Boolean((native.min&&today<native.min)||(native.max&&today>native.max));footer.append(todayBtn);
  if(!native.required){const clear=button('Borrar fecha','Limpiar',()=>set(''));clear.className='text-btn';footer.append(clear);}panel.append(footer);
 }
 c.setInit(()=>{month=native.value?fromDate(native.value):native.min&&native.min>localDate(new Date())?fromDate(native.min):new Date();render();(panel.querySelector('[aria-pressed=true]')||panel.querySelector('.calendar-grid button:not(:disabled)')||trigger).focus();});
 native.addEventListener('change',sync);native.refreshPicker=sync;sync();
}
function passwordPicker(input){
 if(input.dataset.enhanced)return;input.dataset.enhanced='1';const wrapper=document.createElement('div');wrapper.className='password-wrap';input.replaceWith(wrapper);wrapper.append(input);const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Mostrar contraseña');b.setAttribute('aria-pressed','false');b.innerHTML=icon('eye',21);b.onclick=()=>{const shown=input.type==='password';input.type=shown?'text':'password';b.setAttribute('aria-label',shown?'Ocultar contraseña':'Mostrar contraseña');b.setAttribute('aria-pressed',String(shown));b.innerHTML=icon(shown?'eyeoff':'eye',21);};wrapper.append(b);
}
export function enhanceControls(root=document){
 for(const native of root.querySelectorAll('select'))selectPicker(native);
 for(const input of root.querySelectorAll('input[type=date]'))datePicker(input);
 for(const input of root.querySelectorAll('input[type=password]'))passwordPicker(input);
}
