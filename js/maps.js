import {mapConfig} from './map-config.js';
import {siteLocation,siteCoordinates,mapsDirections,photoMarkup,locationMarkup} from './site-media.js';
import {esc,locate} from './ui.js?v=20270102-1';
import {icon} from './icons.js?v=20270102-1';
import {siteTypeIcon} from './ux-model.js?v=20270102-1';
const districts={'San Juan de Miraflores':[-76.971,-12.158],'Santiago de Surco':[-77.006,-12.146],'Surquillo':[-77.018,-12.116],'Villa El Salvador':[-76.938,-12.214],'Villa María del Triunfo':[-76.945,-12.161],'Chorrillos':[-77.018,-12.174],'Barranco':[-77.022,-12.148],'Lurín':[-76.871,-12.276],'Pachacámac':[-76.859,-12.231]};
const maps=new Map(); let loading;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function lib(){
  if(window.maplibregl)return Promise.resolve(window.maplibregl);
  if(loading)return loading;
  loading=new Promise((resolve,reject)=>{
    if(!document.querySelector('[data-maplibre-css]')){const css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css';css.dataset.maplibreCss='1';document.head.append(css);}
    const script=document.createElement('script');script.src='https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js';script.async=true;
    const timer=setTimeout(()=>{script.remove();reject(new Error('Tiempo de espera'));},12000);
    script.onload=()=>{clearTimeout(timer);window.maplibregl?resolve(window.maplibregl):reject(Error());};script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error());};document.head.append(script);
  }).catch(e=>{loading=null;throw e;});
  return loading;
}
function markerPoint(site){return siteCoordinates(site)?siteLocation(site):null;}
function fallback(el){el.innerHTML='<div class="empty-route"><strong>Mapa no disponible</strong><p>Comprueba la conexión o consulta la dirección y abre el mapa externo.</p></div>';}
const requests=new WeakMap();
export function releaseMap(el){if(!el)return;requests.set(el,(requests.get(el)||0)+1);const current=maps.get(el);if(current){current.popup?.remove();current.map.remove();maps.delete(el);}el.replaceChildren();}
export function disposeMaps(){for(const [el,item] of maps){if(!el.isConnected||el.closest('dialog:not([open])'))releaseMap(el);}}
document.addEventListener('ta:dialog-change',disposeMaps);
async function mapInstance(el){
 disposeMaps(); if(maps.has(el))return maps.get(el);
 el.innerHTML='<p class="map-legend" role="status">Cargando mapa cartográfico…</p><div class="skeleton"></div>';
 try{
  const gl=await lib(); if(!el.isConnected||el.closest('[hidden],dialog:not([open])'))return null;
  if(maps.has(el))return maps.get(el);
  el.replaceChildren();
  const map=new gl.Map({container:el,style:mapConfig.style,fadeDuration:0,center:[-77.025,-12.13],zoom:10.5,attributionControl:true,cooperativeGestures:true,dragRotate:false,pitchWithRotate:false});
  map.addControl(new gl.NavigationControl({showCompass:false}),'top-right');
  map.once('load',()=>map.resize());
  map.on('error',()=>{if(!map.isStyleLoaded()&&el.isConnected){el.setAttribute('aria-label','Mapa con error de conexión; consulta la lista de sedes.');}});
  const entry={map,gl,markers:[],popup:null};maps.set(el,entry);return entry;
 }catch{if(el.isConnected)fallback(el);return null;}
}
const popupHtml=s=>'<div class="map-site-popup">'+photoMarkup(s,'popup')+'<strong>'+esc(s.name)+'</strong><p>'+esc(s.address)+' · '+esc(s.district)+'</p>'+locationMarkup(s)+'<button class="btn outline" data-action="book" data-center="'+esc(s.id)+'">Preparar visita</button></div>';
export async function showDirectoryMap(el,sites,status){
 const ticket=(requests.get(el)||0)+1;requests.set(el,ticket);
 const item=await mapInstance(el);
 if(!item||!el.isConnected||el.closest('[hidden]')||requests.get(el)!==ticket)return;
 const {map,gl}=item;item.focusSites=new Map();item.popup?.remove();item.markers.forEach(x=>x.remove());item.markers=[];
 const groups=new Map(),bounds=new gl.LngLatBounds();let visiblePoints=0;
 function add(coordinates,label,content,group=false,site=null){
  bounds.extend(coordinates);visiblePoints++;
  const b=document.createElement('button');b.className='map-marker'+(group?' map-cluster':'');b.type='button';b.title=label;b.setAttribute('aria-label',label);if(group)b.textContent=label.split(':')[1].trim().split(' ')[0];else{b.dataset.type=site?.type||'';b.innerHTML=icon(siteTypeIcon(site?.type),19);}
  const m=new gl.Marker({element:b}).setLngLat(coordinates).addTo(map);
  const open=()=>{item.popup?.remove();item.popup=new gl.Popup({offset:18,maxWidth:'280px'}).setLngLat(coordinates).setHTML(content()).addTo(map);};b.addEventListener('click',e=>{e.stopPropagation();open();});if(site)item.focusSites.set(site.id,()=>{map.easeTo({center:coordinates,zoom:Math.max(map.getZoom(),14),duration:reduced()?0:250});open();});
  item.markers.push(m);
 }
 for(const s of sites){const point=markerPoint(s);if(point)add(point.coordinates,s.name,()=>popupHtml(s),false,s);else{const list=groups.get(s.district)||[];list.push(s);groups.set(s.district,list);}}
 for(const [district,list] of groups){if(!districts[district])continue;add(districts[district],district+': '+list.length+' sedes',()=>'<strong>'+esc(district)+'</strong><p>Área referencial, no marca el domicilio exacto.</p>'+list.map(s=>'<p>'+esc(s.name)+' <button data-action="book" data-center="'+esc(s.id)+'">Ver sede</button></p>').join(''),true);}
 status.textContent=sites.length+' sedes filtradas. '+(groups.size?'Las ubicaciones pendientes se agrupan por distrito.':'Selecciona un marcador para ver la fotografía, dirección y enlaces de la sede.');
 map.resize();if(visiblePoints===1)map.jumpTo({center:bounds.getCenter(),zoom:15});else if(visiblePoints>1)map.fitBounds(bounds,{padding:45,maxZoom:14,duration:0});
}
export function focusDirectorySite(el,id){maps.get(el)?.focusSites?.get(id)?.();}
export function routeMarkup(c){return '<details class="route-panel"><summary>Cómo llegar · mapa y dirección</summary><p><strong>'+esc(c.name)+'</strong><br>'+esc(c.address)+', '+esc(c.district)+'</p>'+photoMarkup(c,'detail')+locationMarkup(c)+'<div class="route-canvas" aria-label="Mapa de ubicación de referencia"></div><div class="route-controls"><button type="button" class="btn outline" data-map-origin>'+icon('near',20)+' Usar mi ubicación</button><label>Punto de partida<input data-map-address placeholder="Dirección o distrito de Lima" maxlength="180" autocomplete="street-address"></label><p role="status" class="route-status"></p><a class="btn primary route-out" target="_blank" rel="noopener noreferrer">Consultar recorrido en Google Maps '+icon('arrow',18)+'</a>'+(mapConfig.router?'<button type="button" class="btn outline" data-map-calc>Calcular recorrido integrado</button>':'')+'<p class="micro">Google Maps calcula el trayecto real, la distancia y el tiempo según la dirección indicada.</p></div></details>';}
const external=mapsDirections;
async function fetchJSON(url){const r=await fetch(url,{signal:AbortSignal.timeout(12000),credentials:'omit'});if(!r.ok)throw Error('Servicio no disponible');return r.json();}
export function bindRoute(root,c,initialOrigin=null){
 const details=root.querySelector('.route-panel');if(!details)return;
 const el=details.querySelector('.route-canvas'),status=details.querySelector('.route-status'),link=details.querySelector('.route-out'),input=details.querySelector('[data-map-address]');let origin=initialOrigin,item,originMarker,locationRequest=0;
 link.href=external(c,origin||'');if(origin)status.textContent='Ubicación de partida seleccionada. Abre Google Maps para consultar el trayecto.';
 const point=markerPoint(c);
 async function start(){if(!details.open){releaseMap(el);item=null;return;}item=await mapInstance(el);if(!item||!details.open){releaseMap(el);item=null;return;}const p=point?.coordinates||districts[c.district];if(p){item.map.jumpTo({center:p,zoom:point?14:11});if(point&&!item.markers.length)item.markers.push(new item.gl.Marker({color:'#870d3c'}).setLngLat(p).setPopup(new item.gl.Popup().setHTML(popupHtml(c))).addTo(item.map));}if(!status.textContent)status.textContent=point?'Ubicación documentada en Google Maps.':'Mapa del distrito, la ubicación exacta de esta sede aún no está verificada.';item.map.resize();}
 details.addEventListener('toggle',start);if(details.open)start();
 details.querySelector('[data-map-origin]').onclick=async e=>{const b=e.currentTarget,request=++locationRequest;b.disabled=true;status.textContent='Buscando tu ubicación…';try{const coords=await locate();if(request!==locationRequest)return;origin=coords;input.value='';link.href=external(c,origin);status.textContent='Ubicación obtenida. Abre Google Maps para consultar el recorrido.';if(item&&el.isConnected){originMarker?.remove();originMarker=new item.gl.Marker({color:'#205b45'}).setLngLat([origin[1],origin[0]]).addTo(item.map);} }catch(err){if(request!==locationRequest)return;status.textContent=err?.code===1?'Permiso de ubicación denegado. Puedes escribir tu dirección.':'No se pudo obtener la ubicación. Escribe tu punto de partida.';}finally{b.disabled=false;}};
 input.oninput=()=>{locationRequest++;origin=undefined;originMarker?.remove();originMarker=null;const address=input.value.trim();link.href=external(c,address?address+', Lima, Perú':'');status.textContent=address?'Dirección de partida ingresada. Abre Google Maps para consultar el trayecto.':'Elige tu ubicación o introduce una dirección.';};
 const calc=details.querySelector('[data-map-calc]');if(calc)calc.onclick=async()=>{
  const address=input.value.trim();link.href=external(c,origin||(address?address+', Lima, Perú':''));
  if(!origin&&!address){status.textContent='Introduce una dirección o usa tu ubicación.';return;}
  if(!point||!mapConfig.router||(!origin&&!mapConfig.geocoder)){status.textContent='El recorrido exacto se puede calcular con la navegación externa. El mapa integrado no tiene aún todos los datos necesarios.';return;}
  status.textContent='Calculando recorrido…';
  try{let from=origin?[origin[1],origin[0]]:null;if(!from){const u=new URL(mapConfig.geocoder);u.searchParams.set('q',address);from=(await fetchJSON(u)).coordinates;}
  if(!Array.isArray(from)||from.length!==2||!from.every(Number.isFinite))throw Error();
  const u=new URL(mapConfig.router);u.searchParams.set('from',from.join(','));u.searchParams.set('to',point.coordinates.join(','));const route=await fetchJSON(u);
  if(!item?.map?.isStyleLoaded()||route.geometry?.type!=='LineString'||!Number.isFinite(route.distance)||!Number.isFinite(route.duration))throw Error();
  const geo={type:'Feature',geometry:route.geometry,properties:{}};const map=item.map;if(map.getSource('ta-route'))map.getSource('ta-route').setData(geo);else{map.addSource('ta-route',{type:'geojson',data:geo});map.addLayer({id:'ta-route',type:'line',source:'ta-route',paint:{'line-color':'#870d3c','line-width':5}});}
  const b=new item.gl.LngLatBounds();route.geometry.coordinates.forEach(p=>b.extend(p));map.fitBounds(b,{padding:40,duration:reduced()?0:500});status.textContent=(route.distance/1000).toFixed(1)+' km · '+Math.round(route.duration/60)+' min estimados.';
  }catch{status.textContent='No pudimos calcular el recorrido integrado. Puedes abrir la navegación externa.';}
 };
}
