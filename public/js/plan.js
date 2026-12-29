import {coverageState} from './coverage.js';
// La fecha corresponde solo a la instrucción enlazada, no a la agenda de la sede.
export const channels = {
    'hospital-maria-auxiliadora': ['Citas presenciales y telecitas','https://www.gob.pe/institucion/hma/campa%C3%B1as/115212-tramita-tu-cita-medica-al-telf-217-1900-segun-el-cronograma-vigente'],
    'hospital-emergencias-ves': ['Cita y referencia SIS','https://www.gob.pe/institucion/heves/pages/28198-obtener-una-cita-en-el-hospital'],
    'policlinico-los-proceres': ['Citas en la red EsSalud','https://www.gob.pe/277-sacar-una-cita-medica-en-essalud'],
    'centro-medico-mapfre-surco': ['Central de citas MAPFRE','https://www.mapfre.com.pe/centros-medicos/']
};
export const patients = [['self','Para mí'],['family','Para un familiar adulto'],['senior','Para un adulto mayor que acompaño'],['child','Para un menor']];
export const stages = [['first','Primera consulta'],['follow','Control'],['procedure','Examen o procedimiento']];
const preparation = {
    SIS:'Con el DNI o carné de extranjería del paciente, revisa en Conect@SIS su afiliación y centro asignado.',
    EsSalud:'Comprueba el centro asignado al paciente. Si allí no ofrecen la especialidad, consulta cómo gestionar la referencia.',
    EPS:'Revisa la red del plan de tu EPS. Pregunta por el copago de este servicio y si requiere autorización.',
    'Seguro privado':'Consulta en tu póliza si corresponde atención directa o reembolso y qué comprobantes conservar.',
    'Pago directo':'Pide el precio de la atención y confirma qué incluye antes de pagar. Consulta si cobran los controles aparte.',
    SOAT:'Si hubo un accidente de tránsito, indica ese motivo y consulta cómo identificar el caso con la placa o la aseguradora.',
    SCTR:'Identifica con el empleador la aseguradora de riesgos laborales y consulta cómo presentar el reporte del accidente.',
    'No lo sé':'Consulta el seguro del paciente en SUSALUD. Vuelve a elegir la cobertura cuando la identifiques.'
};
const companion = {
    self:'Pregunta qué documento de identidad debes presentar.',
    family:'Confirma si puedes hacer el trámite por tu familiar y si debes llevar una autorización y ambos documentos.',
    senior:'Consulta si puedes gestionar el turno por tu familiar, qué documentos piden a ambos y dónde está el ingreso accesible.',
    child:'Consulta qué documento del menor aceptan y quién puede acompañarlo o autorizar la atención.'
};
function serviceQuestion(s) {
    if (!s) return 'Elige una sede y un servicio para ver qué consultar en admisión.';
    if (/Vacunación/.test(s)) return '¿Hay dosis para la edad del paciente y se necesita el carné de vacunación?';
    if (/Terapia|rehabilitación/.test(s)) return '¿Se agenda una evaluación o una serie de sesiones? ¿Aceptan una orden externa?';
    return ({
        'Oftalmología':'¿Debo llevar mis lentes o una receta anterior? ¿Necesitaré acompañante al salir?',
        'Cardiología':'¿Debo llevar electrocardiogramas o informes previos a la consulta?',
        'Laboratorio clínico':'¿Qué orden aceptan, cómo debo prepararme y hasta qué hora toman muestras?',
        'Ecografía':'¿Qué preparación indica la sede para el tipo de ecografía de mi orden?',
        'Mamografía':'¿Debo presentar la orden y las imágenes de estudios anteriores?',
        'Pediatría':'¿Qué edades atienden y debo llevar el carné de crecimiento?',
        'Geriatría':'¿Conviene llevar la lista de medicamentos y acudir con un familiar?',
        'Medicina general':'¿El turno se solicita el mismo día o con anticipación?',
        'Odontología':'¿La evaluación y el tratamiento se programan por separado?',
        'Cirugía general':'¿El turno es para evaluación quirúrgica o para programar una intervención?'
    })[s] || '¿Qué documentos o estudios previos solicita '+s+' para esta atención?';
}
export function plan(site,{mode,service,stage,who}) {
    const known=mode && mode!=='No lo sé';
    const mismatch=Boolean(site && known && coverageState(site,mode)==='unknown');
    const steps=[];
    if (mode) steps.push(preparation[mode]);
    if(mismatch) steps.push('El directorio solo registra '+site.modes.join(', ')+' en esta sede. Confirma si acepta '+mode+' antes de viajar.');
    else if(site) {
        if(site.id==='hospital-emergencias-ves' && mode==='SIS' && stage!=='procedure'){
            steps.push(stage==='follow'?'El médico del hospital registra tu control en lista de espera. El hospital te avisará la fecha y hora.':'El hospital pide DNI, afiliación SIS, pertenecer a su jurisdicción y referencia activa. Solicita evaluación en tu centro y verifica que registre el pedido en REFCON.');
        } else if(site.id==='hospital-maria-auxiliadora' && stage!=='procedure'){
            if(stage==='first') steps.push('Consulta en tu centro de salud cómo obtener la referencia para la primera atención.');
            if(['Cardiología','Cirugía general'].includes(service)) steps.push('La cita de '+service+' se tramita presencialmente. Consulta el cronograma antes de ir a admisión.');
            else if(stage==='follow') steps.push(['Urología','Psiquiatría','Medicina física y rehabilitación'].includes(service)?'Confirma el control directamente con el servicio de '+service+'.':'Consulta el cronograma de telecitas al (01) 217-1900.');
        } else {
            if(site.id==='centro-medico-mapfre-surco') steps.push('Llama al (01) 213-3333, opción 2. Indica que buscas la sede Surco.');
            if(stage==='procedure') steps.push('Pregunta si la orden necesita autorización y solicita las instrucciones escritas del examen o procedimiento.');
            else if(stage==='follow') steps.push('Consulta si el profesional dejó registrado tu próximo control y qué resultados tienes que llevar.');
            else steps.push(site.type==='Hospital'?'Confirma si necesitas una referencia para la primera cita.':'Pregunta si debes abrir una historia clínica y dónde registrarte al llegar.');
        }
    }
    steps.push(companion[who] || companion.self,serviceQuestion(service));
    return {mismatch,steps};
}
