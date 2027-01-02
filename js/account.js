import {cloudEnabled,currentProfile,registerCloud,loginCloud,googleCloud,logoutCloud,resetCloud,newPasswordCloud,updateCloudDetails} from './cloud.js?v=20270102-2';
import * as db from './storage.js?v=20270102-2';
import { demo, centers } from './data.js';
import { facilities } from './facilities.js';
import { insuranceOptions, essaludPlans } from './coverage.js';
import { $, view, btn, field, formData, select, error, state, fact, esc, enhanceControls } from './ui.js?v=20270102-2';
import {icon} from './icons.js?v=20270102-2';

export async function initSession() {
    if(cloudEnabled){state.user=await currentProfile();if(new URLSearchParams(location.search).get('recover')==='1'&&state.user){view('Cambiar contraseña','<form class="stack">'+field('password','Nueva contraseña','','type="password" minlength="12" autocomplete="new-password" required')+'<button class="btn primary">Guardar contraseña</button></form>',{submit:async e=>{await newPasswordCloud(formData(e.target).password);location.replace(location.pathname);}});}}else{const key=db.session.get();state.user=key?await db.profile(key):null;}
    const label = $('#head-account');
    label.textContent = state.user ? 'Mi cuenta' : 'Iniciar sesión';
    if (state.user) label.setAttribute('aria-label','Mi cuenta de ' + state.user.name);
}
function enter(p, target) {
    if(!cloudEnabled)db.session.set(p);
    sessionStorage.setItem('te-acompano:volver', JSON.stringify(target));
    location.reload();
}
export function access(done, target = {action:'consult'}) {
    if (state.user) return done(state.user);
    login(target);
}
function login(target) {
    const notice='Tu espacio personal para organizar tus visitas y las de tu familia.';
    view('Iniciar sesión','<div class="login-intro">'+icon('medal',24)+'<span>'+notice+'</span></div><form class="stack">'+field('email','Correo electrónico','','type="email" required autocomplete="username" placeholder="nombre@correo.com"')+field('password','Contraseña','','type="password" required autocomplete="current-password" placeholder="Tu contraseña"')+'<button class="text-btn" type="button" data-do="reset">¿Olvidaste tu contraseña?</button><button type="submit" class="btn primary">Iniciar sesión</button></form><div class="auth-separator"><span>o continúa con</span></div><div class="auth-actions"><button type="button" class="btn outline google-button" data-do="google"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.1v5h6.6c3.9-3.6 6.1-8.8 6.1-14.8z"/><path fill="#34A853" d="M24 44c5.5 0 10.2-1.8 13.5-4.7l-6.6-5a12.6 12.6 0 0 1-18.8-6.6H5.3v5.2A20 20 0 0 0 24 44z"/><path fill="#FBBC05" d="M12.1 27.7a12 12 0 0 1 0-7.4v-5.2H5.3a20 20 0 0 0 0 17.8z"/><path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3l5.9-5.9A20 20 0 0 0 5.3 15.1l6.8 5.2A12.6 12.6 0 0 1 24 12z"/></svg> Continuar con Google</button>'+btn('Crear una cuenta gratuita','register')+'</div>',{
        register:()=>registration(target),
        google:async()=>{sessionStorage.setItem('te-acompano:volver',JSON.stringify(target));try{await googleCloud();}catch(e){sessionStorage.removeItem('te-acompano:volver');error(e?.message==='Google aún no está habilitado'?'El acceso con Google todavía requiere activación. Puedes iniciar sesión con tu correo.':'No se pudo conectar con Google. Intenta con tu correo o vuelve más tarde.');}}, reset:async()=>{const email=$('#dialog [name=email]');if(!email.value||!email.checkValidity())return error('Escribe tu correo electrónico.');await resetCloud(email.value);view('Recuperar contraseña','<p>Si existe una cuenta, recibirás un enlace para recuperar tu contraseña.</p>');},
        async submit(e){const f=formData(e.target),p=cloudEnabled?await loginCloud(f.email,f.password):await db.signIn(f.email,f.password);if(!p)return error('Revisa el correo y la contraseña.');enter(p,target);}

    });
}
const domains=['gmail.com','hotmail.com','outlook.com','yahoo.com','icloud.com'];
function registration(target) {
    view('Registrarme gratis','<p class="sub">Guarda tu perfil, tus familiares y las visitas que preparas. Accede desde cualquier dispositivo.</p><form class="stack"><div class="form-grid">' + field('first','Nombres','','required maxlength="70" autocomplete="given-name"') + field('last','Apellidos','','required maxlength="80" autocomplete="family-name"') + field('email','Correo electrónico','','type="email" required autocomplete="email" maxlength="150" placeholder="nombre@correo.com"') + '<div id="domain-buttons" class="domain-buttons full" aria-label="Terminaciones de correo" hidden></div>' + field('password','Contraseña','','type="password" required minlength="12" maxlength="128" autocomplete="new-password" placeholder="Mínimo 12 caracteres" aria-describedby="password-help"') + '</div><div id="password-help" class="form-rules" role="status"></div><div class="form-grid">' + '<div class="site-picker-field"><label for="register-phone">Celular (opcional)</label><div class="phone-wrap"><span>+51</span><input id="register-phone" name="phone" type="tel" maxlength="9" inputmode="numeric" autocomplete="tel-national" placeholder="999 999 999" pattern="[0-9]{9}"></div></div>' + field('address','Residencia (opcional)','','maxlength="140" autocomplete="street-address"') + field('family','Familiar o acompañante (opcional)','','maxlength="90"') + select('insurance','Seguro o forma de pago',insuranceOptions,'No lo sé') + '</div><div id="plan-fields" class="form-grid"></div><button class="btn primary">Crear cuenta gratuita</button></form><div class="actions">' + btn('Ya tengo una cuenta','login') + '</div>',{
        login:()=>login(target),
        domain(el) {
            const input=$('#dialog [name=email]');
            const local=input.value.split('@')[0];
            input.dataset.domain=el.dataset.domain;
            if(local) input.value=local+'@'+el.dataset.domain;
            else input.placeholder='Tu nombre de usuario para @'+el.dataset.domain;
            input.focus();
            suggest(input.value);
            $('#domain-buttons').hidden=true;
        },
        input(e) {
            if(e.target.name==='email') suggest(e.target.value);
            if(e.target.name==='password') passwordHelp(e.target);
        },
        change(e) {
            if(e.target.name!=='insurance') return;
            const type=e.target.value;
            $('#plan-fields').innerHTML = type==='EsSalud' ? select('plan','Modalidad EsSalud',essaludPlans,'No conozco mi plan') : ['EPS','Seguro privado','SCTR','SOAT'].includes(type) ? field('provider','Entidad aseguradora','','required maxlength="100"') + field('plan','Nombre del plan (opcional)','','maxlength="100"') : '';enhanceControls($('#plan-fields'));
        },
        async submit(e) {
            const f=formData(e.target), pass=f.password;
            f.name=[f.first.trim(),f.last.trim()].join(' ');
            if(!f.first.trim() || !f.last.trim()) return error('Escribe tus nombres y apellidos.');
            delete f.password;if(f.phone)f.phone='+51'+f.phone;
            try { if(cloudEnabled){const p=await registerCloud(f,pass);if(!p){view('Verifica tu correo','<p>Revisa tu bandeja de entrada para confirmar la cuenta. Luego inicia sesión y completa tu perfil.</p>');return;}await updateCloudDetails({name:f.name,phone:f.phone,address:f.address,family:f.family,insurance:f.insurance,provider:f.provider||'',plan:f.plan||''});enter(p,target);}else enter(await db.register(f,pass),target); }
            catch(err){if(err.name==='ConstraintError') return error('Ese correo ya tiene un perfil en este navegador. Elige «Ya tengo una cuenta».');throw err;}
        }
    });
    function suggest(value) {
        const [local,domain='']=value.split('@');
        const choices=domains.filter(x=>x.startsWith(domain.toLowerCase()));
        const chips=$('#domain-buttons');
        chips.innerHTML=choices.map(x=>'<button type="button" data-do="domain" data-domain="'+x+'">@'+x+'</button>').join('');
        chips.hidden=document.activeElement?.name!=='email' || !choices.length;

    }
    function passwordHelp(input){
        const pass=input.value, checks=[pass.length>=12, /\p{L}/u.test(pass), /[0-9\p{P}\p{S}]/u.test(pass)];
        const rules=['12 caracteres','una letra','un número o símbolo'];
        $('#password-help').innerHTML='<div class="password-meter" aria-hidden="true">'+checks.map(ok=>'<span class="'+(ok?'is-good':'')+'"></span>').join('')+'</div>'+rules.map((rule,i)=>'<span class="form-rule '+(checks[i]?'good':'')+'">'+(checks[i]?icon('tick',15):'○')+' '+rule+'</span>').join('');
        input.setCustomValidity(checks.every(Boolean)?'':'Completa los requisitos de la contraseña.');
    }
    const email=$('#dialog [name=email]');
    email.onfocus=e=>suggest(e.target.value);
    email.onblur=()=>{
        if(email.dataset.domain && email.value.trim() && !email.value.includes('@')) email.value=email.value.trim()+'@'+email.dataset.domain;
    };
    suggest(''); passwordHelp($('#dialog [name=password]'));
}
export function account(consult) {
    return access(async p=>{
      const first=p.name?.split(' ')[0]||'Hola';
      const initials=p.name?.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'TA';
      const completed=['name','email','phone','address','family','insurance'].filter(k=>p[k]&&p[k]!=='No lo sé').length;
      const pct=Math.round(completed/6*100);
      let all=[],failed=false;
      const loading='<div class="account-loading"><span class="busy-spinner"></span> Cargando tu actividad…</div>';
      const header='<div class="account-hero"><div class="account-avatar">'+esc(initials)+'</div><div><p>Tu espacio personal</p><h3>Hola, '+esc(first)+'</h3><span>'+esc(p.email)+'</span></div><button class="account-edit" data-do="edit">'+icon('person',19)+' Editar perfil</button></div>';
      const menu='<nav class="account-nav" aria-label="Secciones de Mi cuenta"><button data-do="overview" aria-current="page">'+icon('heart',20)+' Resumen</button><button data-do="personal">'+icon('person',20)+' Mis datos</button><button data-do="family">'+icon('people',20)+' Familia y seguro</button><button data-do="consult">'+icon('calendar',20)+' Mis visitas</button><button data-action="favorites">'+icon('star',20)+' Favoritos</button><button data-do="settings">'+icon('accessibility',20)+' Preferencias</button></nav>';
      const shell='<div class="account-dashboard">'+header+'<div class="account-layout">'+menu+'<div id="account-pane" class="account-pane">'+loading+'</div></div></div>';
      function pane(name,html){const el=$('#account-pane');if(!el)return;el.innerHTML=html;for(const b of document.querySelectorAll('.account-nav [data-do]')){if(b.dataset.do===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}}
      function overview(){const active=all.filter(v=>v.kind==='visit'&&v.status!=='Cancelada'),next=active.filter(v=>v.slot&&new Date(v.slot+'-05:00')>=new Date()).sort((a,b)=>a.slot.localeCompare(b.slot))[0];const loc=next&&facilities.find(c=>c.id===next.center);pane('overview','<div class="account-section-title"><h3>Resumen de tu cuenta</h3><p>Organiza tu atención de principio a fin.</p></div><div class="account-stats"><div><span class="tile">'+icon('calendar',20)+'</span><strong>'+active.length+'</strong><small>Visitas guardadas</small></div><div><span class="tile">'+icon('people',20)+'</span><strong>'+(p.family?1:0)+'</strong><small>Acompañantes</small></div><div><span class="tile">'+icon('medal',20)+'</span><strong>'+pct+'%</strong><small>Perfil completo</small></div></div>'+(failed?'<p class="notice">No se pudo cargar el historial. Vuelve a intentarlo desde Mis visitas.</p>':'')+'<div class="account-feature"><span class="tile">'+icon('calendar',26)+'</span><div><h3>'+(loc?esc(loc.name):'Tu próxima visita')+'</h3><p>'+(loc?esc(next.slot.replace('T',' ')+' · '+next.service):'Prepara una visita y guarda la información en tu cuenta.')+'</p></div><button class="btn primary" '+(loc?'data-do="consult"':'data-action="book"')+'>'+(loc?'Ver visitas':'Preparar visita')+'</button></div><div class="account-progress"><div><h3>Completa tu perfil</h3><strong>'+pct+'%</strong></div><progress value="'+pct+'" max="100" aria-label="Perfil completado"></progress><p>Agrega tu información para preparar visitas con mayor facilidad.</p>'+btn('Completar mi perfil','edit')+'</div><div class="account-links"><button data-action="requirements">'+icon('list',20)+' Ver requisitos '+icon('right',16)+'</button><button data-action="locate">'+icon('pin',20)+' Buscar una sede cercana '+icon('right',16)+'</button></div>');}
      view('Mi cuenta',shell,{overview,personal:()=>pane('personal','<h3>Mis datos personales</h3>'+fact([['Nombre',p.name],['Correo',p.email],['Celular',p.phone],['Residencia',p.address]])+btn('Editar mis datos','edit','primary')),family:()=>pane('family','<h3>Acompañamiento y cobertura</h3>'+fact([['Familiar o acompañante',p.family],['Cobertura',p.insurance],['Entidad',p.provider],['Plan',p.plan]])+btn('Actualizar información','edit','primary')),settings:()=>pane('settings','<h3>Preferencias y privacidad</h3><p>Tu perfil y tus visitas son privados. Las opiniones que decidas publicar son públicas.</p><div class="account-links"><button data-do="appearance">'+icon('accessibility',20)+' Ajustar apariencia y lectura '+icon('right',16)+'</button><button data-action="privacy">'+icon('medal',20)+' Privacidad de mi cuenta '+icon('right',16)+'</button></div>'+btn('Cerrar sesión','logout')),consult,edit:()=>editProfile(p,consult),appearance:()=>{document.querySelector('#dialog-close').click();setTimeout(()=>document.querySelector('#reading').click(),180);},logout:async()=>{if(cloudEnabled)await logoutCloud();else db.session.clear();location.reload();}});
      try{all=await db.appointments(p.emailKey);}catch{failed=true;}
      if($('#account-pane')?.querySelector('.account-loading'))overview();
    },{action:'account'});
}

function editProfile(p,consult){
 view('Editar mi perfil','<form class="stack">'+field('name','Nombres y apellidos',p.name,'required maxlength="150"')+field('phone','Celular (opcional)',p.phone,'maxlength="22" type="tel"')+field('address','Distrito o residencia (opcional)',p.address,'maxlength="140"')+field('family','Acompañante (opcional)',p.family,'maxlength="90"')+select('insurance','Cobertura',insuranceOptions,p.insurance||'No lo sé')+field('provider','Entidad aseguradora (opcional)',p.provider,'maxlength="100"')+field('plan','Plan (opcional)',p.plan,'maxlength="100"')+'<button class="btn primary">Guardar cambios</button>'+btn('Volver a mi cuenta','back')+'</form>',{back:()=>account(consult),submit:async e=>{const f=formData(e.target);if(!f.name.trim())return error('Indica tu nombre.');if(cloudEnabled)state.user=await updateCloudDetails(f);else{await db.updateLocalProfile(p.emailKey,f);state.user=await db.profile(p.emailKey);}account(consult);}});
}
