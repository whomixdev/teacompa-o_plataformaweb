import {cloudConfig} from './cloud-config.js?v=20270102-1';
export const cloudEnabled=Boolean(cloudConfig.url&&cloudConfig.key);
let clientPromise;
async function client(){
 if(!cloudEnabled)throw new Error('Conexión en la nube no configurada.');
 if(!clientPromise)clientPromise=new Promise((resolve,reject)=>{
  if(window.supabase){resolve(window.supabase.createClient(cloudConfig.url,cloudConfig.key));return;}
  const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js';script.async=true;
  const timer=setTimeout(()=>{script.remove();reject(Error('Tiempo agotado'));},12000);
  script.onload=()=>{clearTimeout(timer);if(window.supabase)resolve(window.supabase.createClient(cloudConfig.url,cloudConfig.key));else reject(Error('Cliente no disponible'));};script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Cliente no disponible'));};document.head.append(script);
 }).catch(e=>{clientPromise=null;throw e;});return clientPromise;
}
const checked=r=>{if(r.error)throw r.error;return r.data;};
async function user(){const c=await client();const session=await c.auth.getSession();if(session.error)throw session.error;if(!session.data.session)return null;const result=await c.auth.getUser();if(result.error)throw result.error;if(!result.data.user)return null;return result.data.user;}
export async function currentProfile(){
 const u=await user();if(!u)return null;const c=await client();const row=checked(await c.from('profiles').select('details').eq('id',u.id).maybeSingle());
 return {...(row?.details||{}),name:row?.details?.name||u.user_metadata?.full_name||u.user_metadata?.name||u.email?.split('@')[0]||'Usuario',email:u.email,emailKey:u.id};
}
export async function registerCloud(fields,password){const c=await client();const payload={name:fields.name};
 const result=checked(await c.auth.signUp({email:fields.email,password,options:{data:payload,emailRedirectTo:location.href.split('#')[0]}}));if(!result.session)return null;return currentProfile();}
export async function loginCloud(email,password){const c=await client();const r=await c.auth.signInWithPassword({email,password});if(r.error)return null;return currentProfile();}
export async function googleCloud(){const c=await client();const response=await fetch(cloudConfig.url+'/auth/v1/settings',{headers:{apikey:cloudConfig.key}});if(response.ok){const config=await response.json();if(config.external?.google===false)throw Error('Google aún no está habilitado');}checked(await c.auth.signInWithOAuth({provider:'google',options:{redirectTo:new URL(location.pathname,location.origin).href}}));}
export async function logoutCloud(){const c=await client();checked(await c.auth.signOut());}
export async function resetCloud(email){const c=await client();checked(await c.auth.resetPasswordForEmail(email,{redirectTo:new URL('?recover=1',location.href).href.split('#')[0]}));}
export async function newPasswordCloud(password){const c=await client();checked(await c.auth.updateUser({password}));}
export async function updateCloudDetails(fields){const u=await user();if(!u)throw Error('Sesión requerida');const c=await client();const row=checked(await c.from('profiles').select('details').eq('id',u.id).maybeSingle());
 checked(await c.from('profiles').upsert({id:u.id,details:{...(row?.details||{}),...fields}}));return currentProfile();}
export async function cloudVisits(){const u=await user();if(!u)throw Error('Sesión requerida');const c=await client();const rows=checked(await c.from('visits').select('data').eq('owner',u.id));return rows.map(r=>r.data).sort((a,b)=>a.slot.localeCompare(b.slot));}
export async function saveCloudVisit(a){const u=await user();if(!u||a.owner!==u.id)throw Error('Sesión requerida');const c=await client();checked(await c.from('visits').insert({id:a.id,owner:u.id,data:a}));}
export async function cloudChecklist(visit,owner,index,checkedValue){const u=await user();if(!u||u.id!==owner)throw Error('Sesión requerida');const c=await client();const rec=checked(await c.from('visits').select('data').eq('id',visit.id).eq('owner',u.id).single());const list=new Set(rec.data.checklist||[]);if(checkedValue)list.add(index);else list.delete(index);checked(await c.from('visits').update({data:{...rec.data,checklist:[...list]}}).eq('id',visit.id).eq('owner',u.id));}

export async function updateCloudVisit(a,patch){const u=await user();if(!u||u.id!==a.owner)throw Error('Sesión requerida');const c=await client();const row=checked(await c.from('visits').select('data').eq('id',a.id).eq('owner',u.id).single());if(row?.data?.kind!=='visit')throw Error('Visita no encontrada');const next={...row.data,...patch};checked(await c.from('visits').update({data:next}).eq('id',a.id).eq('owner',u.id));return next;}

export async function listFeedback(){const c=await client();return checked(await c.from('community_feedback').select('id,display_name,ease,body,created_at').order('created_at',{ascending:false}).limit(100));}
export async function createFeedback(fields){const c=await client();const u=await user();if(!u||u.is_anonymous)throw Error('Sesión requerida');checked(await c.from('community_feedback').insert(fields));}
