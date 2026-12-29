import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const file=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('La interfaz incluye dos mockups conceptuales, sin búsqueda de preguntas redundante',async()=>{
 const html=await file('public/index.html');assert.match(html,/device-screen/);assert.match(html,/ai-screen/);assert.doesNotMatch(html,/id="faq-search"/);assert.match(html,/no están disponibles/);
});
test('El directorio limita la primera carga y el mapa evita las imágenes en los marcadores',async()=>{
 const main=await file('public/js/main.js'),map=await file('public/js/maps.js');assert.match(main,/limit=8/);assert.match(main,/hits\.slice\(0,limit\)/);assert.doesNotMatch(map,/new MutationObserver/);assert.match(map,/releaseMap/);assert.doesNotMatch(map,/document\.createElement\('img'\)/);
});
test('Los pies de foto no se superponen al contenido, y se respeta reducir movimiento',async()=>{
 const css=await file('public/interfaz.css');assert.match(css,/site-photo figcaption[^{}]*\{[^}]*position:static/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/data-large-text=true/);
});
