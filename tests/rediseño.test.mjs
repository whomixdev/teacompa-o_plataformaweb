import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { facilities } from '../public/js/facilities.js';
import { coverageState, compatibleFacilities } from '../public/js/coverage.js';
import { plan } from '../public/js/plan.js';
import { locations, mapConfig } from '../public/js/map-config.js';
const heves=facilities.find(c=>c.id==='hospital-emergencias-ves');
test('La sede de Villa El Salvador distingue el SIS documentado de EsSalud no documentado',()=>{
 assert.equal(coverageState(heves,'SIS'),'documented');
 assert.equal(coverageState(heves,'EsSalud'),'unknown');
 assert.equal(coverageState(heves,'No lo sé'),'identify');
 assert.equal(plan(heves,{mode:'No lo sé',service:'Medicina general',stage:'first',who:'self'}).mismatch,false);
 assert.ok(plan(heves,{mode:'SIS',service:'Oftalmología',stage:'first',who:'self'}).steps.some(s=>s.includes('REFCON')));
});
test('Las alternativas conservan simultáneamente la modalidad y especialidad',()=>{
 const hits=compatibleFacilities(facilities,'EsSalud','Medicina general');
 assert.ok(hits.length>0);
 assert.ok(hits.every(c=>c.modes.includes('EsSalud')&&c.services.includes('Medicina general')));
 assert.equal(compatibleFacilities(facilities,'No lo sé').length,0);
});
test('Las ubicaciones precisas requieren fuente y coordenadas válidas',()=>{
 assert.equal(new URL(mapConfig.style).protocol,'https:');
 for(const [id,p] of Object.entries(locations)){assert.ok(facilities.some(c=>c.id===id));assert.ok(p.coordinates.length===2&&p.coordinates.every(Number.isFinite));assert.equal(new URL(p.source).protocol,'https:');}
});
test('El esquema de nube exige propietario y seguridad por fila',async()=>{
 const sql=await readFile(new URL('../database/schema.sql',import.meta.url),'utf8');
 assert.match(sql,/alter table public\.visits enable row level security/i);assert.match(sql,/auth\.uid\(\) = owner/);assert.match(sql,/auth\.uid\(\) = id/);
});
test('Las pantallas de lista, mapa, simulación y accesibilidad tienen identificadores únicos',async()=>{
 const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,new Set(ids).size);assert.ok(!ids.includes('faq-search'));for(const id of ['directory','directory-map','map-mode','list-mode','insurance-chips','bento','expo-dialog','reading-options','font-size','directory-more','load-more'])assert.ok(ids.includes(id),id);
});
