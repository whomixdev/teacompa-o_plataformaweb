// Datos de sede, enlaces de navegación y fotografía. Sin dependencias externas de JS.
import {locations} from './map-config.js';
export const siteLocation = site => locations[site?.id] || null;
export const siteCoordinates = site => {
    const p=siteLocation(site);
    return p?.coordinates?.length===2&&p.coordinates.every(Number.isFinite)&&p.source ? p.coordinates : null;
};
export function mapsDirections(site, origin=''){
    const u=new URL('https://www.google.com/maps/dir/');
    const p=siteLocation(site);
    u.searchParams.set('api','1');
    u.searchParams.set('destination',siteCoordinates(site)?[p.coordinates[1],p.coordinates[0]].join(','):[site.name,site.address,site.district,'Lima, Perú'].join(', '));
    if(p?.placeId)u.searchParams.set('destination_place_id',p.placeId);
    if(origin)u.searchParams.set('origin',Array.isArray(origin)?origin.join(','):String(origin));
    return u.href;
}
export function mapSearch(site){
    const p=siteLocation(site);
    if(p?.source)return p.source;
    const u=new URL('https://www.google.com/maps/search/');
    u.searchParams.set('api','1');u.searchParams.set('query',[site.name,site.address,site.district,'Lima, Perú'].join(', '));return u.href;
}
export function imageSearch(site){
    const u=new URL('https://www.google.com/search');
    u.searchParams.set('tbm','isch');u.searchParams.set('q',[site.name,site.address,site.district,'Lima Perú fachada'].join(' '));return u.href;
}
export const streetView = site => {
    const p=siteCoordinates(site);
    return p?'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+encodeURIComponent([p[1],p[0]].join(',')):mapSearch(site);
};
const escape = v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const link=(url,label,cls='')=>'<a class="'+cls+'" href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+'</a>';
export function photoMarkup(site,kind='card'){
    const p=siteLocation(site);
    const fallback='<span class="site-photo-placeholder"><span aria-hidden="true">📷</span><span>Ver fotos de esta sede</span></span>';
    return '<figure class="site-photo site-photo--'+kind+'"><a class="site-photo-frame" href="'+escape(p?.photoSource||mapSearch(site))+'" target="_blank" rel="noopener noreferrer" aria-label="Ver foto original de '+escape(site.name)+'">'+fallback+
        (p?.photo?'<img src="'+escape(p.photo)+'" alt="Fotografía de '+escape(site.name)+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-sede-photo>':'')+'</a>'+
        '<figcaption>'+escape(p?.photoCredit||'Fotografías de la sede en Google Maps')+' · '+link(p?.photoSource||mapSearch(site),'Ver original')+(p?.photoLicense?' · '+link(p.photoLicense,'Licencia'):'')+'</figcaption></figure>';
}
export function locationMarkup(site){
    const p=siteLocation(site),c=siteCoordinates(site);
    return '<div class="site-location"><p class="site-location-label">'+(c?'Ubicación documentada en Google Maps':'Ubicación por verificar')+'</p>'+
        (c?'<p class="micro site-coordinates">Lat. '+c[1].toFixed(7)+' · Long. '+c[0].toFixed(7)+'</p>':'')+
        '<div class="site-location-links">'+link(mapSearch(site),'Google Maps')+link(streetView(site),'Street View')+link(imageSearch(site),'Google Imágenes')+'</div>'+
        (p?.locationNote?'<p class="micro">'+escape(p.locationNote)+' '+link(p.locationEvidence,'Fuente SISOL')+'</p>':'')+'</div>';
}
// El enlace y el marcador permanecen utilizables incluso si un proveedor retira una fotografía.
export function bindPhotoFallback(root=document){
    if(root.dataset?.sitePhotoBound)return;
    if(root.dataset)root.dataset.sitePhotoBound='1';
    root.addEventListener('error',e=>{
        const img=e.target;
        if(img?.matches?.('img[data-sede-photo]'))img.hidden=true;
    },true);
}
