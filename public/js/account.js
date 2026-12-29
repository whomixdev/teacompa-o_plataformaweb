import {cloudEnabled,currentProfile,registerCloud,loginCloud,googleCloud,logoutCloud,resetCloud,newPasswordCloud,updateCloudDetails} from './cloud.js?v=20261229-2';
import * as db from './storage.js?v=20261229-2';
import { demo, centers } from './data.js';
import { facilities } from './facilities.js';
import { insuranceOptions, essaludPlans } from './coverage.js';
import { $, view, btn, field, formData, select, error, state, fact, esc, enhanceControls } from './ui.js?v=20261229-2';
import {icon} from './icons.js?v=20261229-2';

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
    const notice=cloudEnabled?'Accede a tus visitas desde cualquier dispositivo.':'Modo local: prueba la cuenta y las visitas con datos ficticios. Los datos quedan únicamente en este navegador.';
    view('Iniciar sesión','<div class="login-intro">'+icon('medal',24)+'<span>'+notice+'</span></div><form class="stack">'+field('email','Correo electrónico','','type="email" required autocomplete="username" placeholder="nombre@correo.com"')+field('password','Contraseña','','type="password" required autocomplete="current-password" placeholder="Tu contraseña"')+(cloudEnabled?'<button class="text-btn" type="button" data-do="reset">¿Olvidaste tu contraseña?</button>':'')+'<button type="submit" class="btn primary">Iniciar sesión</button></form><div class="auth-actions">'+(cloudEnabled?btn('Continuar con Google','google'):'')+btn('Crear una cuenta gratuita','register')+'</div>'+(!cloudEnabled?'<details class="auth-testing"><summary>Cuentas para probar la plataforma</summary><p class="micro">Perfiles ficticios para la demostración.</p><div class="actions">'+btn('Ejemplo Juan','demo')+btn('Ejemplo María','demo2')+'</div></details>':''),{
        register:()=>registration(target),demo:async()=>{await db.seed();enter(await db.profile(demo.email),target);},demo2:async()=>{await db.seed();enter(await db.profile(db.demo2.email),target);},
        google:()=>googleCloud(),reset:async()=>{const email=$('#dialog [name=email]');if(!email.value||!email.checkValidity())return error('Escribe tu correo electrónico.');await resetCloud(email.value);view('Recuperar contraseña','<p>Si existe una cuenta, recibirás un enlace para recuperar tu contraseña.</p>');},
        async submit(e){const f=formData(e.target),p=cloudEnabled?await loginCloud(f.email,f.password):await db.signIn(f.email,f.password);if(!p)return error('Revisa el correo y la contraseña.');enter(p,target);}

    });
}
const domains=['gmail.com','hotmail.com','outlook.com','yahoo.com','icloud.com'];
function registration(target) {
    view('Registrarme gratis','<p class="sub">Guarda tu perfil, tus familiares y las visitas que preparas. '+(cloudEnabled?'Accede desde cualquier dispositivo.':'Modo local: utiliza datos ficticios; solo se conservan en este navegador.')+'</p><form class="stack"><div class="form-grid">' + field('first','Nombres','','required maxlength="70" autocomplete="given-name"') + field('last','Apellidos','','required maxlength="80" autocomplete="family-name"') + field('email','Correo electrónico','','type="email" required autocomplete="email" maxlength="150" placeholder="nombre@correo.com"') + '<div id="domain-buttons" class="domain-buttons full" aria-label="Terminaciones de correo" hidden></div>' + field('password','Contraseña','','type="password" required minlength="12" maxlength="128" autocomplete="new-password" placeholder="Mínimo 12 caracteres" aria-describedby="password-help"') + '</div><div id="password-help" class="form-rules" role="status"></div><div class="form-grid">' + '<div class="site-picker-field"><label for="register-phone">Celular (opcional)</label><div class="phone-wrap"><span>+51</span><input id="register-phone" name="phone" type="tel" maxlength="9" inputmode="numeric" autocomplete="tel-national" placeholder="999 999 999" pattern="[0-9]{9}"></div></div>' + field('address','Residencia (opcional)','','maxlength="140" autocomplete="street-address"') + field('family','Familiar o acompañante (opcional)','','maxlength="90"') + select('insurance','Seguro o forma de pago',insuranceOptions,'No lo sé') + '</div><div id="plan-fields" class="form-grid"></div><button class="btn primary">Crear cuenta gratuita</button></form><div class="actions">' + btn('Ya tengo una cuenta','login') + '</div>',{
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
    access(p=>view('Mi cuenta','<div class="profile-head"><span class="tile">'+icon('person',25)+'</span><span><strong>'+esc(p.name)+'</strong><br><small>'+esc(p.email)+'</small></span></div>'+ fact([['Nombre',p.name],['Correo',p.email],['Celular',p.phone],['Residencia',p.address],['Familiar',p.family],['Seguro',p.insurance],['Entidad',p.provider],['Plan',p.plan],['Última atención',p.lastVisit],['Sede de referencia',facilities.find(s=>s.id===p.site)?.name || centers.find(s=>s.id===p.site)?.name]].filter(([,v])=>v)) + '<div class="actions">'+btn('Consultar mis citas','consult','primary')+btn('Editar perfil','edit')+'<button class="btn outline" data-action="favorites">Mis sedes favoritas</button>'+btn('Cerrar sesión','logout')+'</div>',{consult,edit:()=>editProfile(p,consult),logout:async()=>{if(cloudEnabled)await logoutCloud();else db.session.clear();location.reload();}}),{action:'account'});
}

function editProfile(p,consult){
 view('Editar mi perfil','<form class="stack">'+field('name','Nombres y apellidos',p.name,'required maxlength="150"')+field('phone','Celular (opcional)',p.phone,'maxlength="22" type="tel"')+field('address','Distrito o residencia (opcional)',p.address,'maxlength="140"')+field('family','Acompañante (opcional)',p.family,'maxlength="90"')+select('insurance','Cobertura',insuranceOptions,p.insurance||'No lo sé')+'<button class="btn primary">Guardar cambios</button></form>',{submit:async e=>{const f=formData(e.target);if(!f.name.trim())return error('Indica tu nombre.');if(cloudEnabled)state.user=await updateCloudDetails(f);else{await db.updateLocalProfile(p.emailKey,f);state.user=await db.profile(p.emailKey);}account(consult);}});
}
