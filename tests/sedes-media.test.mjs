import test from 'node:test';
import assert from 'node:assert/strict';
import {facilities} from '../public/js/facilities.js';
import {locations} from '../public/js/map-config.js';
import {mapsDirections,mapSearch,imageSearch,streetView,photoMarkup,locationMarkup,siteCoordinates} from '../public/js/site-media.js';

test('Las 20 sedes tienen fotografía individual, enlace original y ubicación de Google Maps',()=>{
    assert.equal(Object.keys(locations).length,facilities.length);
    const photoUrls=new Set(),placeIds=new Set(),positions=new Set();
    for(const c of facilities){
        const p=locations[c.id];
        assert.ok(p,c.id);
        assert.ok(p.placeId.startsWith('ChIJ'),c.id);
        assert.equal(new URL(p.source).searchParams.get('query_place_id'),p.placeId);
        assert.equal(new URL(p.photo).protocol,'https:');
        assert.equal(new URL(p.photoSource).protocol,'https:');
        assert.ok(p.photoCredit&&p.checked,c.id);
        assert.ok(!photoUrls.has(p.photo),c.id);
        assert.ok(!placeIds.has(p.placeId),c.id);
        assert.ok(!positions.has(p.coordinates.join(',')),c.id);
        photoUrls.add(p.photo);placeIds.add(p.placeId);positions.add(p.coordinates.join(','));
        const [lng,lat]=siteCoordinates(c);
        assert.ok(lng < -76.8 && lng > -77.2 && lat < -12.05 && lat > -12.35,c.id+' posición fuera de Lima Sur');
    }
});
test('La ruta abre el pin de la sede, no la referencia del distrito',()=>{
    for(const c of facilities){
        const p=locations[c.id];const url=new URL(mapsDirections(c,[-12.1,-77.01]));
        assert.equal(url.searchParams.get('destination'),p.coordinates.slice().reverse().join(','));
        assert.equal(url.searchParams.get('destination_place_id'),p.placeId);
        assert.equal(url.searchParams.get('origin'),'-12.1,-77.01');
        assert.equal(new URL(mapSearch(c)).searchParams.get('query_place_id'),p.placeId);
        assert.equal(new URL(streetView(c)).searchParams.get('viewpoint'),p.coordinates.slice().reverse().join(','));
        assert.ok(new URL(imageSearch(c)).searchParams.get('q').includes(c.district));
    }
});
test('Las fotografías son navegables y tienen una alternativa cuando no cargan',()=>{
    for(const c of facilities){
        const html=photoMarkup(c,'card');
        assert.match(html,/data-sede-photo/);
        assert.match(html,/site-photo-placeholder/);
        assert.match(html,/loading="lazy"/);
        assert.match(html,/Ver original/);
        assert.match(locationMarkup(c),/Google Imágenes/);
        assert.match(locationMarkup(c),/Street View/);
    }
});
