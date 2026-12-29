import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {normalizeText,queryMatches,dateRecommendation,dateLabel,siteTypeIcon} from '../public/js/ux-model.js';
test('La búsqueda admite tildes, términos en distinto orden y pequeños errores',()=>{
 const index=normalizeText('Policlínico Los Próceres Santiago de Surco Oftalmología');
 for(const q of ['Policlinico','próceres surco','surco proceres','Oftalmolgoía','Surco'])assert.ok(queryMatches(index,q),q);
 assert.equal(queryMatches(index,'pachacamac'),false);
 assert.equal(queryMatches(index,'dermatología'),false);
});
test('Una sugerencia de fecha nunca empeora la ocupación ni el tráfico',()=>{
 const data=[{date:'2026-12-30',load:54,traffic:'Alto'},{date:'2026-12-31',load:90,traffic:'Bajo'},{date:'2027-01-01',load:40,traffic:'Medio'},{date:'2027-01-02',load:45,traffic:'Bajo'}];
 assert.equal(dateRecommendation(data,'2026-12-30').date,'2027-01-01');
 assert.equal(dateRecommendation(data.slice(0,2),'2026-12-30'),null);
 assert.equal(dateLabel('2026-12-30'),'30/12/2026');
});
test('Los tipos de establecimiento tienen iconos diferenciados',()=>assert.equal(new Set(['Hospital','Policlínico','Centro de salud','Posta'].map(siteTypeIcon)).size,4));
test('La web usa una sola hoja visual y no depende de controles del sistema para selectores y calendario',async()=>{
 const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8'),controls=await readFile(new URL('../public/js/controls.js',import.meta.url),'utf8');
 assert.equal([...html.matchAll(/rel="stylesheet"/g)].length,1);
 assert.match(controls,/function selectPicker/);assert.match(controls,/function datePicker/);assert.match(controls,/function passwordPicker/);
 assert.match(html,/id="reading-options"/);assert.match(html,/data-theme-choice="auto"/);assert.match(html,/data-expo-step="3"/);
});
test('La ruta manual ofrece una acción externa real y elimina el mensaje de geolocalización anterior',async()=>{
 const js=await readFile(new URL('../public/js/maps.js',import.meta.url),'utf8');
 assert.match(js,/Consultar recorrido en Google Maps/);assert.match(js,/Dirección de partida ingresada/);assert.match(js,/target="_blank"/);
});
