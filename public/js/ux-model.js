// Pure helpers shared by the catalog and guided simulator.
export const normalizeText=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
function oneEdit(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 if(a.length===b.length){
  const mismatches=[...a].flatMap((c,i)=>c===b[i]?[]:[i]);
  return mismatches.length<=1||(mismatches.length===2&&mismatches[1]===mismatches[0]+1&&a[mismatches[0]]===b[mismatches[1]]&&a[mismatches[1]]===b[mismatches[0]]);
 }
 if(a.length>b.length)[a,b]=[b,a];
 let i=0,j=0,diff=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;}else{if(++diff>1)return false;j++;}}return true;
}
export function queryMatches(index,value){
 const q=normalizeText(value);if(!q)return true;if(index.includes(q))return true;
 const words=index.split(/[^a-z0-9]+/).filter(Boolean);
 return q.split(' ').every(term=>words.some(word=>word.includes(term)||(term.length>=5&&word.length>=4&&oneEdit(term,word))));
}
export const siteTypeIcon=type=>({'Hospital':'hospital','Policlínico':'stethoscope','Centro de salud':'firstaid','Posta':'clinic','Clínica':'clinic'}[type]||'center');
export const dateLabel=date=>{const [y,m,d]=date.split('-');return d+'/'+m+'/'+y};
export const trafficRank=traffic=>({Bajo:0,Medio:1,Alto:2}[traffic]??3);
export function dateRecommendation(candidates,original){
 const baseline=candidates.find(x=>x.date===original);
 if(!baseline)return null;
 // Never recommend greater occupancy or worse traffic than the chosen date.
 return candidates.filter(x=>x.date!==original&&x.load<=baseline.load&&trafficRank(x.traffic)<=trafficRank(baseline.traffic)&&(x.load<baseline.load||trafficRank(x.traffic)<trafficRank(baseline.traffic))).sort((a,b)=>a.load-b.load||trafficRank(a.traffic)-trafficRank(b.traffic)||a.date.localeCompare(b.date))[0]||null;
}
