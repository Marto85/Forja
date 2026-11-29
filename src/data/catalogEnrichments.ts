import type { EquipmentTag, Exercise, MuscleSubzoneId } from '../types/workout';

const HEVY_NAME_OVERRIDES: Record<string, string> = {
  'ex-cruces-polea-alta': 'Cruces Altos (Polea)',
  'ex-cruces-polea-baja': 'Cruces Bajos (Polea)',
  'ex-press-polea-media': 'Press de Pecho de Pie (Polea)',
  'ex-jalon-triceps-barra-v': 'Jalón de Tríceps Barra V (Polea)',
};

export function formatHevyStyleName(
  ex: Pick<Exercise, 'id' | 'name' | 'equipment' | 'equipmentTag' | 'zone'>
): string {
  if (HEVY_NAME_OVERRIDES[ex.id]) return HEVY_NAME_OVERRIDES[ex.id];

  let suffix = '';
  if (ex.equipment === 'barra') {
    if (/barra z/i.test(ex.name)) suffix = 'Barra Z';
    else if (/hexagonal|trap bar/i.test(ex.name)) suffix = 'Barra Hexagonal';
    else suffix = 'Barra';
  } else if (ex.equipment === 'mancuerna') {
    suffix = 'Mancuerna';
  } else if (ex.equipment === 'pesa_rusa') {
    suffix = 'Pesa Rusa';
  } else if (ex.equipment === 'disco') {
    suffix = 'Disco';
  } else if (ex.equipment === 'maquina') {
    if (ex.equipmentTag === 'cable') suffix = 'Polea';
    else if (ex.equipmentTag === 'smith') suffix = 'Máquina Smith';
    else suffix = 'Máquina';
  } else if (ex.equipment === 'otro') {
    if (ex.equipmentTag === 'band') suffix = 'Banda';
    else if (ex.equipmentTag === 'bodyweight' && ex.zone !== 'movilidad') {
      suffix = 'Peso Corporal';
    }
  }

  if (!suffix) return ex.name;

  const base = ex.name
    .replace(/\s*\(Cable\)/gi, '')
    .replace(/\s*\(Máquina de Remo\)/gi, '')
    .replace(/\s+en Máquina Smith/gi, '')
    .replace(/\s+en Máquina\s*\(Palanca\)/gi, '')
    .replace(/\s+en Máquina/gi, '')
    .replace(/\s+en Polea Alta/gi, '')
    .replace(/\s+en Polea Baja/gi, '')
    .replace(/\s+en Polea Media/gi, '')
    .replace(/\s+en Polea/gi, '')
    .replace(/\s+con Barra Hexagonal\s*\(Trap Bar\)/gi, '')
    .replace(/\s+con Barra Z/gi, '')
    .replace(/\s+con Barra/gi, '')
    .replace(/\s+con Mancuernas/gi, '')
    .replace(/\s+con Mancuerna/gi, '')
    .replace(/\s+con Pesa Rusa/gi, '')
    .replace(/\s+con Banda Elástica/gi, '')
    .replace(/\s+con Banda/gi, '')
    .replace(/\s+con Disco/gi, '')
    .replace(/\s+de Disco/gi, '')
    .trim();

  return `${base} (${suffix})`;
}

export const EQUIPMENT_TAG_OVERRIDES: Record<string, EquipmentTag> = {
  // Máquina -> Polea
  'ex-cruces-polea-alta': 'cable',
  'ex-jalon-pecho-polea': 'cable',
  'ex-remo-polea-baja': 'cable',
  'ex-pullover-banda': 'cable',
  'ex-vuelos-laterales-polea': 'cable',
  'ex-facepull-polea': 'cable',
  'ex-curl-polea-baja': 'cable',
  'ex-extension-triceps-polea': 'cable',
  'ex-patada-gluteo-polea': 'cable',
  'ex-crunch-polea': 'cable',
  'ex-pallof-press-polea': 'cable',
  'ex-cruces-polea-baja': 'cable',
  'ex-jalon-agarre-estrecho': 'cable',
  'ex-pullover-polea-soga': 'cable',
  'ex-elevaciones-frontales-polea': 'cable',
  'ex-rotacion-torso-maquina': 'cable',
  'ex-jalon-supino': 'cable',
  'ex-rotacion-externa-polea': 'cable',
  'ex-remo-cuello-polea': 'cable',
  'ex-extension-triceps-polea-cabeza': 'cable',
  'ex-extension-triceps-unilateral-polea': 'cable',
  'ex-curl-bayesiano-polea': 'cable',
  'ex-curl-martillo-soga': 'cable',
  'ex-curl-muneca-polea': 'cable',
  'ex-pull-through-polea': 'cable',

  // Máquina -> Smith
  'ex-press-inclinado-smith': 'smith',
  'ex-press-plano-smith': 'smith',
  'ex-press-hombros-smith': 'smith',
  'ex-sentadilla-smith': 'smith',
  'ex-remo-smith': 'smith',
  'ex-encogimientos-smith': 'smith',
  'ex-bulgara-smith': 'smith',
  'ex-zancadas-smith': 'smith',
  'ex-gemelos-smith': 'smith',

  // Máquina -> Palanca / Máquina guiada
  'ex-press-pecho-maquina': 'lever',
  'ex-peck-deck': 'lever',
  'ex-remo-maquina-hammer': 'lever',
  'ex-press-hombros-maquina': 'lever',
  'ex-fondos-maquina': 'lever',
  'ex-prensa-45': 'lever',
  'ex-sillon-cuadriceps': 'lever',
  'ex-camilla-femoral-acostado': 'lever',
  'ex-abduccion-maquina': 'lever',
  'ex-aduccion-maquina': 'lever',
  'ex-gemelos-maquina-pie': 'lever',
  'ex-posterior-maquina': 'lever',
  'ex-curl-predicador-maquina': 'lever',
  'ex-sentadilla-hack': 'lever',
  'ex-femoral-sentado-maquina': 'lever',
  'ex-gemelos-sentado-maquina': 'lever',
  'ex-crunch-maquina': 'lever',
  'ex-press-inclinado-maquina': 'lever',
  'ex-press-declinado-maquina': 'lever',
  'ex-remo-t-maquina': 'lever',
  'ex-jalon-maquina': 'lever',
  'ex-vuelos-laterales-maquina': 'lever',
  'ex-extension-triceps-maquina': 'lever',
  'ex-prensa-horizontal': 'lever',
  'ex-gemelos-prensa-45': 'lever',
  'ex-elevaciones-silla-romana': 'lever',
  'ex-extension-cuadriceps-unilateral': 'lever',

  // Otro -> Banda
  'ex-flexiones-banda': 'band',
  'ex-pajaros-banda': 'band',
  'ex-monster-walk-banda': 'band',
  'ex-rotacion-externa-banda': 'band',

  // Otro -> Peso Corporal
  'ex-dominadas': 'bodyweight',
  'ex-hiperextensiones': 'bodyweight',
  'ex-plancha-frontal': 'bodyweight',
  'ex-fondos-paralelas': 'bodyweight',
  'ex-flexiones-brazos': 'bodyweight',
  'ex-dominadas-supinas': 'bodyweight',
  'ex-fondos-entre-bancos': 'bodyweight',
  'ex-curl-nordico': 'bodyweight',
  'ex-subida-cajon': 'bodyweight',
  'ex-giro-ruso': 'bodyweight',
  'ex-crunch-inverso': 'bodyweight',
  'ex-plancha-lateral': 'bodyweight',
  'ex-dead-bug': 'bodyweight',
  'ex-salto-cajon-frontal': 'bodyweight',
  'ex-salto-cajon-lateral': 'bodyweight',
};

export const SECONDARY_SUBZONE_OVERRIDES: Record<string, MuscleSubzoneId[]> = {
  'ex-vuelos-laterales-polea': ['deltoides_anterior', 'espalda_alta'],
  'ex-extension-triceps-polea': ['antebrazos'],
  'ex-press-frances-mancuernas': ['antebrazos'],
  'ex-sillon-cuadriceps': ['estabilidad'],
  'ex-aduccion-maquina': ['gluteos'],
  'ex-gemelos-maquina-pie': ['estabilidad'],
  'ex-elevaciones-frontales-mancuernas': ['deltoides_lateral', 'pecho_superior'],
  'ex-elevaciones-frontales-polea': ['deltoides_lateral', 'pecho_superior'],
  'ex-curl-concentrado': ['antebrazos'],
  'ex-curl-muneca-barra': ['biceps'],
  'ex-extension-tras-nuca-mancuerna': ['antebrazos'],
  'ex-patada-triceps-mancuerna': ['deltoides_posterior'],
  'ex-gemelos-sentado-maquina': ['estabilidad'],
  'ex-crunch-maquina': ['oblicuos'],
  'ex-vuelos-laterales-maquina': ['deltoides_anterior', 'espalda_alta'],
  'ex-curl-muneca-mancuernas': ['biceps'],
  'ex-press-frances-barra-z': ['antebrazos'],
  'ex-extension-triceps-maquina': ['antebrazos'],
  'ex-gemelos-prensa-45': ['estabilidad'],
  'ex-gemelos-smith': ['estabilidad'],
  'ex-extension-triceps-unilateral-polea': ['antebrazos'],
  'ex-curl-muneca-polea': ['biceps'],
  'ex-gemelos-barra-pie': ['estabilidad'],
  'ex-extension-cuadriceps-unilateral': ['estabilidad'],
  'ex-agarre-disco': ['espalda_alta'],
  'ex-cuello-disco-prono': ['estabilidad'],
  'ex-cuello-disco-supino': ['espalda_alta'],
};

export const INSTRUCTION_OVERRIDES: Record<string, string[]> = {
  'ex-press-declinado-agarre-ancho': [
    'Usá un agarre más ancho que los hombros en banco declinado.',
    'Bajá la barra de forma controlada hacia la parte inferior del pectoral.',
    'Empujá firme hacia arriba manteniendo las escápulas retraídas.',
  ],
  'ex-dominadas-supinas': [
    'Agarrá la barra con las palmas mirando hacia vos al ancho de los hombros.',
    'Subí llevando el pecho hacia la barra y activando dorsales y bíceps.',
    'Bajá controlando el peso hasta extender los brazos por completo.',
  ],
  'ex-jalon-supino': [
    'Agarrá la barra con palmas hacia vos al ancho de los hombros.',
    'Llevá la barra a la parte alta del pecho sacando pecho y bajando hombros.',
    'Subí de forma controlada estirando el dorsal sin balancear el torso.',
  ],
  'ex-rack-pull': [
    'Colocá la barra en los soportes a la altura de las rodillas.',
    'Mantené la espalda neutra, activá el core y empujá el suelo con los pies.',
    'Extendé la cadera bloqueando glúteos arriba y bajá controlado.',
  ],
  'ex-remo-t-unilateral': [
    'Colocate de costado a la barra anclada con torso inclinado y espalda recta.',
    'Tirá llevando el codo hacia la cadera y apretando el dorsal.',
    'Bajá lento permitiendo un buen estiramiento del dorsal sin rotar el tronco.',
  ],
  'ex-rotacion-externa-polea': [
    'Pegá el codo al costado del cuerpo flexionado a 90°.',
    'Rotá el antebrazo hacia afuera resistiendo la tensión de la polea.',
    'Volvé despacio al centro manteniendo el hombro estable y abajo.',
  ],
  'ex-rotacion-externa-banda': [
    'Sujetá la banda con los codos a 90° pegados a los costados del torso.',
    'Abrí los antebrazos rotando externamente los hombros sin separar los codos.',
    'Regresá lento a la posición inicial manteniendo tensión en la banda.',
  ],
  'ex-vuelos-y-rotacion-mancuernas': [
    'Incliná el torso hacia adelante manteniendo la espalda neutra.',
    'Abrí los brazos en diagonal rotando los pulgares hacia arriba.',
    'Bajá de forma controlada enfocando el deltoides posterior y manguito.',
  ],
  'ex-elevacion-frontal-disco': [
    'Sujetá un disco por los costados frente a los muslos con codos semiflexionados.',
    'Subilo hasta la altura de los ojos sin balancear el torso ni encoger hombros.',
    'Descendé en 2 segundos manteniendo la tensión en el deltoides anterior.',
  ],
  'ex-remo-cuello-polea': [
    'Sujetá la barra o soga en polea baja con los brazos extendidos.',
    'Tirá hacia la zona alta del pecho/mentón abriendo los codos hacia los lados.',
    'Controlá el regreso sin encoger los trapecios ni arquear la espalda.',
  ],
  'ex-extension-triceps-polea-cabeza': [
    'De espaldas a la polea con soga, incliná el torso hacia adelante.',
    'Extendé los brazos por encima de la cabeza manteniendo los codos fijos.',
    'Flexioná al máximo atrás para estirar la cabeza larga del tríceps.',
  ],
  'ex-extension-triceps-unilateral-polea': [
    'Pegá el codo al costado del cuerpo tomando el estribo con un brazo.',
    'Extendé el brazo hacia abajo hasta bloquear el codo y apretá 1 segundo.',
    'Subí controlado manteniendo el hombro quieto durante toda la serie.',
  ],
  'ex-fondos-entre-bancos': [
    'Apoyá las manos en el borde del banco y extendé las piernas al frente.',
    'Bajá flexionando los codos hacia atrás hasta que los brazos queden a 90°.',
    'Empujá con fuerza hasta extender los codos sin hundir los hombros.',
  ],
  'ex-curl-bayesiano-polea': [
    'De espaldas a la polea baja, dejá que el cable lleve tu brazo levemente atrás.',
    'Flexioná el codo manteniendo el brazo detrás del torso durante todo el curl.',
    'Bajá lento aprovechando la tensión continua en máximo estiramiento.',
  ],
  'ex-curl-martillo-soga': [
    'Sujetá la soga con agarre neutro (palmas enfrentadas) desde la polea baja.',
    'Subí flexionando los codos sin despegarlos del costado del cuerpo.',
    'Descendé de manera controlada evitando el balanceo del torso.',
  ],
  'ex-curl-zottman': [
    'Subí las mancuernas con agarre supino (palmas arriba) contrayendo el bíceps.',
    'En la parte superior, rotá las muñecas a agarre prono (palmas abajo).',
    'Bajá lentamente en 3 segundos para trabajar braquiorradial y antebrazos.',
  ],
  'ex-curl-scott-invertido': [
    'Apoyá los brazos en el banco Scott con barra y agarre prono (palmas abajo).',
    'Subí controlado enfocando el braquiorradial y la parte externa del brazo.',
    'Bajá hasta casi extender por completo sin perder tensión muscular.',
  ],
  'ex-curl-scott-unilateral-mancuerna': [
    'Apoyá un brazo firme sobre la almohadilla inclinada del banco Scott.',
    'Subí la mancuerna contrayendo el bíceps sin levantar el codo ni el hombro.',
    'Bajá en 2–3 segundos completando el recorrido con control.',
  ],
  'ex-curl-muneca-polea': [
    'Apoyá los antebrazos sobre los muslos o un banco frente a la polea baja.',
    'Flexioná las muñecas hacia arriba llevando la barra hacia vos.',
    'Bajá despacio dejando que los dedos se abran levemente sin soltar.',
  ],
  'ex-rodillo-antebrazos': [
    'Sostené el rodillo al frente con los brazos extendidos a la altura de los hombros.',
    'Enrollá la cuerda girando alternadamente las muñecas hasta subir el peso.',
    'Desenrollá de forma controlada resistiendo la gravedad hasta abajo.',
  ],
  'ex-good-morning-barra': [
    'Colocá la barra sobre la espalda alta y mantené las rodillas semiflexionadas.',
    'Empujá la cadera hacia atrás inclinando el torso con la espalda neutra.',
    'Extendé la cadera con fuerza desde isquios y glúteos para volver arriba.',
  ],
  'ex-curl-nordico': [
    'Fijá los tobillos bajo un soporte acolchado y mantené la cadera alineada.',
    'Bajá el torso recto frenando la caída todo lo posible con los isquiotibiales.',
    'Empujá suavemente con las manos al llegar al suelo si hace falta para subir.',
  ],
  'ex-pull-through-polea': [
    'De espaldas a la polea baja con la soga entre las piernas, da un paso al frente.',
    'Empujá la cadera hacia atrás manteniendo la espalda recta y rodillas suaves.',
    'Extendé la cadera hacia adelante apretando fuerte los glúteos al subir.',
  ],
  'ex-peso-muerto-piernas-rigidas': [
    'Con las rodillas casi extendidas, sostené la barra pegada a los muslos.',
    'Bajá la barra por delante manteniendo la espalda neutra hasta sentir estiramiento.',
    'Subí empujando la cadera hacia adelante y activando isquios y glúteos.',
  ],
  'ex-zancadas-caminando-barra': [
    'Colocá la barra sobre los trapecios y da una zancada amplia hacia adelante.',
    'Bajá la rodilla trasera cerca del suelo manteniendo el torso erguido.',
    'Empujá con el talón delantero para avanzar al siguiente paso de forma continua.',
  ],
  'ex-subida-cajon': [
    'Apoyá todo el pie sobre el cajón manteniendo el torso ligeramente inclinado.',
    'Subí empujando exclusivamente con esa pierna sin impulsarte desde abajo.',
    'Bajá controlado en 2 segundos manteniendo la rodilla alineada.',
  ],
  'ex-subida-cajon-barra': [
    'Colocá la barra sobre los trapecios y apoyá un pie firme sobre el cajón.',
    'Subí empujando desde el talón hasta extender la cadera arriba.',
    'Controlá el descenso con la misma pierna antes de alternar o repetir.',
  ],
  'ex-sentadilla-sissy': [
    'Sujetate de un soporte con una mano y elevá levemente los talones.',
    'Llevá las rodillas bien hacia adelante inclinando el torso atrás en línea recta.',
    'Extendé fuerte contrayendo los cuádriceps para regresar arriba.',
  ],
  'ex-gemelos-barra-pie': [
    'Parate con las puntas de los pies sobre un disco o step y la barra en la espalda.',
    'Bajá los talones al máximo para estirar bien los gemelos.',
    'Subí explosivo haciendo una pausa de 1 segundo en la contracción máxima.',
  ],
  'ex-extension-cuadriceps-unilateral': [
    'Ajustá el respaldo del sillón y trabajá una pierna por vez.',
    'Extendé la rodilla por completo apretando el cuádriceps arriba.',
    'Bajá en 2–3 segundos controlando el peso en todo el recorrido.',
  ],
  'ex-sentadilla-cajon': [
    'Colocá un cajón detrás tuyo a la altura deseada y bajá llevando cadera atrás.',
    'Sentate controlado sobre el cajón haciendo una breve pausa sin rebotar.',
    'Subí explosivamente empujando el suelo con toda la planta del pie.',
  ],
  'ex-sentadilla-zercher': [
    'Sostené la barra en el pliegue de los codos pegada al torso con manos juntas.',
    'Bajá en sentadilla profunda manteniendo el pecho alto y la espalda erguida.',
    'Empujá fuerte con piernas y core para volver a la vertical.',
  ],
  'ex-giro-ruso': [
    'Sentado con el torso inclinado atrás a 45° y pies apoyados o elevados.',
    'Rotá el torso de lado a lado llevando los hombros en cada giro.',
    'Podés sostener un disco o mancuerna para aumentar la resistencia.',
  ],
  'ex-rueda-abdominal': [
    'De rodillas sobre una colchoneta, sujetá la rueda con brazos extendidos.',
    'Rodá hacia adelante apretando glúteos y abdomen sin hundir la zona lumbar.',
    'Volvé traccionando desde el core hasta quedar sobre las rodillas.',
  ],
  'ex-crunch-inverso': [
    'Acostado boca arriba, flexioná las caderas a 90° con las manos a los lados.',
    'Elevá las rodillas hacia el pecho despegando suavemente la pelvis del suelo.',
    'Bajá lento controlando el abdomen sin arquear la espalda baja.',
  ],
  'ex-plancha-lateral': [
    'Apoyá el antebrazo directamente bajo el hombro con el cuerpo de costado.',
    'Elevá la cadera formando una línea recta desde la cabeza hasta los pies.',
    'Sostené el tiempo objetivo apretando oblicuos y glúteos por cada lado.',
  ],
  'ex-dead-bug': [
    'Acostado boca arriba, pegá la zona lumbar al piso y subí brazos y piernas a 90°.',
    'Extendé brazo y pierna opuestos hacia el suelo sin despegar la espalda.',
    'Volvé al centro y alterná lento manteniendo el abdomen firme.',
  ],
  'ex-agarre-disco': [
    'Sostené uno o dos discos juntos apretando con los dedos en pinza al costado.',
    'Mantené los hombros abajo y el torso firme sin apoyar el disco en la pierna.',
    'Sostené durante el tiempo objetivo sin que el disco resbale.',
  ],
  'ex-cuello-disco-prono': [
    'Acostado boca abajo en banco con la cabeza por fuera, sostené un disco liviano detrás.',
    'Bajá el mentón suavemente dejando estirar la musculatura posterior del cuello.',
    'Extendé el cuello con movimiento lento y controlado sin tirones.',
  ],
  'ex-cuello-disco-supino': [
    'Acostado boca arriba en banco, sostené un disco liviano con toalla sobre la frente.',
    'Llevá la cabeza hacia atrás con suavidad en un rango cómodo.',
    'Elevá el mentón hacia el pecho de forma lenta y controlada.',
  ],
  'ex-kb-swing': [
    'Parate con pies más anchos que los hombros y la pesa rusa al frente.',
    'Impulsá la pesa rusa con una bisagra explosiva de cadera, no con los hombros.',
    'Bloqueá glúteos y abdomen cuando la pesa llega a la altura del pecho.',
  ],
  'ex-kb-turkish-getup': [
    'Desde acostado con el brazo extendido arriba, apoyá el codo y luego la mano.',
    'Elevá la cadera, pasá la pierna atrás a media rodilla y ponete de pie mirando la pesa.',
    'Invertí exactamente los pasos de forma controlada hasta volver al suelo.',
  ],
  'ex-kb-thruster': [
    'Sostené la pesa rusa en posición de rack frente al hombro.',
    'Hacé una sentadilla profunda manteniendo el torso firme y los codos arriba.',
    'Aprovechá el impulso al subir para pressear la pesa por encima de la cabeza.',
  ],
  'ex-kb-press-alterno': [
    'Llevá dos pesas rusas a posición de rack frente a los hombros.',
    'Empujá una pesa por encima de la cabeza mientras estabilizás el core.',
    'Bajá al rack y alterná ambos brazos de forma fluida y controlada.',
  ],
  'ex-kb-remo-alterno': [
    'Incliná el torso hacia adelante con espalda firme y dos pesas en el suelo.',
    'Remá una pesa rusa hacia la cadera mientras apoyás firme el otro brazo.',
    'Alterná de lado evitando rotar los hombros o perder la postura lumbar.',
  ],
  'ex-kb-clean': [
    'Iniciá con un péndulo corto llevando la pesa rusa entre las piernas.',
    'Extendé la cadera y guiá el codo pegado al cuerpo para rotar la pesa.',
    'Recibila suave en posición de rack junto al pecho sin golpear el antebrazo.',
  ],
  'ex-kb-pistol-squat': [
    'Sostené la pesa rusa al frente con ambas manos para usarla de contrapeso.',
    'Extendé una pierna al frente y bajá en sentadilla profunda con la otra.',
    'Empujá con todo el pie para subir manteniendo la rodilla estable.',
  ],
  'ex-kb-windmill': [
    'Empujá una pesa rusa arriba y mantené el brazo bloqueado mirando la pesa.',
    'Incliná la cadera hacia el lado del brazo arriba deslizando la mano libre por la pierna.',
    'Subí contrayendo oblicuos y glúteos sin flexionar el brazo superior.',
  ],
  'ex-power-clean': [
    'Agarrá la barra al ancho de hombros con espalda firme y cadera baja.',
    'Despegá la barra y extendé cadera y tobillos explosivamente (triple extensión).',
    'Metete rápido debajo recibiendo la barra sobre los hombros en media sentadilla.',
  ],
  'ex-power-snatch': [
    'Usá un agarre bien ancho en la barra con pecho alto y espalda neutra.',
    'Realizá un tirón explosivo desde la cadera manteniendo la barra pegada al cuerpo.',
    'Recibí la barra con brazos bloqueados sobre la cabeza en un solo movimiento.',
  ],
  'ex-hang-clean': [
    'Iniciá de pie con la barra colgando justo por encima de las rodillas.',
    'Extendé explosivamente la cadera encogiendo hombros para acelerar la barra.',
    'Rota rápido los codos al frente para recibirla en el rack frontal.',
  ],
  'ex-push-press': [
    'Apoyá la barra sobre los deltoides anteriores con los codos levemente al frente.',
    'Hacé una pequeña flexión rápida de rodillas manteniendo el torso vertical.',
    'Empujá el suelo explosivamente para impulsar la barra sobre la cabeza.',
  ],
  'ex-salto-cajon-frontal': [
    'Flexioná cadera y rodillas balanceando los brazos atrás para tomar impulso.',
    'Saltá con ambos pies sobre el cajón amortiguando suavemente la caída.',
    'Extendé arriba y bajá caminando paso a paso para cuidar los tendones.',
  ],
  'ex-salto-cajon-lateral': [
    'Colocate de costado al cajón en posición atlética semiflexionada.',
    'Saltá lateralmente sobre el cajón y aterrizá estable con rodillas alineadas.',
    'Bajá con control antes de repetir el siguiente salto explosivo.',
  ],
  'ex-lanzamiento-balon-pecho': [
    'Sostené el balón medicinal a la altura del pecho con codos abiertos.',
    'Lanzalo explosivamente hacia adelante contra la pared o un compañero.',
    'Amortiguá la recepción con los brazos al volver y repetí de inmediato.',
  ],
  'ex-arrastre-trineo': [
    'Incliná el cuerpo hacia adelante con brazos extendidos o arnés ajustado.',
    'Mantené pasos cortos, rápidos y constantes empujando o arrastrando el trineo.',
    'Evitá redondear la espalda baja manteniendo el abdomen firme.',
  ],
  'ex-cinta-correr': [
    'Ajustá la velocidad e inclinación deseada antes de comenzar el bloque.',
    'Mantené una zancada natural sin agarrarte de las barandas.',
    'Registrá los minutos en "Min" y la distancia recorrida en "km".',
  ],
  'ex-bici-fija': [
    'Ajustá la altura del asiento al nivel de tu cadera para cuidar las rodillas.',
    'Regulá la resistencia para sostener la cadencia objetivo.',
    'Registrá la duración en "Min" y la distancia en "km".',
  ],
  'ex-eliptica': [
    'Apoyá toda la planta del pie en los pedales y sujetá las manijas móviles.',
    'Mantené un ritmo fluido usando brazos y piernas sin impacto articular.',
    'Registrá los minutos en "Min" y la distancia aproximada en "km".',
  ],
  'ex-remo-ergometro': [
    'Asegurá los pies en las correas y sujetá el maneral con espalda neutra.',
    'Iniciá empujando fuerte con las piernas, incliná levemente atrás y remá al pecho.',
    'Volvé extendiendo brazos, inclinando adelante y flexionando rodillas al final.',
  ],
  'ex-sogas-batalla': [
    'Colocate en media sentadilla con espalda recta y core bien activado.',
    'Generá ondas rápidas y continuas alternando ambos brazos con firmeza.',
    'Sostené la intensidad durante todo el tiempo objetivo de la serie.',
  ],
};

export const EXTRA_ALIASES: Record<string, string[]> = {
  'ex-press-banca-barra': ['bench press', 'pecho plano', 'banca'],
  'ex-press-inclinado-mancuernas': ['incline dumbbell press', 'pecho inclinado'],
  'ex-press-pecho-maquina': ['chest press machine', 'pecho en máquina'],
  'ex-cruces-polea-alta': ['cable crossover', 'cruces polea'],
  'ex-peck-deck': ['pec deck', 'mariposa', 'butterfly'],
  'ex-flexiones-banda': ['banded pushups', 'lagartijas con banda'],
  'ex-jalon-pecho-polea': ['lat pulldown', 'dorsalera'],
  'ex-remo-polea-baja': ['seated cable row', 'remo gironda'],
  'ex-remo-barra': ['barbell row', 'pendlay'],
  'ex-remo-mancuerna': ['dumbbell row', 'serrucho', 'remo a un brazo'],
  'ex-dominadas': ['pullups', 'pull ups', 'barra fija'],
  'ex-remo-maquina-hammer': ['hammer row', 'high row'],
  'ex-hiperextensiones': ['back extensions', 'lumbares en banco'],
  'ex-pullover-banda': ['straight arm pulldown', 'pullover en polea'],
  'ex-press-militar-barra': ['overhead press', 'ohp', 'military press'],
  'ex-press-hombros-mancuernas': ['dumbbell shoulder press', 'press arnold'],
  'ex-press-hombros-maquina': ['machine shoulder press'],
  'ex-vuelos-laterales-mancuernas': ['lateral raises', 'elevaciones laterales'],
  'ex-vuelos-laterales-polea': ['cable lateral raise'],
  'ex-facepull-polea': ['face pull', 'deltoides posterior polea'],
  'ex-pajaros-mancuernas': ['rear delt fly', 'vuelos posteriores'],
  'ex-pajaros-banda': ['band pull apart'],
  'ex-curl-barra-z': ['ez bar curl', 'curl biceps barra'],
  'ex-curl-mancuernas': ['dumbbell curl', 'curl alterno'],
  'ex-curl-martillo': ['hammer curl'],
  'ex-curl-polea-baja': ['cable curl', 'curl en polea'],
  'ex-extension-triceps-polea': ['triceps pushdown', 'jalón tríceps soga'],
  'ex-press-frances-mancuernas': ['skullcrusher', 'rompecráneos mancuernas'],
  'ex-fondos-maquina': ['dip machine', 'fondos asistidos'],
  'ex-sentadilla-barra': ['squat', 'back squat', 'sentadilla libre'],
  'ex-prensa-45': ['leg press', 'prensa piernas'],
  'ex-sillon-cuadriceps': ['leg extension', 'extensión de piernas'],
  'ex-zancadas-mancuernas': ['lunges', 'estocadas'],
  'ex-bulgara-mancuernas': ['bulgarian split squat', 'búlgara'],
  'ex-peso-muerto-rumano': ['romanian deadlift', 'rdl'],
  'ex-camilla-femoral-acostado': ['lying leg curl', 'femoral tumbado'],
  'ex-hip-thrust-barra': ['glute bridge', 'empuje de cadera'],
  'ex-patada-gluteo-polea': ['glute kickback', 'patada en polea'],
  'ex-abduccion-maquina': ['hip abductor', 'abductores'],
  'ex-aduccion-maquina': ['hip adductor', 'aductores'],
  'ex-monster-walk-banda': ['caminata lateral banda'],
  'ex-gemelos-maquina-pie': ['standing calf raise', 'pantorrillas de pie'],
  'ex-crunch-polea': ['cable crunch', 'abdominales en polea'],
  'ex-pallof-press-polea': ['antirotación polea'],
  'ex-plancha-frontal': ['plank', 'plancha abdominal'],
  'ex-press-inclinado-smith': ['smith incline press'],
  'ex-press-plano-smith': ['smith bench press'],
  'ex-press-declinado-barra': ['decline bench press'],
  'ex-aperturas-inclinadas-mancuernas': ['incline dumbbell fly'],
  'ex-aperturas-planas-mancuernas': ['dumbbell flyes'],
  'ex-pullover-mancuerna': ['dumbbell pullover'],
  'ex-fondos-paralelas': ['dips pecho', 'dips tríceps', 'parallel bar dip'],
  'ex-flexiones-brazos': ['pushups', 'lagartijas'],
  'ex-cruces-polea-baja': ['low cable crossover'],
  'ex-jalon-agarre-estrecho': ['v-bar pulldown', 'jalón triángulo'],
  'ex-pullover-polea-soga': ['rope straight arm pulldown'],
  'ex-remo-pendlay-barra': ['pendlay row'],
  'ex-encogimientos-barra': ['barbell shrug', 'trapecios barra'],
  'ex-encogimientos-mancuernas': ['dumbbell shrug', 'trapecios mancuernas'],
  'ex-peso-muerto-convencional': ['deadlift', 'despegue'],
  'ex-dominadas-supinas': ['chin up', 'dominadas bíceps'],
  'ex-press-arnold': ['arnold press'],
  'ex-press-hombros-smith': ['smith shoulder press'],
  'ex-elevaciones-frontales-mancuernas': ['front raise'],
  'ex-elevaciones-frontales-polea': ['front cable raise'],
  'ex-posterior-maquina': ['reverse pec deck', 'peck deck inverso'],
  'ex-remo-menton-barra': ['barra z', 'upright row', 'remo al cuello'],
  'ex-curl-predicador-barra-z': ['preacher curl', 'banco scott'],
  'ex-curl-predicador-maquina': ['machine preacher curl'],
  'ex-curl-concentrado': ['concentration curl'],
  'ex-curl-inclinado-mancuernas': ['incline dumbbell curl'],
  'ex-curl-muneca-barra': ['wrist curl', 'antebrazos barra'],
  'ex-press-banca-cerrado': ['close grip bench press', 'press cerrado'],
  'ex-extension-tras-nuca-mancuerna': ['overhead dumbbell extension'],
  'ex-patada-triceps-mancuerna': ['triceps kickback'],
  'ex-sentadilla-frontal-barra': ['front squat'],
  'ex-sentadilla-smith': ['smith squat'],
  'ex-sentadilla-hack': ['hack squat'],
  'ex-sentadilla-copa': ['goblet squat'],
  'ex-peso-muerto-sumo': ['sumo deadlift'],
  'ex-peso-muerto-rumano-mancuernas': ['dumbbell rdl'],
  'ex-femoral-sentado-maquina': ['seated leg curl'],
  'ex-gemelos-sentado-maquina': ['seated calf raise', 'sóleo'],
  'ex-crunch-maquina': ['ab crunch machine'],
  'ex-elevaciones-silla-romana': ['elevaciones de rodillas', 'hanging leg raise'],
  'ex-rotacion-torso-maquina': ['rotación en máquina', 'russian twist en polea', 'cable russian twists'],
  'ex-remo-cuello-polea': ['remo al cuello', 'low pulley row to neck'],
  'ex-crunch-inverso': ['crunch inverso en banco', 'crunch inverso en suelo', 'reverse crunch'],
  'ex-agarre-disco': ['antebrazos', 'plate pinch', 'pinza de disco'],
  'ex-arrastre-trineo': ['empuje de trineo', 'sled push', 'sled drag'],
  'ex-bici-fija': ['spinning', 'bicicleta estática', 'stationary bike'],
};
