(function () {
  'use strict';

  // ==================== CONFIGURACIÓN EDITABLE ====================

  // URL CSV principal de Google Sheets (hoja con todas las bandas)
  const DEFAULT_CSV_URL =
    'https://docs.google.com/spreadsheets/d/e/2PACX-1vQTD4paXzMad1lZqWyd2lnEfrIngEWrlxneeirhJ8hV-JdUlf2BHuuZD016-RGMnygcQ_yk_QqEIpe5/pub?output=csv';

  // URL CSV de la segunda pestaña de Google Sheets (columnas: Habilidad, Efecto)
  const DEFAULT_ABILITIES_CSV_URL =
    'https://docs.google.com/spreadsheets/d/e/2PACX-1vQTD4paXzMad1lZqWyd2lnEfrIngEWrlxneeirhJ8hV-JdUlf2BHuuZD016-RGMnygcQ_yk_QqEIpe5/pub?gid=571292875&single=true&output=csv';

  // Primera opción y banda que se carga por defecto al abrir la web
  const DEFAULT_FACTION = 'Humanos';

  // Reglas específicas por banda (clave = nombre de la banda en minúsculas y sin tildes).
  // Las incompatibilidades de armas/manos (2 Armas, Fuerza, Escudo, Lanza) y de disparo
  // (Arco, Ballesta, Pistola, Arcabuz) se aplican globalmente a todas las bandas.
  // Para añadir reglas a una banda concreta más adelante, edita su bloque o añade una función
  // customValidator({ rosterUnits, heroesEfectivos, esbirrosEfectivos, disparo, combate }).
  const FACTION_RULES = {
    global: {
      equipmentIncompatibilities: [
        {
          // Aplica a todas las unidades de todas las bandas (sin unitIncludes)
          unitIncludes: '',
          pairs: [
            { a: 'dos_armas', b: 'fuerza', label: '2 Armas incompatible con Fuerza (arma a 2 manos)' },
            { a: 'dos_armas', b: 'escudo', label: '2 Armas incompatible con Escudo' },
            { a: 'fuerza', b: 'escudo', label: 'Fuerza (arma a 2 manos) incompatible con Escudo' },
            { a: 'dos_armas', b: 'lanza', label: '2 Armas incompatible con Lanza' },
            { a: 'fuerza', b: 'lanza', label: 'Fuerza (arma a 2 manos) incompatible con Lanza' }
          ]
        }
      ],
      customValidator: null
    },
    humanos: {
      equipmentIncompatibilities: [],
      customValidator: null
    },
    elfos: {
      equipmentIncompatibilities: [],
      customValidator: null
    },
    orcos: {
      equipmentIncompatibilities: [],
      customValidator: null
    },
    enanos: {
      equipmentIncompatibilities: [],
      customValidator: null
    },
    'hombres-rata': {
      equipmentIncompatibilities: [],
      customValidator: null
    },
    'elfos-oscuros': {
      equipmentIncompatibilities: [],
      customValidator: null
    },
    'no-muertos': {
      equipmentIncompatibilities: [],
      customValidator: null
    },
    ranas: {
      equipmentIncompatibilities: [],
      customValidator: null
    }
  };

  // Diccionario editable de habilidades y equipo.
  // Añade o modifica aquí las definiciones exactas de tu reglamento.
  // Si conectas una segunda pestaña CSV (Nombre,Descripcion), sus textos sobrescriben estos.
  const ABILITIES_DICTIONARY = {
    // Reglas de composición confirmadas
    Inferior:
      'Regla de composición: cada miniatura con Inferior cuenta como 0,5 esbirros (medio esbirro) al calcular la proporción 1:2 (Héroes ≤ 2 × Esbirros).',
    Monstruo:
      'Regla de composición: cada miniatura con Monstruo cuenta como 1 Héroe en lugar de esbirro al calcular la proporción 1:2 (Héroes ≤ 2 × Esbirros).',

    // Habilidades de la hoja (rellena aquí el texto exacto de tu reglamento)
   '2 Armas': '',
  Absorber: '',
  Acrobático: '',
  Ajeno: '',
  Arcabuz: '',
  Armadura: '',
  Arco: '',
  Ballesta: '',
  Brutal: '',
  Camuflaje: '',
  Caótico: '',
  Cruel: '',
  Destreza: '',
  Duelo: '',
  Duro: '',
  Escalar: '',
  Escudo: '',
  Escurridizo: '',
  Esquiva: '',
  Etéreo: '',
  Explorar: '',
  Firme: '',
  Fuerza: '',
  Furia: '',
  Furtivo: '',
  Guardaespaldas: '',
  Hechizos: '',
  Honda: '',
  Inferior: '',
  Infundir: '',
  Invento: '',
  Lanza: '',
  Monstruo: '',
  Plegarias: '',
  Preciso: '',
  Presa: '',
  Pistola: '',
  Regatear: '',
  Regeneración: '',
  Suicida: '',
  Superviviente: '',
  Talento: '',
  Terrestre: '',
  Torpe: '',
  Veneno: '',
  Volar: '',

    
  };

  // ==================== RESPALDO INTEGRADO OFFLINE ====================

  const SAMPLE_UNITS_CSV = [
    'Banda,Nombre,Tipo,Coste,Max,Mov,Atq,Imp,Res,Her,Disparo,Habilidades,Equipo_y_coste',
    'Elfos,Noble,Héroe,12,99,4,5,4+,4+,3,No,Preciso,"Armadura:1, Escudo:2, Lanza:1"',
    'Elfos,Maestro,Héroe,13,99,4,4,3+,4+,3,No,Preciso,"Armadura:1, 2 Armas:1, Fuerza:2"',
    'Elfos,Guardabosques,Héroe,14,99,4,4,4+,4+,3,Si,"Arco, Destreza, Preciso",',
    'Elfos,Hechicero,Héroe,12,1,4,4,4+,4+,3,Si,"Hechizos, Preciso",',
    'Elfos,Guerrero,Esbirro,8,99,4,4,4+,4+,3,No,Preciso,"Armadura:1, Escudo:2, Lanza:1, 2 Armas:1, Fuerza:2"',
    'Elfos,Arquero,Esbirro,12,99,4,4,4+,4+,3,Si,"Arco, Preciso",',
    'Elfos,Bailarín,Esbirro,15,99,5,5,4+,4+,3,No,"Esquiva, Preciso",',
    'Humanos,Veterano,Héroe,12,99,4,5,4+,4+,4,No,Talento,"Armadura:1, Escudo:2"',
    'Humanos,Duelista,Héroe,13,99,4,4,3+,4+,4,No,Talento,"Armadura:1, 2 Armas:1, Fuerza:2"',
    'Humanos,Vigilante,Héroe,13,99,4,4,4+,4+,4,Si,Talento,"Arco:0, Ballesta:1, Pistola:1"',
    'Humanos,Mago,Héroe,12,1,4,4,4+,4+,4,Si,"Hechizos, Talento",',
    'Humanos,Clérigo,Héroe,12,1,4,4,4+,4+,4,Si,"Plegarias, Talento","Armadura:1, Escudo:2"',
    'Humanos,Soldado,Esbirro,9,99,4,4,4+,4+,4,No,,"Armadura:1, Escudo:2, Lanza:1, 2 Armas:1, Fuerza:2"',
    'Humanos,Exaltado,Esbirro,11,99,5,5,4+,4+,4,No,Furia,',
    'Humanos,Tirador,Esbirro,11,99,4,4,4+,4+,4,Si,,"Arco:0, Ballesta:1"',
    'Humanos,Perro,Esbirro,6,4,6,3,4+,5+,3,No,"Ajeno, Inferior, Presa, Terrestre",',
    'Orcos,Jefe,Héroe,12,99,4,6,5+,4+,4,No,Brutal,"Armadura:1, Escudo:2"',
    'Orcos,Campeón,Héroe,14,99,4,5,4+,4+,4,No,Brutal,"Armadura:1, 2 Armas:1, Fuerza:2"',
    'Orcos,Chamán,Héroe,12,1,4,5,5+,4+,4,Si,"Brutal, Hechizos, Plegarias",',
    'Orcos,Guerrero,Esbirro,10,99,4,5,5+,4+,4,No,Brutal,"Armadura:1, Escudo:2, 2 Armas:1, Fuerza:2"',
    'Orcos,Goblin,Esbirro,6,99,5,3,4+,5+,3,No,"Escurridizo, Inferior","Lanza:1, Arco:3"',
    'Orcos,Garrapato,Esbirro,5,4,2D6,1D6,3+,4+,2,No,"Ajeno, Furia, Inferior, Terrestre, Torpe",',
    'Orcos,Troll,Esbirro,20,1,4,5,4+,4+,5,No,"Ajeno, Fuerza, Monstruo, Regeneración",',
    'Enanos,Señor,Héroe,12,99,3,5,4+,4+,4,No,"Duro, Firme","Armadura:1, Escudo:2"',
    'Enanos,Élite,Héroe,15,99,3,4,3+,4+,4,No,"Duro, Firme, Fuerza",Armadura:1',
    'Enanos,Matador,Héroe,16,99,3,6,4+,4+,4,No,"Duro, Furia, Suicida",',
    'Enanos,Ingeniero,Héroe,14,1,3,4,4+,4+,4,Si,"Duro, Invento","Ballesta:0, Arcabuz:1"',
    'Enanos,Clérigo,Héroe,12,1,3,4,4+,4+,4,Si,"Duro, Firme, Plegarias","Armadura:1, Escudo:2"',
    'Enanos,Guerrero,Esbirro,10,99,3,4,4+,4+,4,No,"Duro, Firme","Armadura:1, Escudo:2, Lanza:1, Fuerza:1"',
    'Enanos,Tirador,Esbirro,12,99,3,4,4+,4+,4,Si,Duro,"Ballesta:0, Arcabuz:1"',
    'Enanos,Berserk,Esbirro,14,99,4,5,4+,4+,4,No,"Duro, Furia, Suicida",',
    'Enanos,Gólem,Esbirro,20,1,4,4,4+,3+,5,No,"Ajeno, Duro, Fuerza, Monstruo, Terrestre, Torpe",',
    'Hombres Rata,Jefe,Héroe,11,99,5,5,4+,5+,4,No,Escalar,"Armadura:1, Escudo:2"',
    'Hombres Rata,Alimaña,Héroe,14,99,5,4,3+,5+,4,No,"Escalar, Fuerza",Armadura:1',
    'Hombres Rata,Asesino,Héroe,13,99,5,5,3+,5+,4,No,"Escalar, Furtivo",',
    'Hombres Rata,Brujo,Héroe,12,1,5,4,4+,5+,4,Si,"Escalar, Hechizos",',
    'Hombres Rata,Saqueador,Esbirro,8,99,5,4,4+,5+,4,No,Escalar,"Armadura:1, Escudo:2, Fuerza:2"',
    'Hombres Rata,Acechador,Esbirro,11,99,5,5,4+,5+,4,No,"Escalar, Furtivo",',
    'Hombres Rata,Lanzador,Esbirro,10,99,5,4,4+,5+,4,Si,"Escalar, Honda",',
    'Hombres Rata,Rata,Esbirro,4,4,6,2,4+,5+,2,No,"Ajeno, Escurridizo, Esquiva, Inferior",',
    'Hombres Rata,Destripahuesos,Esbirro,20,1,5,5,4+,4+,5,No,"Ajeno, Brutal, Fuerza, Monstruo",',
    'Elfos Oscuros,Déspota,Héroe,12,99,4,5,4+,4+,3,No,Cruel,"Armadura:1, Escudo:2, Veneno:1"',
    'Elfos Oscuros,Verdugo,Héroe,13,99,4,4,3+,4+,3,No,Cruel,"Armadura:1, 2 Armas:1, Fuerza:2"',
    'Elfos Oscuros,Cazador,Héroe,14,99,4,4,4+,4+,3,Si,"Ballesta, Cruel",Veneno:1',
    'Elfos Oscuros,Hierofante,Héroe,12,1,4,4,4+,4+,3,Si,"Cruel, Plegarias",',
    'Elfos Oscuros,Guardia,Esbirro,8,99,4,4,4+,4+,3,No,Cruel,"Armadura:1, Escudo:2, Lanza:1, 2 Armas:1, Fuerza:2"',
    'Elfos Oscuros,Bruja,Esbirro,15,99,5,5,4+,4+,3,No,"Cruel, Veneno",',
    'Elfos Oscuros,Ballestero,Esbirro,13,99,4,4,4+,4+,3,Si,"Ballesta, Cruel",',
    'Elfos Oscuros,Raptor,Esbirro,9,4,5,4,4+,4+,4,No,"Ajeno, Inferior, Terrestre",',
    'No Muertos,Vampiro,Héroe,16,99,5,4,3+,4+,4,No,Absorber,"Armadura:1, Infundir:2, Escudo:2, 2 Armas:1, Fuerza:2"',
    'No Muertos,Tumulario,Héroe,10,99,4,5,4+,4+,4,No,Torpe,"Armadura:1, Escudo:2, 2 Armas:1, Fuerza:2"',
    'No Muertos,Nigromante,Héroe,10,1,4,4,4+,4+,4,Si,Hechizos,Infundir:2',
    'No Muertos,Esqueleto,Esbirro,7,99,4,4,4+,4+,4,No,Torpe,"Escudo:2, Lanza:1, Arco:3"',
    'No Muertos,Ghoul,Esbirro,10,99,5,4,4+,5+,4,No,Absorber,',
    'No Muertos,Espectro,Esbirro,14,99,5,4,4+,4+,3,No,"Esquiva, Etéreo, Volar",',
    'No Muertos,Zombi,Esbirro,5,4,4,4,5+,4+,3,No,"Ajeno, Inferior, Torpe",',
    'No Muertos,Lobo,Esbirro,6,4,6,4,4+,5+,3,No,"Ajeno, Inferior, Torpe, Terrestre",',
    'Ranas,Bruto,Héroe,15,99,4,5,4+,4+,4,No,"Fuerza, Volar",',
    'Ranas,Chamán,Héroe,12,2,4,4,4+,5+,4,Si,"Hechizos, Volar",',
    'Ranas,Rana,Esbirro,8,99,4,4,4+,5+,4,No,Volar,"2 Armas:1, Arco:3"',
    'Ranas,Explorador,Esbirro,11,99,4,4,4+,5+,4,Si,"Explorar, Honda, Volar",',
    'Ranas,Ninja,Esbirro,12,99,4,4,3+,5+,4,No,"Veneno, Volar",',
    'Ranas,Sapo,Esbirro,20,1,4,5,4+,4+,5,No,"Ajeno, Fuerza, Monstruo, Volar",'
  ].join('\n');

  const SAMPLE_ABILITIES_CSV = [
   'Habilidad,Efecto',
    '"2 Armas","Esta miniatura tiene +1 ataque."',
    'Absorber,"Si causa al menos 1 herida a una miniatura enemiga en combate, puedes recuperar 1 herida."',
    'Acrobático,"Puedes repetir los dados que quieras en las tiradas de Trepar y Saltar."',
    'Ajeno,"No puede interactuar con los Vestigios"',
    'Arcabuz,"Alcance 12"", Fuerza, 4 dados de Ataque"',
    'Armadura,"Permite repetir un dado fallido en las tiradas de Resistencia, siempre que no sea un 1 natural. Además, reduce en 1"" la distancia recorrida al correr o cargar."',
    'Arco,"Alcance 18"", 3 dados de Ataque."',
    'Ballesta,"Alcance 15"", 4 dados de Ataque."',
    'Brutal,"Cada 6 natural en la tirada de Impacto causa 2 impactos en lugar de 1."',
    'Camuflaje,"Estás oculto de las miniaturas contra las que tienes cobertura."',
    'Caótico,"Los dados que tira esta miniatura no se pueden repetir."',
    'Cruel,"Esta miniatura obtiene +1 ataque al combatir contra una miniatura que ya esté herida."',
    'Destreza,"Esta miniatura no sufre penalización al disparar después de moverse."',
    'Duelo,"Puedes decidir repetir toda la tirada de Impactar en combate."',
    'Duro,"Repite los resultados naturales de 1 en las tiradas de Resistencia."',
    'Escalar,"Obtiene +1 a todas las tiradas de trepar."',
    'Escudo,"Cuando una miniatura ataca a esta miniatura, puede obligar al atacante a repetir uno de sus dados de Impacto exitosos, siempre que no sea un 6 natural."',
    'Escurridizo,"Aunque la miniatura esté trabada en combate, puede moverse como si no lo estuviera."',
    'Esquiva,"El oponente tiene −1 a sus tiradas de Impacto contra esta miniatura."',
    'Etéreo,"Puede atravesar cualquier elemento de escenografía sin restricción. Su movimiento debe acabar en terreno válido."',
    'Explorar,"Aumenta la distancia de despliegue de esta miniatura hasta a 12"" del borde."',
    'Firme,"Ignora la penalizacion al correr y cargar de Armadura"',
    'Fuerza,"Aumenta en 1 la dificultad de las tiradas de Resistencia contra los impactos causados por esta miniatura."',
    'Furia,"Si la miniatura puede cargar a uno o varios enemigos, está obligada a hacerlo."',
    'Furtivo,"Otorga 1 ataque adicional al estar en superioridad numérica en combate contra una miniatura. Una miniatura solo puede recibir un ataque furtivo por turno."',
    'Guardaespaldas,"Si una miniatura aliada a 3 pulgadas fuera a ser objetivo de un disparo o un hechizo que no sea de área, puedes recibir el disparo en su lugar."',
    'Hechizos,"Puede equipar y utilizar Hechizos"',
    'Honda,"Alcance 12"", Destreza, 2 dados de ataque"',
    'Inferior,"Cuenta como medio esbirro a efectos de composición de banda. No puede interactuar con Vestigios."',
    'Infundir,"Hechizo: Alcance 12. Hasta 2 miniaturas pierden Torpe durante este turno."',
    'Invento,"Otorga +1"" de alcance a todas las ballestas y arcabuces de la banda, incluso si el ingeniero está fuera de combate."',
    'Lanza,"Los enemigos no obtienen ninguna ventaja al cargar contra esta miniatura."',
    'Monstruo,"Cuenta como un héroe el lugar de como un esbirro a efectos de composición de la banda. No puede interactuar con Vestigios."',
    'Pistola,"Alcance 9"", 4 dados de Ataque. No aplica el penalizador por mover y disparar."',
    'Plegarias,"Puede equipar y utilizar Plegarias"',
    'Preciso,"Después de realizar una tirada de Impacto, permite aumentar en 1 el resultado de uno de sus dados."',
    'Presa,"Al estar en combate con una miniatura enemiga, ésta no puede abandonar el combate ni usar la habilidad Escurridizo."',
    'Regatear,"Puedes repetir un dado al vender Vestigios."',
    'Regeneración,"Al inicio de su activación, tira un dado por cada Herida que le falte a esta miniatura. Por cada resultado de 5+, recupera 1 Herida."',
    'Suicida,"En combate, la miniatura gana 2 dados de ataque adicionales si está Herida."',
    'Superviviente,"Si la miniatura queda fuera de combate, permite repetir la tirada de secuelas de héroe."',
    'Talento,"Este héroe es reclutado con un talento a elegir de la lista de talentos."',
    'Terrestre,"No puede trepar."',
    'Torpe,"No puede correr."',
    'Veneno,"Por cada herida que sufra una miniatura a causa de un ataque con Veneno, tira un dado. Con un resultado de 4+ evita sufrir una herida adicional."',
    'Volar,"Puede desplazarse en cualquier dirección, también verticalmente, y superar obstáculos o miniaturas. Su movimiento debe acabar en terreno válido."'
  ].join('\n');

const HECHIZOS_DATA = [
    { nombre: 'Acelerar', mo: 1, alcance: '9', efecto: 'La miniatura gana 1 al Movimiento durante este turno.' },
    { nombre: 'Bola de Fuego', mo: 3, alcance: '9', efecto: 'Área, Radio 2. Todas las miniaturas afectadas reciben 4 ataques a 5+. Ignora cobertura.' },
    { nombre: 'Cegar', mo: 2, alcance: '12', efecto: 'La miniatura tiene un -1 a la Tirada de Impactar durante su próximo turno.' },
    { nombre: 'Escudar', mo: 1, alcance: '9', efecto: 'La miniatura ignora la primera herida que sufra durante su próximo turno.' },
    { nombre: 'Manotazo', mo: 2, alcance: '12', efecto: 'Tira tantos dados como Movimiento tiene la miniatura objetivo a dificultad 4+. Cada éxito es una pulgada que retrocede en dirección contraria al Mago.' },
    { nombre: 'Marchitar', mo: 3, alcance: '9', efecto: '4 Ataques que ignoran Armadura y Escudo.' },
    { nombre: 'Misil Mágico', mo: 2, alcance: '12', efecto: '3 Ataques. +1 al Impactar.' },
    { nombre: 'Ralentizar', mo: 1, alcance: '9', efecto: 'La miniatura pierde 1 al Movimiento durante su próximo turno.' },
    { nombre: 'Pedrada', mo: 2, alcance: '9', efecto: '4 Ataques con Brutal.' },
    { nombre: 'Velo', mo: 2, alcance: 'Aura', efecto: 'No pueden disparar a ninguna miniatura afectada.' }
  ];

  const PLEGARIAS_DATA = [
    { nombre: 'Alentar', mo: 1, alcance: 'Aura', efecto: 'Las miniaturas aliadas pueden repetir un dado al Impactar.' },
    { nombre: 'Castigar', mo: 1, alcance: '9', efecto: '4 Ataques con +1 al Impactar. Solo contra Ajenos.' },
    { nombre: 'Celeridad', mo: 3, alcance: 'Aura', efecto: 'Las miniaturas aliadas ganan 1 al Movimiento durante este turno.' },
    { nombre: 'Censurar', mo: 1, alcance: '12', efecto: 'La miniatura afectada no puede realizar Magia durante su próximo turno.' },
    { nombre: 'Curación', mo: 2, alcance: '6', efecto: 'Tira 4 dados a 4+. Cada éxito es una herida curada.' },
    { nombre: 'Debilitar', mo: 3, alcance: 'Aura', efecto: 'Las miniaturas enemigas pierden 1 ataque.' },
    { nombre: 'Fortalecer', mo: 3, alcance: 'Aura', efecto: 'Las miniaturas aliadas pueden tirar un dado adicional al Resistir. Después de la tirada y antes de aplicar ninguna habilidad, retira un dado a tu elección.' },
    { nombre: 'Inspirar', mo: 3, alcance: '6', efecto: 'La miniatura puede volver a activarse este turno.' },
    { nombre: 'Santuario', mo: 2, alcance: '0', efecto: 'El mago no puede sufrir ninguna herida durante el próximo turno del oponente.' },
    { nombre: 'Vigor', mo: 2, alcance: '6', efecto: 'La miniatura gana 2 ataques adicionales durante este turno.' }
  ];

function tieneHabilidad(miniatura, habilidadBuscada) {
    const lista = Array.isArray(miniatura.habilidades)
      ? miniatura.habilidades
      : String(miniatura.habilidades || '').split(',').map(s => s.trim());
    return lista.includes(habilidadBuscada);
  }

  function crearDesplegablePoder(tipo, miniatura, seleccionada = '', onChange) {
    const catalogo = tipo === 'Hechizos' ? HECHIZOS_DATA : PLEGARIAS_DATA;
    const wrapper = document.createElement('div');
    wrapper.className = 'poder-selector';

    const label = document.createElement('label');
    label.textContent = tipo === 'Hechizos' ? 'Hechizo:' : 'Plegaria:';

    const select = document.createElement('select');
    select.dataset.tipoPoder = tipo;

    const opcionVacia = document.createElement('option');
    opcionVacia.value = '';
    opcionVacia.textContent = `— Sin ${tipo.toLowerCase()} (0 mo) —`;
    select.appendChild(opcionVacia);

    catalogo.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item.nombre;
      opt.dataset.mo = String(item.mo);
      opt.textContent = `${item.nombre} (+${item.mo} mo · Alcance ${item.alcance})`;
      if (item.nombre === seleccionada) opt.selected = true;
      select.appendChild(opt);
    });

    const detalle = document.createElement('small');
    const actualizarDetalle = () => {
      const actual = catalogo.find(x => x.nombre === select.value);
      detalle.textContent = actual ? actual.efecto : '';
      if (typeof onChange === 'function') onChange(actual || null);
    };

    select.addEventListener('change', actualizarDetalle);
    actualizarDetalle();

    wrapper.append(label, select, detalle);
    return wrapper;
  } 

 const STORAGE_KEYS = {
    csvCache: 'bandas_csv_cache_v2',
    abilitiesCache: 'bandas_abilities_cache_v1',
    warbandState: 'bandas_warband_state_v2',
    savedWarbands: 'bandas_saved_list_v1'
  };

  const state = {
    selectedFaction: DEFAULT_FACTION,
    availableFactions: [DEFAULT_FACTION],
    warbandName: `Banda de ${DEFAULT_FACTION}`,
    budget: 150,
    allUnits: [],
    catalog: [],
    roster: [],
    activeFilter: 'all',
    searchQuery: '',
    sourceType: 'sample', // 'sample' | 'live' | 'cache' | 'manual'
    sourceUrl: '',
    sourceSavedAt: null,
    remoteAbilities: {}, // normalizedName -> { name, description }
    abilitiesSourceUrl: '',
    abilitiesSavedAt: null,
    exportFormat: 'whatsapp',
    exportIncludeStats: true,
    nextInstanceSeq: 1
  };

  let toastTimer = null;
  let lastValidation = null;

  // ==================== UTILIDADES ====================

  function normalizeText(value) {
    return String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function slugify(value) {
    return (
      normalizeText(value)
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'item'
    );
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseNumber(value, fallback = 0) {
    const raw = String(value ?? '')
      .replace(/\b(mo|oro|gp|g|pts|pt|puntos)\b/gi, '')
      .replace(/\s+/g, '')
      .trim();
    if (!raw) return fallback;
    const normalized = raw.replace(',', '.');
    const match = normalized.match(/-?\d+(\.\d+)?/);
    if (!match) return fallback;
    const num = Number(match[0]);
    return Number.isFinite(num) ? num : fallback;
  }

  function formatDecimalEs(num) {
    const rounded = Math.round(num * 100) / 100;
    if (Number.isInteger(rounded)) return String(rounded);
    return rounded.toFixed(1).replace(/\.0$/, '').replace('.', ',');
  }

  function formatMo(num) {
    return formatDecimalEs(num);
  }

  function formatDateTime(isoString) {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  }

  function safeStorageGet(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function safeStorageRemove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 2600);
  }

  // ==================== REGLAS Y DICCIONARIO ====================

  function splitAbilities(rawAbilities) {
    const raw = String(rawAbilities ?? '').trim();
    if (!raw || raw === '-') return [];
    return raw
      .split(/[,;|\n]+/)
      .map((s) => s.trim())
      .filter((s) => s && s !== '-');
  }

  function hasAbility(unit, abilityName) {
    const target = normalizeText(abilityName);
    return (unit.abilitiesList || []).some((ab) => normalizeText(ab) === target);
  }

  function isInferiorUnit(unit) {
    return hasAbility(unit, 'inferior');
  }

  function isMonstruoUnit(unit) {
    return hasAbility(unit, 'monstruo');
  }

  function isShootingByName(unitName) {
    const n = normalizeText(unitName);
    return (
      n.includes('guardabosques') ||
      n.includes('arquero') ||
      n.includes('hechicero')
    );
  }

  function getUnitMax(unit) {
    if (unit && Number.isFinite(unit.max) && unit.max > 0 && unit.max < 99) {
      return unit.max;
    }
    return null;
  }

  function formatUnitDisplayName(unit) {
    const max = getUnitMax(unit);
    if (max && !/^\s*0\s*-\s*\d+/.test(unit.name)) {
      return `0-${max} ${unit.name}`;
    }
    return unit.name;
  }

  function classifyEquipmentTag(itemName) {
    const n = normalizeText(itemName);
    const tags = new Set();
    if (/\bescudo\b/.test(n)) tags.add('escudo');
    if (/\blanza\b/.test(n)) tags.add('lanza');
    if (
      /\b(2|dos)\s+armas?\b/.test(n) ||
      /\barmas?\s+gemelas?\b/.test(n) ||
      /\bdoble\s+arma\b/.test(n) ||
      /\bsegunda\s+arma\b/.test(n) ||
      /\barma\s+adicional\b/.test(n)
    ) {
      tags.add('dos_armas');
    }
    if (/\bfuerza\b/.test(n)) tags.add('fuerza');
    if (/\b(arco|ballesta|pistola|arcabuz)\b/.test(n)) tags.add('disparo_arma');
    return tags;
  }

  function isRangedWeaponItem(eq) {
    return classifyEquipmentTag(eq.name).has('disparo_arma');
  }

  function getRangedWeaponOptions(unitDef) {
    return (unitDef.equipment || []).filter(isRangedWeaponItem);
  }

  function hasMandatoryRangedChoice(unitDef) {
    return getRangedWeaponOptions(unitDef).length >= 2;
  }

  function getDefaultRangedOption(unitDef) {
    const opts = getRangedWeaponOptions(unitDef);
    if (opts.length < 2) return null;
    // Priorizar el arma de disparo gratuita (coste 0), si existe
    return opts.find((eq) => eq.cost === 0) || opts[0];
  }

  function areEquipmentItemsIncompatible(eqA, eqB, unitDef) {
    if (!eqA || !eqB || eqA.id === eqB.id) return false;
    const tagsA = classifyEquipmentTag(eqA.name);
    const tagsB = classifyEquipmentTag(eqB.name);

    // Opciones de disparo mutuamente excluyentes (Arco, Ballesta, Pistola, Arcabuz)
    if (tagsA.has('disparo_arma') && tagsB.has('disparo_arma')) {
      return true;
    }

    const rules = getIncompatibilityRulesForUnit(unitDef);
    for (const rule of rules) {
      if ((tagsA.has(rule.a) && tagsB.has(rule.b)) || (tagsA.has(rule.b) && tagsB.has(rule.a))) {
        return true;
      }
    }
    return false;
  }

  function getFactionRuleConfig(factionName) {
    const key = slugify(factionName);
    return FACTION_RULES[key] || null;
  }

  function getIncompatibilityRulesForUnit(unit) {
    const unitNorm = normalizeText(unit.name);
    const groups = [];
    if (FACTION_RULES.global && Array.isArray(FACTION_RULES.global.equipmentIncompatibilities)) {
      groups.push(...FACTION_RULES.global.equipmentIncompatibilities);
    }
    const factionCfg = getFactionRuleConfig(unit.banda || state.selectedFaction);
    if (factionCfg && Array.isArray(factionCfg.equipmentIncompatibilities)) {
      groups.push(...factionCfg.equipmentIncompatibilities);
    }

    const rules = [];
    for (const group of groups) {
      const target = normalizeText(group.unitIncludes || '');
      if (!target || unitNorm.includes(target)) {
        rules.push(...(group.pairs || []));
      }
    }
    return rules;
  }

  function evaluateUnitConflicts(instance, unitDef) {
    const rules = getIncompatibilityRulesForUnit(unitDef);
    const selectedSet = new Set(instance.selectedEquipmentIds);
    const selectedItems = unitDef.equipment.filter((eq) => selectedSet.has(eq.id));

    const itemTagsMap = new Map();
    for (const eq of unitDef.equipment) {
      itemTagsMap.set(eq.id, classifyEquipmentTag(eq.name));
    }

    const activeErrors = [];
    const conflictedItemIds = new Set();
    const hintMap = new Map();

    // Validar que si hay 2+ armas de disparo se elija exactamente una
    const rangedOpts = getRangedWeaponOptions(unitDef);
    if (rangedOpts.length >= 2) {
      const selectedRanged = rangedOpts.filter((eq) => selectedSet.has(eq.id));
      if (selectedRanged.length > 1) {
        activeErrors.push('Solo puedes elegir una opción de disparo (Arco, Ballesta, Pistola o Arcabuz)');
        selectedRanged.forEach((eq) => conflictedItemIds.add(eq.id));
      } else if (selectedRanged.length === 0) {
        activeErrors.push('Debes elegir una opción de disparo');
      }
    }

    for (const rule of rules) {
      const itemsA = selectedItems.filter((eq) => itemTagsMap.get(eq.id).has(rule.a));
      const itemsB = selectedItems.filter((eq) => itemTagsMap.get(eq.id).has(rule.b));

      if (itemsA.length > 0 && itemsB.length > 0) {
        activeErrors.push(rule.label);
        itemsA.forEach((eq) => conflictedItemIds.add(eq.id));
        itemsB.forEach((eq) => conflictedItemIds.add(eq.id));
      } else if (itemsA.length > 0) {
        for (const eq of unitDef.equipment) {
          if (!selectedSet.has(eq.id) && itemTagsMap.get(eq.id).has(rule.b)) {
            const list = hintMap.get(eq.id) || [];
            list.push(`Sustituye a ${itemsA[0].name}`);
            hintMap.set(eq.id, list);
          }
        }
      } else if (itemsB.length > 0) {
        for (const eq of unitDef.equipment) {
          if (!selectedSet.has(eq.id) && itemTagsMap.get(eq.id).has(rule.a)) {
            const list = hintMap.get(eq.id) || [];
            list.push(`Sustituye a ${itemsB[0].name}`);
            hintMap.set(eq.id, list);
          }
        }
      }
    }

    return {
      activeErrors,
      conflictedItemIds,
      hintMap
    };
  }

  function lookupAbilityInfo(name, inlineDescription = '') {
    const key = normalizeText(name);

    // 1. Prioridad: CSV remoto de habilidades (segunda pestaña de Google Sheets)
    if (state.remoteAbilities && state.remoteAbilities[key] && state.remoteAbilities[key].description) {
      return {
        name: state.remoteAbilities[key].name || name,
        description: state.remoteAbilities[key].description,
        isCustomDefined: true,
        source: 'Google Sheets'
      };
    }

    // 2. Diccionario interno ABILITIES_DICTIONARY
    for (const [dictName, dictDesc] of Object.entries(ABILITIES_DICTIONARY)) {
      if (normalizeText(dictName) === key && String(dictDesc || '').trim()) {
        return {
          name: dictName,
          description: String(dictDesc).trim(),
          isCustomDefined: true,
          source: 'Diccionario interno'
        };
      }
    }

    // 3. Descripción en línea si venía dentro del equipo en el CSV
    if (String(inlineDescription || '').trim()) {
      return {
        name,
        description: String(inlineDescription).trim(),
        isCustomDefined: true,
        source: 'CSV de bandas'
      };
    }

    return {
      name,
      description: 'Esta habilidad todavía no tiene una explicación definida.',
      isCustomDefined: false,
      source: ''
    };
  }

  // ==================== PARSER CSV ====================

  function normalizeCsvUrl(rawUrl) {
    const url = String(rawUrl ?? '').trim();
    if (!url) return '';

    if (/\/pub\?.*output=csv/i.test(url) || /\/export\?.*format=csv/i.test(url)) {
      return url;
    }

    const gsMatch = url.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/i);
    if (gsMatch) {
      const sheetId = gsMatch[1];
      const gidMatch = url.match(/[?#&]gid=(\d+)/i);
      const gidParam = gidMatch ? `&gid=${gidMatch[1]}` : '';
      return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gidParam}`;
    }

    return url;
  }

  function detectDelimiter(text) {
    const firstLine = text.split(/\r?\n/)[0] || '';
    let commas = 0;
    let semis = 0;
    let inQuotes = false;
    for (let i = 0; i < firstLine.length; i++) {
      const ch = firstLine[i];
      if (ch === '"') {
        if (inQuotes && firstLine[i + 1] === '"') i++;
        else inQuotes = !inQuotes;
      } else if (!inQuotes) {
        if (ch === ',') commas++;
        if (ch === ';') semis++;
      }
    }
    return semis > commas ? ';' : ',';
  }

  function parseCsvMatrix(rawText) {
    const text = String(rawText ?? '').replace(/^\uFEFF/, '');
    if (!text.trim()) return [];
    const delimiter = detectDelimiter(text);
    const rows = [];
    let currentRow = [];
    let currentField = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            currentField += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          currentField += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delimiter) {
          currentRow.push(currentField.trim());
          currentField = '';
        } else if (ch === '\r') {
          if (text[i + 1] === '\n') i++;
          currentRow.push(currentField.trim());
          currentField = '';
          if (currentRow.some((cell) => cell !== '')) rows.push(currentRow);
          currentRow = [];
        } else if (ch === '\n') {
          currentRow.push(currentField.trim());
          currentField = '';
          if (currentRow.some((cell) => cell !== '')) rows.push(currentRow);
          currentRow = [];
        } else {
          currentField += ch;
        }
      }
    }

    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell !== '')) rows.push(currentRow);
    return rows;
  }

  function findHeaderIndex(headers, candidates) {
    for (const candidate of candidates) {
      const idx = headers.indexOf(candidate);
      if (idx !== -1) return idx;
    }
    for (const candidate of candidates) {
      if (candidate.length < 3) continue;
      const idx = headers.findIndex((h) => h.includes(candidate));
      if (idx !== -1) return idx;
    }
    return -1;
  }

  function parseBooleanFlag(value) {
    const n = normalizeText(value);
    if (!n) return false;
    return (
      n === 'si' ||
      n === 's' ||
      n === 'true' ||
      n === '1' ||
      n === 'x' ||
      n === 'yes' ||
      n === 'disparo' ||
      n === 'rango' ||
      n === 'a distancia' ||
      n === 'distancia' ||
      n.includes('disparo')
    );
  }

  function parseRole(value) {
    const n = normalizeText(value);
    if (!n) return 'esbirro';
    if (n.includes('heroe') || n.includes('hero') || n.includes('lider') || n.includes('capitan')) {
      return 'heroe';
    }
    if (
      n.includes('equipo') ||
      n.includes('mejora') ||
      n.includes('habilidad de pago') ||
      n.includes('habilidad_pago') ||
      n.includes('upgrade') ||
      n.includes('equipment')
    ) {
      return 'equipo';
    }
    return 'esbirro';
  }

  function parseEquipmentCell(cellText) {
    const raw = String(cellText ?? '').trim();
    if (!raw || raw === '-') return [];

    const hasMajorSep = /[;|\n]/.test(raw);
    const tokens = raw
      .split(hasMajorSep ? /[;|\n]+/ : /,+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const items = [];
    const seen = new Set();

    for (const token of tokens) {
      let name = '';
      let cost = 0;
      let description = '';

      if (token.includes(':')) {
        const parts = token.split(':').map((p) => p.trim());
        name = parts[0] || '';
        cost = parseNumber(parts[1], 0);
        description = parts.slice(2).join(': ').trim();
      } else if (token.includes('=')) {
        const parts = token.split('=').map((p) => p.trim());
        name = parts[0] || '';
        cost = parseNumber(parts[1], 0);
      } else {
        const parenMatch = token.match(/^(.+?)\s*\(\s*([\d.,]+)\s*(?:mo|oro|g|pts?)?\s*\)\s*(?:-\s*(.+))?$/i);
        if (parenMatch) {
          name = parenMatch[1].trim();
          cost = parseNumber(parenMatch[2], 0);
          description = (parenMatch[3] || '').trim();
        } else {
          name = token;
          cost = 0;
        }
      }

      if (!name) continue;
      let id = slugify(name);
      let suffix = 2;
      while (seen.has(id)) {
        id = `${slugify(name)}-${suffix++}`;
      }
      seen.add(id);

      items.push({
        id,
        name,
        cost: Math.max(0, cost),
        description
      });
    }

    return items;
  }

  function parseUnitsFromCsv(csvText) {
    const matrix = parseCsvMatrix(csvText);
    if (matrix.length < 2) {
      throw new Error('El CSV no contiene suficientes filas (se necesita cabecera y al menos una unidad).');
    }

    const headers = matrix[0].map((h) =>
      normalizeText(h).replace(/[^\w\s]/g, '').replace(/\s+/g, '_')
    );

    const col = {
      banda: findHeaderIndex(headers, ['banda', 'faccion', 'faction', 'ejercito', 'army']),
      name: findHeaderIndex(headers, ['nombre', 'unidad', 'name', 'tropa', 'miniatura', 'perfil']),
      role: findHeaderIndex(headers, ['tipo', 'rol', 'categoria', 'category', 'type', 'clase']),
      shooting: findHeaderIndex(headers, ['disparo', 'es_disparo', 'combate_disparo', 'rango', 'alcance', 'especialidad', 'etiqueta', 'tags']),
      cost: findHeaderIndex(headers, ['coste', 'costo', 'precio', 'puntos', 'mo', 'oro', 'cost']),
      max: findHeaderIndex(headers, ['max', 'maximo', 'limite', 'limit']),
      mov: findHeaderIndex(headers, ['movimiento', 'mov', 'mv', 'm']),
      ata: findHeaderIndex(headers, ['ataques', 'atq', 'ata', 'at', 'a']),
      imp: findHeaderIndex(headers, ['impacto', 'imp', 'precision', 'ha', 'hd', 'hc', 'hp', 'i']),
      res: findHeaderIndex(headers, ['resistencia', 'res', 'defensa', 'def', 'r']),
      her: findHeaderIndex(headers, ['heridas', 'her', 'vidas', 'pv', 'w', 'h']),
      abilities: findHeaderIndex(headers, ['habilidades', 'habilidades_base', 'hab', 'reglas', 'especiales', 'abilities']),
      equipment: findHeaderIndex(headers, ['equipo_y_coste', 'equipo_coste', 'equipo', 'equipo_pago', 'habilidades_pago', 'opciones', 'mejoras', 'upgrades', 'equipamiento']),
      appliesTo: findHeaderIndex(headers, ['aplica_a', 'para', 'unidades', 'owner']),
      description: findHeaderIndex(headers, ['descripcion', 'efecto', 'notas', 'description'])
    };

    if (col.name === -1) {
      throw new Error('No se encontró la columna de nombre de unidad (ej. "Nombre").');
    }

    const units = [];
    const separateEquipmentRows = [];
    const seenIds = new Set();

    const getCell = (row, index) => (index >= 0 && index < row.length ? row[index] : '');

    for (let r = 1; r < matrix.length; r++) {
      const row = matrix[r];
      const name = getCell(row, col.name).trim();
      if (!name) continue;

      const banda = (col.banda !== -1 ? getCell(row, col.banda).trim() : '') || 'General';
      const role = parseRole(getCell(row, col.role));

      if (role === 'equipo') {
        separateEquipmentRows.push({
          banda,
          name,
          cost: Math.max(0, parseNumber(getCell(row, col.cost), 0)),
          description: getCell(row, col.description).trim() || getCell(row, col.abilities).trim(),
          appliesTo: getCell(row, col.appliesTo).trim()
        });
        continue;
      }

      const shootingFlag = parseBooleanFlag(getCell(row, col.shooting));
      const isShooting = shootingFlag || isShootingByName(name);
      const rawMax = getCell(row, col.max).trim();
      const parsedMax = rawMax ? parseNumber(rawMax, 99) : 99;
      const maxCount = parsedMax > 0 ? Math.floor(parsedMax) : 99;
      const abilitiesRaw = getCell(row, col.abilities).trim();
      const abilitiesList = splitAbilities(abilitiesRaw);

      let id = `${slugify(banda)}__${slugify(name)}`;
      let suffix = 2;
      while (seenIds.has(id)) {
        id = `${slugify(banda)}__${slugify(name)}-${suffix++}`;
      }
      seenIds.add(id);

      units.push({
        id,
        banda,
        name,
        role,
        isShooting,
        cost: Math.max(0, parseNumber(getCell(row, col.cost), 0)),
        max: maxCount,
        stats: {
          mov: getCell(row, col.mov) || '-',
          ata: getCell(row, col.ata) || '-',
          imp: getCell(row, col.imp) || '-',
          res: getCell(row, col.res) || '-',
          her: getCell(row, col.her) || '-'
        },
        abilities: abilitiesRaw || '-',
        abilitiesList,
        equipment: parseEquipmentCell(getCell(row, col.equipment))
      });
    }

    for (const eqRow of separateEquipmentRows) {
      const targetNorm = normalizeText(eqRow.appliesTo);
      const eqBandaNorm = normalizeText(eqRow.banda);
      const targets = units.filter((u) => {
        if (eqBandaNorm && eqBandaNorm !== 'general' && eqBandaNorm !== 'todas' && normalizeText(u.banda) !== eqBandaNorm) {
          return false;
        }
        if (!targetNorm || targetNorm === 'todas' || targetNorm === 'todos' || targetNorm === 'all') {
          return true;
        }
        const parts = targetNorm.split(/[,;|/]+/).map((p) => p.trim()).filter(Boolean);
        const uNorm = normalizeText(u.name);
        return parts.some((p) => uNorm === p || uNorm.includes(p));
      });

      for (const u of targets) {
        const baseId = slugify(eqRow.name);
        if (u.equipment.some((existing) => existing.id === baseId)) continue;
        u.equipment.push({
          id: baseId,
          name: eqRow.name,
          cost: eqRow.cost,
          description: eqRow.description
        });
      }
    }

    if (units.length === 0) {
      throw new Error('No se encontraron unidades válidas en el CSV.');
    }

    return units;
  }

  function parseAbilitiesFromCsv(csvText) {
    const matrix = parseCsvMatrix(csvText);
    if (matrix.length < 2) {
      throw new Error('El CSV de habilidades no tiene suficientes filas.');
    }

    const headers = matrix[0].map((h) =>
      normalizeText(h).replace(/[^\w\s]/g, '').replace(/\s+/g, '_')
    );

    let nameIdx = findHeaderIndex(headers, ['habilidad', 'nombre', 'name', 'termino', 'equipo']);
    let descIdx = findHeaderIndex(headers, ['efecto', 'descripcion', 'definicion', 'explicacion', 'texto', 'description']);

    // Respaldo: leer siempre la primera columna como nombre y la segunda como descripción
    if (nameIdx === -1 || descIdx === -1) {
      if (matrix[0].length < 2) {
        throw new Error('El CSV de habilidades debe tener al menos 2 columnas (nombre y descripción).');
      }
      nameIdx = 0;
      descIdx = 1;
    }

    const map = {};
    let count = 0;
    for (let r = 1; r < matrix.length; r++) {
      const row = matrix[r];
      const name = (row[nameIdx] || '').trim();
      const desc = (row[descIdx] || '').trim();
      if (!name) continue;
      map[normalizeText(name)] = { name, description: desc };
      count++;
    }

    if (count === 0) {
      throw new Error('No se encontraron definiciones en el CSV de habilidades.');
    }

    return { map, count };
  }

  // ==================== PERSISTENCIA Y BANDAS ====================

  function saveWarbandState() {
    safeStorageSet(STORAGE_KEYS.warbandState, {
      selectedFaction: state.selectedFaction,
      warbandName: state.warbandName,
      budget: state.budget,
      roster: state.roster,
      nextInstanceSeq: state.nextInstanceSeq
    });
  }

  function loadWarbandState() {
    const saved = safeStorageGet(STORAGE_KEYS.warbandState);
    if (!saved) return;
    if (typeof saved.selectedFaction === 'string' && saved.selectedFaction.trim()) {
      state.selectedFaction = saved.selectedFaction.trim();
    }
    if (typeof saved.warbandName === 'string' && saved.warbandName.trim()) {
      state.warbandName = saved.warbandName;
    }
    if (Number.isFinite(Number(saved.budget)) && Number(saved.budget) >= 0) {
      state.budget = Number(saved.budget);
    }
    if (Array.isArray(saved.roster)) {
      state.roster = saved.roster
        .filter((item) => item && typeof item.unitId === 'string')
       .map((item) => ({
          instanceId: item.instanceId || `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          unitId: item.unitId,
          unitName: item.unitName || '',
          alias: typeof item.alias === 'string' ? item.alias : '',
          hechizosSeleccionados: Array.isArray(item.hechizosSeleccionados)
            ? item.hechizosSeleccionados
            : item.hechizoSeleccionado ? [item.hechizoSeleccionado] : [],
          plegariasSeleccionadas: Array.isArray(item.plegariasSeleccionadas)
            ? item.plegariasSeleccionadas
            : item.plegariaSeleccionada ? [item.plegariaSeleccionada] : [],
          selectedEquipmentIds: Array.isArray(item.selectedEquipmentIds) ? item.selectedEquipmentIds : []
        }));
    }
    if (Number.isFinite(Number(saved.nextInstanceSeq)) && Number(saved.nextInstanceSeq) > 0) {
      state.nextInstanceSeq = Number(saved.nextInstanceSeq);
    }
  }

  function getCachedCsv() {
    return safeStorageGet(STORAGE_KEYS.csvCache);
  }

  function saveCsvCache(csvText, url, sourceType) {
    const record = {
      csvText,
      url: url || '',
      savedAt: new Date().toISOString(),
      sourceType: sourceType || 'live'
    };
    safeStorageSet(STORAGE_KEYS.csvCache, record);
    return record;
  }

  function getCachedAbilities() {
    return safeStorageGet(STORAGE_KEYS.abilitiesCache);
  }

  function saveAbilitiesCache(csvText, url) {
    const record = {
      csvText,
      url: url || '',
      savedAt: new Date().toISOString()
    };
    safeStorageSet(STORAGE_KEYS.abilitiesCache, record);
    return record;
  }

  function extractOrderedFactions(units) {
    const seen = new Set();
    const list = [];
    for (const u of units) {
      const name = u.banda || 'General';
      const key = normalizeText(name);
      if (!seen.has(key)) {
        seen.add(key);
        list.push(name);
      }
    }

    // Colocar siempre Humanos (DEFAULT_FACTION) en primera posición si existe
    const defKey = normalizeText(DEFAULT_FACTION);
    const defIdx = list.findIndex((f) => normalizeText(f) === defKey);
    if (defIdx > 0) {
      const [defFaction] = list.splice(defIdx, 1);
      list.unshift(defFaction);
    }
    return list;
  }

  function renderFactionSelector() {
    const select = document.getElementById('factionSelect');
    if (!select) return;
    select.innerHTML = state.availableFactions
      .map(
        (faction) =>
          `<option value="${escapeHtml(faction)}" ${normalizeText(faction) === normalizeText(state.selectedFaction) ? 'selected' : ''}>${escapeHtml(faction)}</option>`
      )
      .join('');
    select.disabled = state.availableFactions.length <= 1;
  }


function reconcileRosterWithCatalog() {
    const byId = new Map(state.catalog.map((u) => [u.id, u]));
    const byName = new Map(state.catalog.map((u) => [normalizeText(u.name), u]));

  
const nextRoster = [];
    for (const item of state.roster) {
      let def = byId.get(item.unitId);
      if (!def && item.unitName) {
        def = byName.get(normalizeText(item.unitName));
      }
      if (!def) continue;
      const eqMap = new Map(def.equipment.map((e) => [e.id, e]));
      const filteredIds = [];

      // Conservar solo opciones válidas y sin conflictos entre sí
      for (const eid of item.selectedEquipmentIds) {
        const eq = eqMap.get(eid);
        if (!eq) continue;
        const conflictsWithExisting = filteredIds.some((prevId) =>
          areEquipmentItemsIncompatible(eqMap.get(prevId), eq, def)
        );
        if (!conflictsWithExisting) {
          filteredIds.push(eid);
        }
      }

      // Si la unidad tiene 2+ armas de disparo y no lleva ninguna, preseleccionar la gratuita (o primera)
      if (hasMandatoryRangedChoice(def)) {
        const rangedOpts = getRangedWeaponOptions(def);
        const hasRanged = filteredIds.some((eid) => rangedOpts.some((r) => r.id === eid));
        if (!hasRanged) {
          const defaultRanged = getDefaultRangedOption(def);
          if (defaultRanged) filteredIds.push(defaultRanged.id);
        }
      }

    
const validHechizos = (
        Array.isArray(item.hechizosSeleccionados)
          ? item.hechizosSeleccionados
          : item.hechizoSeleccionado ? [item.hechizoSeleccionado] : []
      ).filter((nombre) => HECHIZOS_DATA.some((h) => h.nombre === nombre));

      const validPlegarias = (
        Array.isArray(item.plegariasSeleccionadas)
          ? item.plegariasSeleccionadas
          : item.plegariaSeleccionada ? [item.plegariaSeleccionada] : []
      ).filter((nombre) => PLEGARIAS_DATA.some((p) => p.nombre === nombre));

     nextRoster.push({
        ...item,
        unitId: def.id,
        unitName: def.name,
        selectedEquipmentIds: filteredIds,
        hechizosSeleccionados: validHechizos,
        plegariasSeleccionadas: validPlegarias
      });
    }
    state.roster = nextRoster;
    saveWarbandState();
  }
  function applyAllUnits(allUnits, sourceType, sourceUrl, savedAt) {
    state.allUnits = allUnits;
    state.availableFactions = extractOrderedFactions(allUnits);
    state.sourceType = sourceType;
    state.sourceUrl = sourceUrl || '';
    state.sourceSavedAt = savedAt || null;

    const currentMatch = state.availableFactions.find(
      (f) => normalizeText(f) === normalizeText(state.selectedFaction)
    );
    state.selectedFaction = currentMatch || state.availableFactions[0] || DEFAULT_FACTION;

    const targetNorm = normalizeText(state.selectedFaction);
    state.catalog = state.allUnits.filter((u) => normalizeText(u.banda) === targetNorm);

    renderFactionSelector();
    reconcileRosterWithCatalog();
    renderAll();
  }

  function switchFaction(newFaction) {
    if (!newFaction || normalizeText(newFaction) === normalizeText(state.selectedFaction)) return;

    const previousFaction = state.selectedFaction;
    state.selectedFaction = newFaction;
    const targetNorm = normalizeText(newFaction);
    state.catalog = state.allUnits.filter((u) => normalizeText(u.banda) === targetNorm);

    // Limpiar lista activa para no mezclar facciones
    state.roster = [];
    state.activeFilter = 'all';
    state.searchQuery = '';

    const searchInput = document.getElementById('catalogSearch');
    if (searchInput) searchInput.value = '';
    document.querySelectorAll('.filter-tabs .tab-btn').forEach((b) => {
      const isAll = b.dataset.filter === 'all';
      b.classList.toggle('active', isAll);
      b.setAttribute('aria-selected', isAll ? 'true' : 'false');
    });

    // Actualizar título automáticamente si conservaba el formato por defecto
    const prevDefaultName = normalizeText(`Banda de ${previousFaction}`);
    const curNameNorm = normalizeText(state.warbandName);
    if (!curNameNorm || curNameNorm === prevDefaultName || curNameNorm === 'banda de elfos') {
      state.warbandName = `Banda de ${newFaction}`;
      const nameInput = document.getElementById('warbandName');
      if (nameInput) nameInput.value = state.warbandName;
    }

    saveWarbandState();
    renderFactionSelector();
    renderAll();
    showToast(`Banda cambiada a ${newFaction}`);
  }

  // ==================== DESCARGA DESDE GOOGLE SHEETS ====================

  function setDataAlert(message, kind = 'info') {
    const el = document.getElementById('dataAlert');
    if (!el) return;
    if (!message) {
      el.classList.add('hidden');
      el.textContent = '';
      return;
    }
    el.className = `inline-alert alert-${kind}`;
    el.textContent = message;
  }

  async function fetchCsvFromUrl(rawUrl, options = {}) {
    const { silent = false } = options;
    const url = normalizeCsvUrl(rawUrl);
    if (!url) {
      if (!silent) setDataAlert('Introduce una URL válida de CSV de Google Sheets.', 'error');
      return false;
    }

    const urlInput = document.getElementById('csvUrlInput');
    if (urlInput && url !== rawUrl.trim()) {
      urlInput.value = url;
    }

    const fetchBtn = document.getElementById('btnFetchCsv');
    if (fetchBtn && !silent) {
      fetchBtn.disabled = true;
      fetchBtn.textContent = 'Cargando...';
    }

    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`El servidor respondió con estado ${response.status}.`);
      }
      const csvText = await response.text();
      if (/<!doctype html|<html/i.test(csvText.slice(0, 300))) {
        throw new Error('La URL devolvió una página HTML en vez de un CSV. Publica la hoja en formato CSV.');
      }

      const units = parseUnitsFromCsv(csvText);
      const cacheRecord = saveCsvCache(csvText, url, 'live');
      applyAllUnits(units, 'live', url, cacheRecord.savedAt);

      if (!silent) {
        setDataAlert(
          `Cargadas ${state.availableFactions.length} bandas (${units.length} unidades) y guardadas en local.`,
          'ok'
        );
        showToast(`CSV actualizado (${state.availableFactions.length} bandas)`);
      }
      updateCacheInfoBox();
      return true;
    } catch (err) {
      const cached = getCachedCsv();
      if (cached && cached.csvText) {
        try {
          const cachedUnits = parseUnitsFromCsv(cached.csvText);
          applyAllUnits(cachedUnits, 'cache', cached.url || url, cached.savedAt);
          if (!silent) {
            setDataAlert(
              `No se pudo conectar (${err.message}). Se mantuvo la última copia local guardada.`,
              'warning'
            );
          }
          updateCacheInfoBox();
          return false;
        } catch {
          // ignore
        }
      }
      if (!silent) {
        setDataAlert(
          `Error al cargar la URL CSV: ${err.message} Puedes pegar el CSV directamente o subir un archivo .csv.`,
          'error'
        );
      }
      updateCacheInfoBox();
      return false;
    } finally {
      if (fetchBtn && !silent) {
        fetchBtn.disabled = false;
        fetchBtn.textContent = 'Cargar URL';
      }
    }
  }

  async function fetchAbilitiesCsvFromUrl(rawUrl, options = {}) {
    const { silent = false } = options;
    const url = normalizeCsvUrl(rawUrl);
    if (!url) {
      if (!silent) setDataAlert('Introduce una URL CSV válida para la hoja de habilidades.', 'error');
      return false;
    }

    const input = document.getElementById('abilitiesCsvUrlInput');
    if (input && url !== rawUrl.trim()) input.value = url;

    const btn = document.getElementById('btnFetchAbilitiesCsv');
    if (btn && !silent) {
      btn.disabled = true;
      btn.textContent = 'Cargando...';
    }

    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Estado ${response.status}`);
      const csvText = await response.text();
      if (/<!doctype html|<html/i.test(csvText.slice(0, 300))) {
        throw new Error('La URL devolvió HTML en lugar de CSV.');
      }
      const { map, count } = parseAbilitiesFromCsv(csvText);
      const record = saveAbilitiesCache(csvText, url);
      state.remoteAbilities = map;
      state.abilitiesSourceUrl = url;
      state.abilitiesSavedAt = record.savedAt;
      updateAbilitiesSourceInfo();
      if (!silent) {
        setDataAlert(`Cargadas ${count} definiciones de habilidades desde Google Sheets y guardadas en local.`, 'ok');
        showToast(`Habilidades actualizadas (${count})`);
      }
      return true;
    } catch (err) {
      // Si falla la red, mantener la copia guardada en localStorage (si existe)
      const abCached = getCachedAbilities();
      if (abCached && abCached.csvText) {
        try {
          const { map } = parseAbilitiesFromCsv(abCached.csvText);
          state.remoteAbilities = map;
          state.abilitiesSourceUrl = abCached.url || url;
          state.abilitiesSavedAt = abCached.savedAt;
          updateAbilitiesSourceInfo();
          if (!silent) {
            setDataAlert(
              `No se pudo conectar para actualizar habilidades (${err.message}). Se mantuvo la última copia local guardada.`,
              'warning'
            );
          }
          return false;
        } catch {
          // ignore
        }
      }
      if (!silent) {
        setDataAlert(`Error al cargar habilidades CSV: ${err.message}.`, 'error');
      }
      return false;
    } finally {
      if (btn && !silent) {
        btn.disabled = false;
        btn.textContent = 'Cargar';
      }
    }
  }


  // ==================== GESTIÓN DE LA BANDA ====================

  function getUnitDef(unitId) {
    return state.catalog.find((u) => u.id === unitId) || null;
  }

  function addUnitToRoster(unitId) {
    const def = getUnitDef(unitId);
    if (!def) return;

    const existingSameCount = state.roster.filter((r) => r.unitId === unitId).length;
    const defaultRanged = getDefaultRangedOption(def);
   const instance = {
      instanceId: `u-${state.nextInstanceSeq++}`,
      unitId: def.id,
      unitName: def.name,
      alias: existingSameCount > 0 ? `${def.name} #${existingSameCount + 1}` : '',
      selectedEquipmentIds: defaultRanged ? [defaultRanged.id] : [],
      hechizosSeleccionados: [],
      plegariasSeleccionadas: []
    };

    state.roster.push(instance);
    saveWarbandState();
    renderAll();
    showToast(`Añadido: ${formatUnitDisplayName(def)}`);
  }

  function duplicateRosterUnit(instanceId) {
    const source = state.roster.find((r) => r.instanceId === instanceId);
    if (!source) return;
    const def = getUnitDef(source.unitId);
    if (!def) return;

    const count = state.roster.filter((r) => r.unitId === source.unitId).length;
   const clone = {
      instanceId: `u-${state.nextInstanceSeq++}`,
      unitId: source.unitId,
      unitName: source.unitName || def.name,
      alias: `${def.name} #${count + 1}`,
      selectedEquipmentIds: [...source.selectedEquipmentIds],
      hechizosSeleccionados: [...(source.hechizosSeleccionados || [])],
      plegariasSeleccionadas: [...(source.plegariasSeleccionadas || [])]
    };

    const idx = state.roster.findIndex((r) => r.instanceId === instanceId);
    state.roster.splice(idx + 1, 0, clone);
    saveWarbandState();
    renderAll();
    showToast(`Duplicado: ${formatUnitDisplayName(def)}`);
  }

  function removeRosterUnit(instanceId) {
    const idx = state.roster.findIndex((r) => r.instanceId === instanceId);
    if (idx === -1) return;
    state.roster.splice(idx, 1);
    saveWarbandState();
    renderAll();
  }

function togglePower(instanceId, poderTipo, poderNombre) {
    const item = state.roster.find((r) => r.instanceId === instanceId);
    if (!item) return;

    const key = poderTipo === 'hechizo' ? 'hechizosSeleccionados' : 'plegariasSeleccionadas';
    const current = Array.isArray(item[key]) ? [...item[key]] : [];
    const idx = current.indexOf(poderNombre);

    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(poderNombre);
    }

    item[key] = current;
    saveWarbandState();
    renderAll();
  }
 
 function toggleEquipment(instanceId, equipmentId) {
    const item = state.roster.find((r) => r.instanceId === instanceId);
    if (!item) return;
    const unitDef = getUnitDef(item.unitId);
    if (!unitDef) return;
    const targetEq = unitDef.equipment.find((e) => e.id === equipmentId);
    if (!targetEq) return;

    const eqMap = new Map(unitDef.equipment.map((e) => [e.id, e]));
    const mandatoryRanged = hasMandatoryRangedChoice(unitDef);
    const isTargetRanged = isRangedWeaponItem(targetEq);
    const alreadySelected = item.selectedEquipmentIds.includes(equipmentId);

    // Opciones de disparo obligatorias (2+ en Equipo_y_coste): comportamiento radio (siempre 1 activa)
    if (mandatoryRanged && isTargetRanged) {
      if (alreadySelected) {
        renderAll();
        return;
      }
      const removed = [];
      item.selectedEquipmentIds = item.selectedEquipmentIds.filter((eid) => {
        const eq = eqMap.get(eid);
        if (eq && isRangedWeaponItem(eq)) {
          removed.push(eq.name);
          return false;
        }
        return true;
      });
      item.selectedEquipmentIds.push(equipmentId);
      saveWarbandState();
      renderAll();
      if (removed.length > 0) {
        showToast(`${targetEq.name} seleccionada (sustituye a ${removed.join(', ')})`);
      }
      return;
    }

    if (alreadySelected) {
      item.selectedEquipmentIds = item.selectedEquipmentIds.filter((eid) => eid !== equipmentId);
      saveWarbandState();
      renderAll();
      return;
    }

    // Al marcar una opción incompatible, desmarcar automáticamente las excluyentes
    const removedNames = [];
    item.selectedEquipmentIds = item.selectedEquipmentIds.filter((eid) => {
      const existingEq = eqMap.get(eid);
      if (existingEq && areEquipmentItemsIncompatible(existingEq, targetEq, unitDef)) {
        removedNames.push(existingEq.name);
        return false;
      }
      return true;
    });

    item.selectedEquipmentIds.push(equipmentId);
    saveWarbandState();
    renderAll();

    if (removedNames.length > 0) {
      showToast(`${targetEq.name} equipada (se quitó ${removedNames.join(', ')})`);
    }
  }

  function updateAlias(instanceId, alias) {
    const item = state.roster.find((r) => r.instanceId === instanceId);
    if (!item) return;
    item.alias = alias;
    saveWarbandState();
  }

  function clearRoster() {
    if (state.roster.length === 0) return;
    if (!window.confirm('¿Seguro que quieres vaciar toda la banda actual?')) return;
    state.roster = [];
    saveWarbandState();
    renderAll();
    showToast('Banda vaciada');
  }

  // ==================== VALIDACIÓN EN VIVO ====================

function computeInstanceCost(instance, unitDef) {
    const eqMap = new Map(unitDef.equipment.map((e) => [e.id, e]));
    let equipCost = 0;
    const selectedEquipment = [];
    for (const eqId of instance.selectedEquipmentIds) {
      const eq = eqMap.get(eqId);
      if (eq) {
        equipCost += eq.cost;
        selectedEquipment.push(eq);
      }
    }

    const hechizoNames = new Set(instance.hechizosSeleccionados || []);
    const plegariaNames = new Set(instance.plegariasSeleccionadas || []);
    const selectedHechizos = HECHIZOS_DATA.filter((h) => hechizoNames.has(h.nombre));
    const selectedPlegarias = PLEGARIAS_DATA.filter((p) => plegariaNames.has(p.nombre));

    const poderesCost =
      selectedHechizos.reduce((sum, h) => sum + h.mo, 0) +
      selectedPlegarias.reduce((sum, p) => sum + p.mo, 0);

    equipCost += poderesCost;

    return {
      baseCost: unitDef.cost,
      equipCost,
      totalCost: unitDef.cost + equipCost,
      selectedEquipment,
      selectedHechizos,
      selectedPlegarias
    };
  }   

  function evaluateValidation() {
    let totalSpent = 0;
    let heroes = 0;       // Héroes efectivos (incluye Monstruos)
    let esbirros = 0;     // Esbirros efectivos (cada Inferior = 0,5; Monstruos no suman aquí)
    let monsterCount = 0;
    let inferiorCount = 0;
    let disparo = 0;
    let combate = 0;

    const unitCountsById = new Map();
    const unitConflictsMap = new Map();
    const equipmentIssues = [];
    const rosterUnits = [];

    for (const inst of state.roster) {
      const def = getUnitDef(inst.unitId);
      if (!def) continue;

      const costInfo = computeInstanceCost(inst, def);
      totalSpent += costInfo.totalCost;

      unitCountsById.set(def.id, (unitCountsById.get(def.id) || 0) + 1);
      rosterUnits.push({ instance: inst, unit: def, costInfo });

      const isMonstruo = isMonstruoUnit(def);
      const isInferior = isInferiorUnit(def);

      // Regla de composición:
      // - Monstruo cuenta como 1 Héroe en lugar de esbirro para la proporción 1:2.
      // - Inferior cuenta como 0,5 esbirros para la proporción 1:2.
      if (isMonstruo) {
        heroes += 1;
        monsterCount += 1;
      } else if (def.role === 'heroe') {
        heroes += 1;
      } else if (isInferior) {
        esbirros += 0.5;
        inferiorCount += 1;
      } else {
        esbirros += 1;
      }

      if (def.isShooting) disparo += 1;
      else combate += 1;

      const conflictInfo = evaluateUnitConflicts(inst, def);
      unitConflictsMap.set(inst.instanceId, conflictInfo);
      if (conflictInfo.activeErrors.length > 0) {
        const displayName = inst.alias.trim() || def.name;
        for (const msg of conflictInfo.activeErrors) {
          equipmentIssues.push(`${displayName}: ${msg}`);
        }
      }
    }

    // Evitar errores de coma flotante
    const heroesRounded = Math.round(heroes * 100) / 100;
    const esbirrosRounded = Math.round(esbirros * 100) / 100;
    const maxHeroesAllowed = Math.round(2 * esbirrosRounded * 100) / 100;

    const rule1Ok = heroesRounded <= maxHeroesAllowed;
    const rule2Ok = disparo <= combate;

    const limitIssues = [];
    for (const [unitId, count] of unitCountsById.entries()) {
      const def = getUnitDef(unitId);
      const max = def ? getUnitMax(def) : null;
      if (def && max && count > max) {
        limitIssues.push(`${formatUnitDisplayName(def)}: llevas ${count} (máx. ${max})`);
      }
    }
    const rule3Ok = limitIssues.length === 0;
    const rule4Ok = equipmentIssues.length === 0;

    const ratioNotes = [];
    if (monsterCount > 0) ratioNotes.push(`${monsterCount} Monstruo`);
    if (inferiorCount > 0) ratioNotes.push(`${inferiorCount} Inferior`);
    const ratioNoteStr = ratioNotes.length ? ` [${ratioNotes.join(', ')}]` : '';

    const rules = [
      {
        id: 'rule1',
        title: '1. Héroes ≤ 2 × Esbirros',
        ok: rule1Ok,
        alwaysShow: true,
        detail: rule1Ok
          ? `${formatDecimalEs(heroesRounded)} héroe(s) y ${formatDecimalEs(esbirrosRounded)} esbirro(s) (máx. ${formatDecimalEs(maxHeroesAllowed)})${ratioNoteStr}`
          : `${formatDecimalEs(heroesRounded)} héroe(s) excede máx. ${formatDecimalEs(maxHeroesAllowed)} (${formatDecimalEs(esbirrosRounded)} esbirro(s))${ratioNoteStr}`
      },
      {
        id: 'rule2',
        title: '2. Disparo ≤ Combate',
        ok: rule2Ok,
        alwaysShow: true,
        detail: rule2Ok
          ? `${disparo} disparo frente a ${combate} combate`
          : `${disparo} disparo supera a ${combate} combate`
      },
      {
        id: 'rule3',
        title: 'Límite de unidad',
        ok: rule3Ok,
        alwaysShow: false,
        detail: rule3Ok ? 'Dentro de los límites' : limitIssues.join(' · ')
      },
      {
        id: 'rule4',
        title: 'Equipo incompatible',
        ok: rule4Ok,
        alwaysShow: false,
        detail: rule4Ok ? 'Sin conflictos' : `${equipmentIssues.length} conflicto(s): ${equipmentIssues[0]}`
      }
    ];

    // Hook para reglas personalizadas por banda en FACTION_RULES
    const factionCfg = getFactionRuleConfig(state.selectedFaction);
    if (factionCfg && typeof factionCfg.customValidator === 'function') {
      const extraRules = factionCfg.customValidator({
        faction: state.selectedFaction,
        rosterUnits,
        heroesEfectivos: heroesRounded,
        esbirrosEfectivos: esbirrosRounded,
        disparo,
        combate,
        budget: state.budget,
        totalSpent
      });
      if (Array.isArray(extraRules)) {
        for (const r of extraRules) {
          rules.push({
            id: r.id || `custom-${rules.length + 1}`,
            title: r.title || 'Regla de banda',
            ok: Boolean(r.ok),
            alwaysShow: r.alwaysShow !== false,
            detail: r.detail || ''
          });
        }
      }
    }

    const remaining = state.budget - totalSpent;
    const overBudget = remaining < 0;

    return {
      totalSpent,
      remaining,
      overBudget,
      heroes: heroesRounded,
      esbirros: esbirrosRounded,
      monsterCount,
      inferiorCount,
      disparo,
      combate,
      totalUnits: state.roster.length,
      rules,
      allRulesValid: rules.every((r) => r.ok) && !overBudget,
      limitIssues,
      equipmentIssues,
      unitConflictsMap
    };
  }

  // ==================== RENDERIZADO ====================

  function renderSourceStatus() {
    const badge = document.getElementById('sourceBadge');
    const meta = document.getElementById('sourceMeta');
    if (!badge || !meta) return;

    badge.className = 'source-badge';
    if (state.sourceType === 'live') {
      badge.classList.add('source-live');
      badge.textContent = 'Google Sheets (en vivo)';
    } else if (state.sourceType === 'cache') {
      badge.classList.add('source-cache');
      badge.textContent = 'Copia local (sin conexión)';
    } else if (state.sourceType === 'manual') {
      badge.classList.add('source-manual');
      badge.textContent = 'CSV manual';
    } else {
      badge.classList.add('source-sample');
      badge.textContent = 'Copia integrada (respaldo)';
    }

    const timeText = formatDateTime(state.sourceSavedAt);
    meta.textContent = timeText
      ? `${state.availableFactions.length} bandas · Copia local: ${timeText}`
      : `${state.availableFactions.length} bandas · ${state.catalog.length} perfiles en ${state.selectedFaction}`;
  }

function updateAbilitiesSourceInfo() {
    const el = document.getElementById('abilitiesSourceInfo');
    if (!el) return;
    const count = Object.keys(state.remoteAbilities || {}).length;
    const when = formatDateTime(state.abilitiesSavedAt);
    if (count > 0) {
      el.textContent = when
        ? `Habilidades cargadas: ${count} (copia local: ${when})`
        : `Habilidades cargadas: ${count}`;
    } else {
      el.textContent = 'Usando diccionario interno de habilidades.';
    }
  }
  
function renderStatusStrip(validation) {
    document.getElementById('totalSpent').textContent = formatMo(validation.totalSpent);
    document.getElementById('budgetDisplay').textContent = formatMo(state.budget);

    const remEl = document.getElementById('budgetRemaining');
    if (validation.overBudget) {
      remEl.className = 'remaining-pill over';
      remEl.textContent = `Excede ${formatMo(Math.abs(validation.remaining))} mo`;
    } else {
      remEl.className = 'remaining-pill ok';
      remEl.textContent = `${formatMo(validation.remaining)} mo libres`;
    }

    const pct = state.budget > 0 ? (validation.totalSpent / state.budget) * 100 : validation.totalSpent > 0 ? 100 : 0;
    const bar = document.getElementById('budgetProgressBar');
    bar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    bar.className = 'budget-bar-fill';
    if (validation.overBudget) bar.classList.add('over');
    else if (pct >= 85) bar.classList.add('near');

    const progWrap = document.getElementById('budgetProgressWrap');
    progWrap.setAttribute('aria-valuemax', String(state.budget));
    progWrap.setAttribute('aria-valuenow', String(validation.totalSpent));

    document.getElementById('countTotal').textContent = String(validation.totalUnits);
    document.getElementById('countHeroes').textContent = formatDecimalEs(validation.heroes);
    document.getElementById('countEsbirros').textContent = formatDecimalEs(validation.esbirros);
    document.getElementById('countDisparo').textContent = String(validation.disparo);
    document.getElementById('countCombate').textContent = String(validation.combate);

    const visibleRules = validation.rules.filter((rule) => rule.alwaysShow || !rule.ok);
    const grid = document.getElementById('validationGrid');
    grid.innerHTML = visibleRules
      .map(
        (rule) => `
        <div class="val-card ${rule.ok ? 'ok' : 'invalid'}">
          <div class="val-card-head">
            <span class="val-icon" aria-hidden="true">${rule.ok ? '✓' : '✕'}</span>
            <span>${escapeHtml(rule.title)}</span>
          </div>
          <div class="val-detail">${escapeHtml(rule.detail)}</div>
        </div>`
      )
      .join('');
  }

  function renderStatGrid(stats) {
    return `
      <div class="stat-grid">
        <div class="stat-box"><span class="stat-label">Mov</span><span class="stat-value">${escapeHtml(stats.mov)}</span></div>
        <div class="stat-box"><span class="stat-label">Ata</span><span class="stat-value">${escapeHtml(stats.ata)}</span></div>
        <div class="stat-box"><span class="stat-label">Imp</span><span class="stat-value">${escapeHtml(stats.imp)}</span></div>
        <div class="stat-box"><span class="stat-label">Res</span><span class="stat-value">${escapeHtml(stats.res)}</span></div>
        <div class="stat-box"><span class="stat-label">Her</span><span class="stat-value">${escapeHtml(stats.her)}</span></div>
      </div>
    `;
  }

  function renderAbilitiesRow(unit, labelText) {
    const list = unit.abilitiesList || [];
    if (list.length === 0) return '';
    const buttons = list
      .map((ab) => {
        const norm = normalizeText(ab);
        const extraClass =
          norm === 'inferior'
            ? ' ability-tag-inferior'
            : norm === 'monstruo'
              ? ' ability-tag-monstruo'
              : '';
        return `<button type="button" class="ability-tag${extraClass}" data-ability-name="${escapeHtml(ab)}" data-ability-kind="Habilidad">${escapeHtml(ab)}</button>`;
      })
      .join('');
    return `<div class="abilities-line"><strong>${escapeHtml(labelText)}</strong>${buttons}</div>`;
  }

  function renderCatalogCard(unit) {
    const max = getUnitMax(unit);
    const currentCount = state.roster.filter((r) => r.unitId === unit.id).length;
    const limitReached = max && currentCount >= max;

    const eqSummaryHtml = unit.equipment.length
      ? `<div class="equip-preview"><strong>Equipo opcional:</strong>${unit.equipment
          .map(
            (e) =>
              `<button type="button" class="equip-preview-btn" data-ability-name="${escapeHtml(e.name)}" data-ability-kind="Equipo" data-ability-inline="${escapeHtml(e.description || '')}">${escapeHtml(e.name)} (${formatMo(e.cost)})</button>`
          )
          .join('')}</div>`
      : '';

    return `
      <article class="unit-card">
        <div class="unit-card-top">
          <div class="unit-identity">
            <div class="unit-name-row">
              <span class="unit-name">${escapeHtml(formatUnitDisplayName(unit))}</span>
              <span class="badge ${unit.role === 'heroe' ? 'badge-heroe' : 'badge-esbirro'}">
                ${unit.role === 'heroe' ? 'Héroe' : 'Esbirro'}
              </span>
              <span class="badge ${unit.isShooting ? 'badge-disparo' : 'badge-combate'}">
                ${unit.isShooting ? 'Disparo' : 'Combate'}
              </span>
            </div>
          </div>
          <div class="unit-actions">
            <span class="cost-pill">${formatMo(unit.cost)} mo</span>
            <button
              type="button"
              class="btn btn-add"
              data-add-unit="${escapeHtml(unit.id)}"
              title="${limitReached ? `Ya llevas el máximo (${max}) de ${unit.name}` : 'Añadir a tu banda'}"
            >
              + Añadir
            </button>
          </div>
        </div>
        ${renderStatGrid(unit.stats)}
        ${renderAbilitiesRow(unit, 'Habilidades:')}
        ${eqSummaryHtml}
      </article>
    `;
  }

  function renderCatalog() {
    const container = document.getElementById('catalogContainer');
    const q = normalizeText(state.searchQuery);

    const filtered = state.catalog.filter((u) => {
      if (state.activeFilter === 'heroe' && u.role !== 'heroe') return false;
      if (state.activeFilter === 'esbirro' && u.role !== 'esbirro') return false;
      if (state.activeFilter === 'disparo' && !u.isShooting) return false;
      if (state.activeFilter === 'combate' && u.isShooting) return false;

      if (q) {
        const haystack = normalizeText(
          [
            formatUnitDisplayName(u),
            u.abilities,
            u.equipment.map((e) => `${e.name} ${e.description}`).join(' ')
          ].join(' ')
        );
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">⌕</div>
          <h3>Sin resultados</h3>
          <p>Ninguna unidad de ${escapeHtml(state.selectedFaction)} coincide con el filtro o búsqueda actual.</p>
        </div>
      `;
      return;
    }

    const heroes = filtered.filter((u) => u.role === 'heroe');
    const esbirros = filtered.filter((u) => u.role === 'esbirro');
    const sections = [];

    if (heroes.length > 0) {
      sections.push(`
        <div class="group-section">
          <h3 class="group-title">
            <span>Héroes</span>
            <span class="group-title-meta">${heroes.length}</span>
          </h3>
          ${heroes.map((u) => renderCatalogCard(u)).join('')}
        </div>
      `);
    }

    if (esbirros.length > 0) {
      sections.push(`
        <div class="group-section">
          <h3 class="group-title">
            <span>Esbirros</span>
            <span class="group-title-meta">${esbirros.length}</span>
          </h3>
          ${esbirros.map((u) => renderCatalogCard(u)).join('')}
        </div>
      `);
    }

    container.innerHTML = sections.join('');
  }

  function renderRosterCard(instance, unitDef, validation) {
    const costInfo = computeInstanceCost(instance, unitDef);
    const conflictInfo = validation.unitConflictsMap.get(instance.instanceId) || {
      activeErrors: [],
      conflictedItemIds: new Set(),
      hintMap: new Map()
    };
    const hasError = conflictInfo.activeErrors.length > 0;
    const selectedSet = new Set(instance.selectedEquipmentIds);
    const mandatoryRanged = hasMandatoryRangedChoice(unitDef);
    const rangedItems = mandatoryRanged ? unitDef.equipment.filter(isRangedWeaponItem) : [];
    const regularItems = mandatoryRanged
      ? unitDef.equipment.filter((eq) => !isRangedWeaponItem(eq))
      : unitDef.equipment;

    const renderEquipChip = (eq, inputType) => {
      const isSelected = selectedSet.has(eq.id);
      const inConflict = conflictInfo.conflictedItemIds.has(eq.id);
      const hints = conflictInfo.hintMap.get(eq.id) || [];
      const hasHint = !isSelected && inputType === 'checkbox' && hints.length > 0;
      const classes = ['equip-chip'];
      if (isSelected) classes.push('selected');
      if (inConflict) classes.push('in-conflict');
      else if (hasHint) classes.push('conflict-hint');

      const tooltipParts = [];
      if (eq.description) tooltipParts.push(eq.description);
      if (inConflict) tooltipParts.push('Incompatible con otro equipo seleccionado.');
      else if (hasHint) tooltipParts.push(hints.join(' · '));

      const nameAttr =
        inputType === 'radio' ? `name="ranged-${escapeHtml(instance.instanceId)}"` : '';

      return `
        <label class="${classes.join(' ')}" title="${escapeHtml(tooltipParts.join(' — '))}">
          <input
            type="${inputType}"
            ${nameAttr}
            data-toggle-eq="${escapeHtml(eq.id)}"
            data-instance-id="${escapeHtml(instance.instanceId)}"
            ${isSelected ? 'checked' : ''}
          />
          <span>${escapeHtml(eq.name)}</span>
          <span class="equip-cost">+${formatMo(eq.cost)}</span>
          ${inConflict ? '<span class="equip-hint-tag">Incomp.</span>' : hasHint ? '<span class="equip-hint-tag">Cambia</span>' : ''}
          <button
            type="button"
            class="equip-info-btn"
            data-ability-name="${escapeHtml(eq.name)}"
            data-ability-kind="Equipo"
            data-ability-inline="${escapeHtml(eq.description || '')}"
            title="Ver descripción de ${escapeHtml(eq.name)}"
            aria-label="Ver descripción de ${escapeHtml(eq.name)}"
          >i</button>
        </label>
      `;
    };

    const rangedGroupHtml = rangedItems.length
      ? `
        <div class="equip-subgroup">
          <div class="equip-subgroup-label">Arma de disparo (elige 1)</div>
          <div class="equip-chips">
            ${rangedItems.map((eq) => renderEquipChip(eq, 'radio')).join('')}
          </div>
        </div>
      `
      : '';

    const regularGroupHtml = regularItems.length
      ? `
        <div class="equip-subgroup">
          ${rangedItems.length ? '<div class="equip-subgroup-label">Otro equipo</div>' : ''}
          <div class="equip-chips">
            ${regularItems.map((eq) => renderEquipChip(eq, 'checkbox')).join('')}
          </div>
        </div>
      `
      : '';

    const errorHtml = hasError
      ? `
        <div class="unit-error-box" role="alert">
          ${conflictInfo.activeErrors.map((err) => `<div><strong>⚠</strong> ${escapeHtml(err)}</div>`).join('')}
        </div>
      `
      : '';

const buildPowersGroupHtml = (tipo, catalogo, selectedList) => {
      const selectedSet = new Set(selectedList || []);
      const titleText = tipo === 'hechizo' ? 'Hechizos (puedes elegir varios)' : 'Plegarias (puedes elegir varias)';
      const selectedItems = catalogo.filter((item) => selectedSet.has(item.nombre));

      const chipsHtml = catalogo
        .map((item) => {
          const checked = selectedSet.has(item.nombre);
          const inlineDesc = `Alcance: ${item.alcance} · ${item.efecto}`;
          return `
            <label class="equip-chip ${checked ? 'selected' : ''}" title="${escapeHtml(inlineDesc)}">
              <input
                type="checkbox"
                data-toggle-poder="${escapeHtml(item.nombre)}"
                data-poder-tipo="${escapeHtml(tipo)}"
                data-instance-id="${escapeHtml(instance.instanceId)}"
                ${checked ? 'checked' : ''}
              />
              <span>${escapeHtml(item.nombre)}</span>
              <span class="equip-cost">+${formatMo(item.mo)}</span>
              <button
                type="button"
                class="equip-info-btn"
                data-ability-name="${escapeHtml(item.nombre)}"
                data-ability-kind="${tipo === 'hechizo' ? 'Hechizo' : 'Plegaria'}"
                data-ability-inline="${escapeHtml(inlineDesc)}"
                title="Ver descripción de ${escapeHtml(item.nombre)}"
                aria-label="Ver descripción de ${escapeHtml(item.nombre)}"
              >i</button>
            </label>
          `;
        })
        .join('');

      const descriptionsHtml = selectedItems.length
        ? `
          <div class="poderes-descriptions">
            ${selectedItems
              .map(
                (item) => `
              <div class="cost-breakdown">
                <strong>${escapeHtml(item.nombre)}</strong> (Alc. ${escapeHtml(item.alcance)}, +${formatMo(item.mo)} mo): ${escapeHtml(item.efecto)}
              </div>
            `
              )
              .join('')}
          </div>
        `
        : '';

      return `
        <div class="equip-subgroup">
          <div class="equip-subgroup-label">${escapeHtml(titleText)}</div>
          <div class="equip-chips">${chipsHtml}</div>
          ${descriptionsHtml}
        </div>
      `;
    };

    const hasHechizos = hasAbility(unitDef, 'Hechizos');
    const hasPlegarias = hasAbility(unitDef, 'Plegarias');
    const powersGroupHtml =
      (hasHechizos ? buildPowersGroupHtml('hechizo', HECHIZOS_DATA, instance.hechizosSeleccionados) : '') +
      (hasPlegarias ? buildPowersGroupHtml('plegaria', PLEGARIAS_DATA, instance.plegariasSeleccionadas) : '');
const showEquipmentSection = unitDef.equipment.length > 0 || Boolean(powersGroupHtml);
    const equipmentSectionHtml = showEquipmentSection
      ? `
        <div class="equipment-section">
          <div class="equipment-title">
            <span>Equipo / Habilidades de pago</span>
            <span>+${formatMo(costInfo.equipCost)} mo</span>
          </div>
          ${rangedGroupHtml}
          ${regularGroupHtml}
          ${powersGroupHtml}
          ${errorHtml}
        </div>
      `
      : errorHtml;

    return `
      <article class="unit-card ${hasError ? 'has-error' : ''}" data-roster-card="${escapeHtml(instance.instanceId)}">
        <div class="unit-card-top">
          <div class="unit-identity">
            <div class="unit-name-row">
              <span class="unit-name">${escapeHtml(formatUnitDisplayName(unitDef))}</span>
              <span class="badge ${unitDef.role === 'heroe' ? 'badge-heroe' : 'badge-esbirro'}">
                ${unitDef.role === 'heroe' ? 'Héroe' : 'Esbirro'}
              </span>
              <span class="badge ${unitDef.isShooting ? 'badge-disparo' : 'badge-combate'}">
                ${unitDef.isShooting ? 'Disparo' : 'Combate'}
              </span>
            </div>
            <input
              type="text"
              class="alias-input"
              data-alias-id="${escapeHtml(instance.instanceId)}"
              value="${escapeHtml(instance.alias)}"
              placeholder="Alias opcional"
              maxlength="40"
              aria-label="Alias para ${escapeHtml(unitDef.name)}"
            />
          </div>

          <div class="unit-actions">
            <div>
              <div class="cost-pill">${formatMo(costInfo.totalCost)} mo</div>
              ${costInfo.equipCost > 0 ? `<div class="cost-breakdown">${formatMo(costInfo.baseCost)} + ${formatMo(costInfo.equipCost)}</div>` : ''}
            </div>
            <button
              type="button"
              class="btn-icon-only"
              data-dup-unit="${escapeHtml(instance.instanceId)}"
              title="Duplicar esta miniatura"
              aria-label="Duplicar ${escapeHtml(unitDef.name)}"
            >
              ⧉
            </button>
            <button
              type="button"
              class="btn-icon-only danger"
              data-remove-unit="${escapeHtml(instance.instanceId)}"
              title="Quitar de la banda"
              aria-label="Quitar ${escapeHtml(unitDef.name)}"
            >
              ✕
            </button>
          </div>
        </div>

        ${renderStatGrid(unitDef.stats)}
        ${renderAbilitiesRow(unitDef, 'Habilidades base:')}
        ${equipmentSectionHtml}
      </article>
    `;
  }

  function renderRoster(validation) {
    const container = document.getElementById('rosterContainer');
    const clearBtn = document.getElementById('btnClearRoster');
    clearBtn.disabled = state.roster.length === 0;

    if (state.roster.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">✦</div>
          <h3>Tu banda de ${escapeHtml(state.selectedFaction)} está vacía</h3>
          <p>Añade Héroes y Esbirros desde el catálogo de la izquierda para empezar tu lista de ${formatMo(state.budget)} mo.</p>
        </div>
      `;
      return;
    }

    const heroEntries = [];
    const esbirroEntries = [];
    let heroTotal = 0;
    let esbirroTotal = 0;

    for (const inst of state.roster) {
      const def = getUnitDef(inst.unitId);
      if (!def) continue;
      const costInfo = computeInstanceCost(inst, def);
      if (def.role === 'heroe') {
        heroTotal += costInfo.totalCost;
        heroEntries.push({ inst, def });
      } else {
        esbirroTotal += costInfo.totalCost;
        esbirroEntries.push({ inst, def });
      }
    }

    const sections = [];
    if (heroEntries.length > 0) {
      sections.push(`
        <div class="group-section">
          <h3 class="group-title">
            <span>Héroes (${heroEntries.length})</span>
            <span class="group-title-meta">${formatMo(heroTotal)} mo</span>
          </h3>
          ${heroEntries.map((e) => renderRosterCard(e.inst, e.def, validation)).join('')}
        </div>
      `);
    }

    if (esbirroEntries.length > 0) {
      sections.push(`
        <div class="group-section">
          <h3 class="group-title">
            <span>Esbirros (${esbirroEntries.length})</span>
            <span class="group-title-meta">${formatMo(esbirroTotal)} mo</span>
          </h3>
          ${esbirroEntries.map((e) => renderRosterCard(e.inst, e.def, validation)).join('')}
        </div>
      `);
    }

    container.innerHTML = sections.join('');
  }

  function renderAll() {
    lastValidation = evaluateValidation();
    renderSourceStatus();
    renderStatusStrip(lastValidation);
    renderCatalog();
    renderRoster(lastValidation);

    const exportModal = document.getElementById('exportModal');
    if (exportModal && !exportModal.classList.contains('hidden')) {
      renderExportPreview();
    }
  }

  // ==================== MODAL DE HABILIDAD / EQUIPO ====================

  function openAbilityModal(name, kind = 'Habilidad', inlineDesc = '') {
    const info = lookupAbilityInfo(name, inlineDesc);
    const kindEl = document.getElementById('abilityModalKind');
    const titleEl = document.getElementById('abilityModalTitle');
    const bodyEl = document.getElementById('abilityModalBody');
    const noteEl = document.getElementById('abilityModalNote');

    const norm = normalizeText(name);
    if (norm === 'inferior' || norm === 'monstruo') {
      kindEl.textContent = 'Habilidad · Regla de composición';
    } else {
      kindEl.textContent = kind;
    }

    titleEl.textContent = info.name;
    bodyEl.textContent = info.description;

    if (info.isCustomDefined) {
      noteEl.classList.add('hidden');
      noteEl.textContent = '';
    } else {
      noteEl.classList.remove('hidden');
      noteEl.textContent =
        'Puedes añadir su texto exacto en ABILITIES_DICTIONARY dentro de app.js o conectar una segunda hoja CSV (Nombre,Descripcion) desde «Datos CSV».';
    }

    openModal('abilityModal');
  }

  // ==================== EXPORTACIÓN WHATSAPP / DISCORD ====================

  function buildExportText(format, includeStats) {
    const v = lastValidation || evaluateValidation();
    const isDiscord = format === 'discord';
    const b = (text) => (isDiscord ? `**${text}**` : `*${text}*`);
    const i = (text) => (isDiscord ? `*${text}*` : `_${text}_`);

    const lines = [];
    const headerTitle = state.warbandName.trim() || `Banda de ${state.selectedFaction}`;
    lines.push(`${b(headerTitle)} (${state.selectedFaction}) — ${formatMo(v.totalSpent)} / ${formatMo(state.budget)} mo`);

    const ratioInfo = [];
    if (v.monsterCount > 0) ratioInfo.push(`${v.monsterCount} Monstruo`);
    if (v.inferiorCount > 0) ratioInfo.push(`${v.inferiorCount} Inferior`);
    const extraRatioText = ratioInfo.length ? ` [${ratioInfo.join(', ')}]` : '';

    const countsLine = `Miniaturas: ${v.totalUnits} (${formatDecimalEs(v.heroes)} Héroes · ${formatDecimalEs(v.esbirros)} Esbirros${extraRatioText}) | Disparo: ${v.disparo} · Combate: ${v.combate}`;
    lines.push(i(countsLine));

    if (v.allRulesValid) {
      lines.push(`Estado: ✅ Lista válida`);
    } else {
      const issues = [];
      if (v.overBudget) {
        issues.push(`Excede presupuesto por ${formatMo(Math.abs(v.remaining))} mo`);
      }
      for (const r of v.rules) {
        if (!r.ok) issues.push(`${r.title} (${r.detail})`);
      }
      lines.push(`Estado: ⚠️ Revisar reglas:`);
      for (const issue of issues) {
        lines.push(`  • ${issue}`);
      }
    }

    const heroEntries = [];
    const esbirroEntries = [];
    for (const inst of state.roster) {
      const def = getUnitDef(inst.unitId);
      if (!def) continue;
      if (def.role === 'heroe') heroEntries.push({ inst, def });
      else esbirroEntries.push({ inst, def });
    }

    const renderGroup = (heading, entries) => {
      if (entries.length === 0) return;
      const groupTotal = entries.reduce(
        (sum, e) => sum + computeInstanceCost(e.inst, e.def).totalCost,
        0
      );
      lines.push('');
      lines.push(b(`${heading} (${entries.length}) — ${formatMo(groupTotal)} mo`));

      for (const { inst, def } of entries) {
        const costInfo = computeInstanceCost(inst, def);
        const tag = def.isShooting ? 'Disparo' : 'Combate';
        const displayName = formatUnitDisplayName(def);
        const title = inst.alias.trim()
          ? `${inst.alias.trim()} (${displayName})`
          : displayName;

   const extras = costInfo.selectedEquipment.map((eq) => `${eq.name} (+${formatMo(eq.cost)})`);
        for (const h of costInfo.selectedHechizos || []) {
          extras.push(`Hechizo: ${h.nombre} (+${formatMo(h.mo)})`);
        }
        for (const p of costInfo.selectedPlegarias || []) {
          extras.push(`Plegaria: ${p.nombre} (+${formatMo(p.mo)})`);
        }
     const eqSuffix = extras.length ? ` | Equipo: ${extras.join(', ')}` : '';
        lines.push(`• ${b(title)} [${tag}] — ${formatMo(costInfo.totalCost)} mo${eqSuffix}`);

        if (includeStats) {
          const statStr = `Mov ${def.stats.mov} | Ata ${def.stats.ata} | Imp ${def.stats.imp} | Res ${def.stats.res} | Her ${def.stats.her}`;
          lines.push(isDiscord ? `  \`${statStr}\`` : `  ${i(statStr)}`);
          if (def.abilities && def.abilities !== '-') {
            lines.push(`  Hab.: ${def.abilities}`);
          }
        }

        const cInfo = v.unitConflictsMap.get(inst.instanceId);
        if (cInfo && cInfo.activeErrors.length > 0) {
          lines.push(`  ⚠️ ${cInfo.activeErrors.join('; ')}`);
        }
      }
    };

    if (state.roster.length === 0) {
      lines.push('');
      lines.push(i('(La banda todavía no tiene miniaturas)'));
    } else {
      renderGroup('Héroes', heroEntries);
      renderGroup('Esbirros', esbirroEntries);
    }

    lines.push('');
    lines.push(`${b('Total:')} ${formatMo(v.totalSpent)} mo (${v.overBudget ? `excede ${formatMo(Math.abs(v.remaining))} mo` : `${formatMo(v.remaining)} mo restantes`})`);

    return lines.join('\n');
  }

  function renderExportPreview() {
    const v = lastValidation || evaluateValidation();
    const banner = document.getElementById('exportWarningBanner');
    if (v.allRulesValid) {
      banner.classList.add('hidden');
      banner.textContent = '';
    } else {
      banner.classList.remove('hidden');
      banner.textContent = 'Atención: tu lista tiene reglas incumplidas o supera el presupuesto. Los avisos aparecerán en el resumen.';
    }

    document.getElementById('exportPreview').value = buildExportText(
      state.exportFormat,
      state.exportIncludeStats
    );
  }

  async function copyExportText() {
    const textarea = document.getElementById('exportPreview');
    const feedback = document.getElementById('copyFeedback');
    const text = textarea.value;
    let copied = false;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      textarea.focus();
      textarea.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
    }

    if (copied) {
      feedback.textContent = '¡Copiado al portapapeles!';
      showToast(`Lista copiada para ${state.exportFormat === 'discord' ? 'Discord' : 'WhatsApp'}`);
      setTimeout(() => {
        feedback.textContent = '';
      }, 2600);
    } else {
      feedback.textContent = 'Selecciona el texto y pulsa Ctrl+C.';
    }
  }

  // ==================== MODALES Y PLANTILLAS ====================

  function updateCacheInfoBox() {
    const box = document.getElementById('cacheInfoBox');
    const cachedBtn = document.getElementById('btnUseCached');
    const cached = getCachedCsv();

    if (cached && cached.csvText) {
      const when = formatDateTime(cached.savedAt) || 'fecha desconocida';
      const origin = cached.url ? `URL: ${cached.url}` : 'CSV cargado manualmente';
      box.innerHTML = `<strong>Copia local guardada:</strong> ${escapeHtml(when)} — ${escapeHtml(origin)}`;
      cachedBtn.disabled = false;
    } else {
      box.innerHTML = '<strong>Copia local:</strong> aún no se ha guardado ningún CSV externo en este navegador.';
      cachedBtn.disabled = true;
    }
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove('hidden');
    if (id === 'dataModal') {
      const urlInput = document.getElementById('csvUrlInput');
      const cached = getCachedCsv();
      if (!urlInput.value) {
        urlInput.value = cached && cached.url ? cached.url : DEFAULT_CSV_URL;
      }
      const abInput = document.getElementById('abilitiesCsvUrlInput');
      if (abInput && !abInput.value) {
        const abCached = getCachedAbilities();
        abInput.value = (abCached && abCached.url) || DEFAULT_ABILITIES_CSV_URL || '';
      }
      updateAbilitiesSourceInfo();
      updateCacheInfoBox();
    } else if (id === 'exportModal') {
      document.getElementById('copyFeedback').textContent = '';
      renderExportPreview();
    }
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add('hidden');
  }

  function downloadCsvFile(filename, content) {
    const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function downloadTemplateCsv() {
    downloadCsvFile('plantilla-bandas.csv', SAMPLE_UNITS_CSV);
    showToast('Plantilla de bandas descargada');
  }

  function downloadAbilitiesTemplateCsv() {
    const csvLines = ['Nombre,Descripcion'];
    const keys = Object.keys(ABILITIES_DICTIONARY).sort((a, b) => a.localeCompare(b, 'es'));
    for (const k of keys) {
      const desc = String(ABILITIES_DICTIONARY[k] || '').replace(/"/g, '""');
      csvLines.push(`"${k.replace(/"/g, '""')}","${desc}"`);
    }
    downloadCsvFile('plantilla-habilidades.csv', csvLines.join('\n'));
    showToast('Plantilla de habilidades descargada');
  }

// ==================== BANDAS GUARDADAS EN LOCAL ====================

  function getSavedWarbands() {
    const list = safeStorageGet(STORAGE_KEYS.savedWarbands);
    return Array.isArray(list) ? list : [];
  }

  function renderSavedWarbandsSelect(selectedId = '') {
    const sel = document.getElementById('savedWarbandsSelect');
    const delBtn = document.getElementById('btnDeleteSavedWarband');
    if (!sel) return;

    const list = getSavedWarbands();
    const opts = [`<option value="">— Bandas guardadas (${list.length}) —</option>`];
    for (const item of list) {
      const label = `${item.warbandName} (${item.selectedFaction} · ${formatMo(item.totalSpent || 0)} mo)`;
      opts.push(
        `<option value="${escapeHtml(item.id)}" ${item.id === selectedId ? 'selected' : ''}>${escapeHtml(label)}</option>`
      );
    }
    sel.innerHTML = opts.join('');
    if (delBtn) delBtn.disabled = !sel.value;
  }

  function saveCurrentWarbandInApp() {
    const v = lastValidation || evaluateValidation();
    const name = state.warbandName.trim() || `Banda de ${state.selectedFaction}`;
    const list = getSavedWarbands();

    const id = `${slugify(state.selectedFaction)}__${slugify(name)}`;
    const record = {
      id,
      warbandName: name,
      selectedFaction: state.selectedFaction,
      budget: state.budget,
      totalSpent: v.totalSpent,
      roster: state.roster,
      nextInstanceSeq: state.nextInstanceSeq,
      savedAt: new Date().toISOString()
    };

    const existingIdx = list.findIndex((item) => item.id === id);
    if (existingIdx >= 0) {
      list[existingIdx] = record;
    } else {
      list.unshift(record);
    }

    safeStorageSet(STORAGE_KEYS.savedWarbands, list);
    renderSavedWarbandsSelect(id);
    showToast(existingIdx >= 0 ? `Banda «${name}» actualizada` : `Banda «${name}» guardada`);
  }

  function loadSavedWarbandById(id) {
    if (!id) return;
    const item = getSavedWarbands().find((w) => w.id === id);
    if (!item) return;

    state.selectedFaction = item.selectedFaction || DEFAULT_FACTION;
    state.warbandName = item.warbandName || `Banda de ${state.selectedFaction}`;
    state.budget = Number.isFinite(Number(item.budget)) ? Number(item.budget) : 150;
    state.roster = Array.isArray(item.roster) ? item.roster : [];
    state.nextInstanceSeq = Number.isFinite(Number(item.nextInstanceSeq)) ? Number(item.nextInstanceSeq) : 1;

    const targetNorm = normalizeText(state.selectedFaction);
    state.catalog = state.allUnits.filter((u) => normalizeText(u.banda) === targetNorm);

    const nameInput = document.getElementById('warbandName');
    const budgetInput = document.getElementById('budgetInput');
    if (nameInput) nameInput.value = state.warbandName;
    if (budgetInput) budgetInput.value = String(state.budget);

    renderFactionSelector();
    reconcileRosterWithCatalog();
    saveWarbandState();
    renderAll();
    renderSavedWarbandsSelect(id);
    showToast(`Cargada «${state.warbandName}»`);
  }

  function deleteSavedWarband() {
    const sel = document.getElementById('savedWarbandsSelect');
    if (!sel || !sel.value) return;
    const id = sel.value;
    const list = getSavedWarbands();
    const target = list.find((w) => w.id === id);
    if (!target) return;
    if (!window.confirm(`¿Borrar la banda guardada «${target.warbandName}»?`)) return;

    const next = list.filter((w) => w.id !== id);
    safeStorageSet(STORAGE_KEYS.savedWarbands, next);
    renderSavedWarbandsSelect('');
    showToast(`Banda «${target.warbandName}» borrada`);
  }
     

  // ==================== EXPORTAR PDF====================

  function exportWarbandPdf() {
    const v = lastValidation || evaluateValidation();
    const title = state.warbandName.trim() || `Banda de ${state.selectedFaction}`;

    const heroEntries = [];
    const esbirroEntries = [];
    const usedAbilities = new Map();
    const usedSpells = new Map();
    const usedPrayers = new Map();

    for (const inst of state.roster) {
      const def = getUnitDef(inst.unitId);
      if (!def) continue;
      const costInfo = computeInstanceCost(inst, def);
      const entry = { inst, def, costInfo };

      if (def.role === 'heroe') heroEntries.push(entry);
      else esbirroEntries.push(entry);

      // Recopilar habilidades base y equipo para el glosario de referencia
      for (const ab of def.abilitiesList || []) {
        const key = normalizeText(ab);
        if (!usedAbilities.has(key)) {
          const info = lookupAbilityInfo(ab);
          usedAbilities.set(key, { name: info.name, desc: info.description });
        }
      }
      for (const eq of costInfo.selectedEquipment) {
        const key = normalizeText(eq.name);
        if (!usedAbilities.has(key)) {
          const info = lookupAbilityInfo(eq.name, eq.description || '');
          usedAbilities.set(key, { name: info.name, desc: info.description });
        }
      }
      for (const h of costInfo.selectedHechizos || []) {
        usedSpells.set(h.nombre, h);
      }
      for (const p of costInfo.selectedPlegarias || []) {
        usedPrayers.set(p.nombre, p);
      }
    }

    const renderGroupTable = (heading, entries) => {
      if (entries.length === 0) return '';
      const groupTotal = entries.reduce((sum, e) => sum + e.costInfo.totalCost, 0);
      const rows = entries
        .map(({ inst, def, costInfo }) => {
          const displayName = formatUnitDisplayName(def);
          const unitTitle = inst.alias.trim()
            ? `${escapeHtml(inst.alias.trim())} <span class="subname">(${escapeHtml(displayName)})</span>`
            : escapeHtml(displayName);
          const tags = [def.isShooting ? 'Disparo' : 'Combate'];
          const extras = [
            ...costInfo.selectedEquipment.map((eq) => `${escapeHtml(eq.name)} (+${formatMo(eq.cost)})`),
            ...(costInfo.selectedHechizos || []).map((h) => `Hechizo: ${escapeHtml(h.nombre)} (+${formatMo(h.mo)})`),
            ...(costInfo.selectedPlegarias || []).map((p) => `Plegaria: ${escapeHtml(p.nombre)} (+${formatMo(p.mo)})`)
          ];
          const habs = def.abilities && def.abilities !== '-' ? escapeHtml(def.abilities) : '—';

          return `
            <tr>
              <td class="col-unit">
                <div class="unit-name">${unitTitle}</div>
                <div class="unit-meta">${tags.join(' · ')}</div>
              </td>
              <td class="num">${escapeHtml(def.stats.mov)}</td>
              <td class="num">${escapeHtml(def.stats.ata)}</td>
              <td class="num">${escapeHtml(def.stats.imp)}</td>
              <td class="num">${escapeHtml(def.stats.res)}</td>
              <td class="num">${escapeHtml(def.stats.her)}</td>
              <td class="col-rules">
                <div><strong>Hab.:</strong> ${habs}</div>
                ${extras.length ? `<div><strong>Equipo/Magia:</strong> ${extras.join(', ')}</div>` : ''}
              </td>
              <td class="num col-cost">${formatMo(costInfo.totalCost)} mo</td>
            </tr>
          `;
        })
        .join('');

      return `
        <section class="group">
          <div class="group-header">
            <span>${escapeHtml(heading)} (${entries.length})</span>
            <span>${formatMo(groupTotal)} mo</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Unidad</th>
                <th class="num">Mov</th>
                <th class="num">Ata</th>
                <th class="num">Imp</th>
                <th class="num">Res</th>
                <th class="num">Her</th>
                <th>Habilidades y Equipo</th>
                <th class="num">Coste</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </section>
      `;
    };

    const refItems = [];
    Array.from(usedAbilities.values())
      .sort((a, b) => a.name.localeCompare(b.name, 'es'))
      .forEach((ab) => {
        refItems.push(`<div class="ref-item"><strong>${escapeHtml(ab.name)}:</strong> ${escapeHtml(ab.desc)}</div>`);
      });
    Array.from(usedSpells.values()).forEach((h) => {
      refItems.push(
        `<div class="ref-item"><strong>Hechizo — ${escapeHtml(h.nombre)} (${formatMo(h.mo)} mo · Alc. ${escapeHtml(h.alcance)}):</strong> ${escapeHtml(h.efecto)}</div>`
      );
    });
    Array.from(usedPrayers.values()).forEach((p) => {
      refItems.push(
        `<div class="ref-item"><strong>Plegaria — ${escapeHtml(p.nombre)} (${formatMo(p.mo)} mo · Alc. ${escapeHtml(p.alcance)}):</strong> ${escapeHtml(p.efecto)}</div>`
      );
    });

    const refSection = refItems.length
      ? `
        <section class="ref-section">
          <h2>Referencia rápida de habilidades y magia</h2>
          <div class="ref-grid">${refItems.join('')}</div>
        </section>
      `
      : '';

    const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)} — ${escapeHtml(state.selectedFaction)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      color: #111827;
      background: #ffffff;
      margin: 0;
      font-size: 11px;
      line-height: 1.35;
    }
    .sheet-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 3px solid #111827;
      padding-bottom: 8px;
      margin-bottom: 10px;
    }
    .sheet-header h1 {
      margin: 0;
      font-size: 20px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .sheet-sub {
      font-size: 11px;
      color: #4b5563;
      margin-top: 2px;
    }
    .points-box {
      text-align: right;
    }
    .points-total {
      font-size: 18px;
      font-weight: 800;
    }
    .summary-bar {
      display: flex;
      gap: 14px;
      flex-wrap: wrap;
      background: #f3f4f6;
      border: 1px solid #d1d5db;
      padding: 6px 10px;
      margin-bottom: 12px;
      font-weight: 600;
    }
    .group { margin-bottom: 14px; }
    .group-header {
      display: flex;
      justify-content: space-between;
      background: #1f2937;
      color: #ffffff;
      padding: 4px 8px;
      font-weight: 700;
      font-size: 12px;
      text-transform: uppercase;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 4px 6px;
      vertical-align: top;
      text-align: left;
    }
    th {
      background: #e5e7eb;
      font-size: 10px;
      text-transform: uppercase;
    }
    .num {
      text-align: center;
      white-space: nowrap;
      width: 34px;
    }
    .col-unit { width: 24%; }
    .col-cost { width: 62px; font-weight: 700; }
    .unit-name { font-weight: 700; font-size: 11.5px; }
    .subname { font-weight: 400; color: #4b5563; }
    .unit-meta { font-size: 9.5px; color: #4b5563; text-transform: uppercase; }
    .ref-section {
      margin-top: 14px;
      border-top: 2px solid #111827;
      padding-top: 8px;
      page-break-inside: avoid;
    }
    .ref-section h2 {
      font-size: 12px;
      text-transform: uppercase;
      margin: 0 0 6px 0;
    }
    .ref-grid {
      column-count: 2;
      column-gap: 16px;
    }
    .ref-item {
      break-inside: avoid;
      margin-bottom: 5px;
      font-size: 9.5px;
    }
  </style>
</head>
<body>
  <header class="sheet-header">
    <div>
      <h1>${escapeHtml(title)}</h1>
      <div class="sheet-sub">${escapeHtml(state.selectedFaction)} · Vestigios 0.2</div>
    </div>
    <div class="points-box">
      <div class="points-total">${formatMo(v.totalSpent)} / ${formatMo(state.budget)} mo</div>
      <div class="sheet-sub">${v.allRulesValid ? 'Lista válida' : 'Revisar reglas'}</div>
    </div>
  </header>

  <div class="summary-bar">
    <span>Miniaturas: ${v.totalUnits}</span>
    <span>Héroes: ${formatDecimalEs(v.heroes)}</span>
    <span>Esbirros: ${formatDecimalEs(v.esbirros)}</span>
    <span>Disparo: ${v.disparo}</span>
    <span>Combate: ${v.combate}</span>
  </div>

  ${renderGroupTable('Héroes', heroEntries)}
  ${renderGroupTable('Esbirros', esbirroEntries)}
  ${refSection}

  <script>
    window.addEventListener('load', () => {
      window.print();
    });
  </script>
</body>
</html>`;

    const win = window.open('', '_blank');
    if (!win) {
      showToast('Permite las ventanas emergentes para generar el PDF.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
 
 // ==================== EVENTOS ====================

  function bindEvents() {

const btnSaveWarband = document.getElementById('btnSaveWarband');
    if (btnSaveWarband) {
      btnSaveWarband.addEventListener('click', saveCurrentWarbandInApp);
    }

    const savedSelect = document.getElementById('savedWarbandsSelect');
    if (savedSelect) {
      savedSelect.addEventListener('change', (e) => {
        const delBtn = document.getElementById('btnDeleteSavedWarband');
        if (delBtn) delBtn.disabled = !e.target.value;
        if (e.target.value) loadSavedWarbandById(e.target.value);
      });
    }

    const btnDeleteSaved = document.getElementById('btnDeleteSavedWarband');
    if (btnDeleteSaved) {
      btnDeleteSaved.addEventListener('click', deleteSavedWarband);
    }

    const btnExportPdf = document.getElementById('btnExportPdf');
    if (btnExportPdf) {
      btnExportPdf.addEventListener('click', exportWarbandPdf);
    }

     
 document.getElementById('factionSelect').addEventListener('change', (e) => {
      switchFaction(e.target.value);
    });

    document.getElementById('warbandName').addEventListener('input', (e) => {
      state.warbandName = e.target.value;
      saveWarbandState();
    });

    document.getElementById('budgetInput').addEventListener('input', (e) => {
      const val = Number(e.target.value);
      state.budget = Number.isFinite(val) && val >= 0 ? val : 0;
      saveWarbandState();
      renderAll();
    });

    document.getElementById('btnOpenData').addEventListener('click', () => {
      setDataAlert('');
      openModal('dataModal');
    });

   const btnOpenExport = document.getElementById('btnOpenExport');
    if (btnOpenExport) {
      btnOpenExport.addEventListener('click', () => {
        openModal('exportModal');
      });
    }

    document.getElementById('btnClearRoster').addEventListener('click', clearRoster);

    document.querySelectorAll('.filter-tabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-tabs .tab-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        state.activeFilter = btn.dataset.filter || 'all';
        renderCatalog();
      });
    });

    document.getElementById('catalogSearch').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderCatalog();
    });

    // Clics en catálogo (añadir unidad o ver habilidad/equipo)
    document.getElementById('catalogContainer').addEventListener('click', (e) => {
      const abilityBtn = e.target.closest('[data-ability-name]');
      if (abilityBtn) {
        openAbilityModal(
          abilityBtn.dataset.abilityName,
          abilityBtn.dataset.abilityKind || 'Habilidad',
          abilityBtn.dataset.abilityInline || ''
        );
        return;
      }
      const addBtn = e.target.closest('[data-add-unit]');
      if (addBtn) {
        addUnitToRoster(addBtn.dataset.addUnit);
      }
    });

    // Eventos en tu banda
    const rosterContainer = document.getElementById('rosterContainer');
    rosterContainer.addEventListener('click', (e) => {
      const abilityBtn = e.target.closest('[data-ability-name]');
      if (abilityBtn) {
        // Evitar que pulsar "i" dentro de un <label> active/desactive el checkbox
        e.preventDefault();
        e.stopPropagation();
        openAbilityModal(
          abilityBtn.dataset.abilityName,
          abilityBtn.dataset.abilityKind || 'Habilidad',
          abilityBtn.dataset.abilityInline || ''
        );
        return;
      }
      const removeBtn = e.target.closest('[data-remove-unit]');
      if (removeBtn) {
        removeRosterUnit(removeBtn.dataset.removeUnit);
        return;
      }
      const dupBtn = e.target.closest('[data-dup-unit]');
      if (dupBtn) {
        duplicateRosterUnit(dupBtn.dataset.dupUnit);
      }
    });

    rosterContainer.addEventListener('change', (e) => {
const powerCheckbox = e.target.closest('[data-toggle-poder]');
      if (powerCheckbox) {
        togglePower(
          powerCheckbox.dataset.instanceId,
          powerCheckbox.dataset.poderTipo,
          powerCheckbox.dataset.togglePoder
        );
        return;
      }     
const checkbox = e.target.closest('[data-toggle-eq]');
      if (!checkbox) return;
      toggleEquipment(checkbox.dataset.instanceId, checkbox.dataset.toggleEq);
    });

    rosterContainer.addEventListener('input', (e) => {
      const aliasInput = e.target.closest('[data-alias-id]');
      if (!aliasInput) return;
      updateAlias(aliasInput.dataset.aliasId, aliasInput.value);
    });

    // Cierre de modales
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      }
    });

    // Acciones del modal Datos CSV
    document.getElementById('btnFetchCsv').addEventListener('click', () => {
      fetchCsvFromUrl(document.getElementById('csvUrlInput').value);
    });

    document.getElementById('csvUrlInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        fetchCsvFromUrl(e.target.value);
      }
    });

    document.getElementById('btnFetchAbilitiesCsv').addEventListener('click', () => {
      fetchAbilitiesCsvFromUrl(document.getElementById('abilitiesCsvUrlInput').value);
    });

    document.getElementById('btnDownloadAbilitiesTemplate').addEventListener('click', downloadAbilitiesTemplateCsv);

    document.getElementById('btnClearAbilitiesCache').addEventListener('click', () => {
      safeStorageRemove(STORAGE_KEYS.abilitiesCache);
      state.remoteAbilities = {};
      state.abilitiesSourceUrl = '';
      state.abilitiesSavedAt = null;
      document.getElementById('abilitiesCsvUrlInput').value = '';
      updateAbilitiesSourceInfo();
      setDataAlert('Se usará únicamente el diccionario interno ABILITIES_DICTIONARY.', 'info');
    });

    document.getElementById('btnUseCached').addEventListener('click', () => {
      const cached = getCachedCsv();
      if (!cached || !cached.csvText) {
        setDataAlert('No hay ninguna copia local guardada todavía.', 'warning');
        return;
      }
      try {
        const units = parseUnitsFromCsv(cached.csvText);
        applyAllUnits(units, 'cache', cached.url, cached.savedAt);
        setDataAlert(`Restauradas ${state.availableFactions.length} bandas desde la copia local.`, 'ok');
        showToast('Copia local restaurada');
      } catch (err) {
        setDataAlert(`La copia local está dañada: ${err.message}`, 'error');
      }
    });

    document.getElementById('btnLoadSample').addEventListener('click', () => {
      const urlInput = document.getElementById('csvUrlInput');
      if (urlInput) urlInput.value = DEFAULT_CSV_URL;
      fetchCsvFromUrl(DEFAULT_CSV_URL);
    });

    document.getElementById('btnDownloadTemplate').addEventListener('click', downloadTemplateCsv);

    document.getElementById('btnParseRawCsv').addEventListener('click', () => {
      const raw = document.getElementById('csvRawInput').value;
      try {
        const units = parseUnitsFromCsv(raw);
        const cacheRecord = saveCsvCache(raw, '', 'manual');
        applyAllUnits(units, 'manual', '', cacheRecord.savedAt);
        updateCacheInfoBox();
        setDataAlert(`CSV pegado aplicado (${state.availableFactions.length} bandas) y guardado en local.`, 'ok');
        showToast('CSV manual cargado');
      } catch (err) {
        setDataAlert(`Error al leer el CSV pegado: ${err.message}`, 'error');
      }
    });

    document.getElementById('csvFileInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const content = String(reader.result || '');
        document.getElementById('csvRawInput').value = content;
        try {
          const units = parseUnitsFromCsv(content);
          const cacheRecord = saveCsvCache(content, '', 'manual');
          applyAllUnits(units, 'manual', '', cacheRecord.savedAt);
          updateCacheInfoBox();
          setDataAlert(`Archivo "${file.name}" cargado (${state.availableFactions.length} bandas) y guardado en local.`, 'ok');
          showToast('Archivo CSV cargado');
        } catch (err) {
          setDataAlert(`Error al leer "${file.name}": ${err.message}`, 'error');
        }
      };
      reader.onerror = () => setDataAlert('No se pudo leer el archivo seleccionado.', 'error');
      reader.readAsText(file, 'UTF-8');
    });

    // Controles de exportación
    document.querySelectorAll('[data-export-format]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-export-format]').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        state.exportFormat = btn.dataset.exportFormat;
        renderExportPreview();
      });
    });

    document.getElementById('exportIncludeStats').addEventListener('change', (e) => {
      state.exportIncludeStats = e.target.checked;
      renderExportPreview();
    });

    document.getElementById('btnCopyExport').addEventListener('click', copyExportText);
  }

// ==================== REGLAMENTO Y TABLAS (VESTIGIOS 0.2) ====================

  const RULES_SECTIONS = {
    movimiento: {
      title: 'Movimiento',
      html: `
        <p>Una miniatura puede moverse tantas pulgadas como su atributo de movimiento. Podrá cambiar de dirección las veces que quiera, de pulgada en pulgada. Las pulgadas no se pueden dividir y siempre se redondean hacia arriba.</p>
        <p>El movimiento puede atravesar miniaturas aliadas que no se encuentren trabadas en combate, pero debes acabar el movimiento en un espacio libre. No se puede atravesar una miniatura enemiga.</p>
        <h3>Correr</h3>
        <p>Una miniatura puede elegir correr durante su turno, lo cual duplica la velocidad de movimiento. Durante el movimiento de correr, una miniatura solo podrá cambiar de dirección una vez. Una miniatura que ha corrido no puede realizar más acciones.</p>
        <h3>Cargar</h3>
        <p>Con esta acción una miniatura se desplaza hasta entrar en combate con otra miniatura para realizar un ataque automático contra ella.</p>
        <ul>
          <li>Al realizar la carga, se duplica la velocidad de movimiento y solo se podrá cambiar de dirección una vez.</li>
          <li>La carga otorga +1 ataque.</li>
          <li>No se puede atravesar otras miniaturas.</li>
          <li>Necesitas ver a la otra miniatura para declarar la carga (Línea de visión), a menos que esté lo bastante cerca como para oírla (4 pulgadas).</li>
          <li>Si un aliado a 4 pulgadas o menos está viendo a un enemigo, puede revelarte su posición.</li>
        </ul>
        <h3>Línea de visión</h3>
        <p>Imagina una línea recta desde la cabeza de la miniatura hasta el objetivo. Si puedes ver al objetivo, está en tu línea de visión.</p>
        <h3>Trepar</h3>
        <p>Si una miniatura quiere avanzar por una superficie vertical tira tantos dados como movimiento le queda en el momento de llegar. Cada éxito en la tirada será 1 pulgada que habrá subido.</p>
        <ul>
          <li>Fácil de escalar: <strong>3+</strong></li>
          <li>Normal: <strong>4+</strong></li>
          <li>Especialmente lisa: <strong>5+</strong></li>
        </ul>
        <p>Esta dificultad se acordará en el momento de desplegar el mapa, de lo contrario siempre será a 4+. No hay que tirar para trepar por una escalera de mano u objeto similar, simplemente sube las pulgadas de las que dispongas.</p>
        <p>Si al llegar a una superficie estable te quedan pulgadas por mover, puedes seguir moviendo. En caso de no acabar tu movimiento en una superficie estable, coloca un dado al lado de la miniatura para indicar las pulgadas que ha subido. Podrás seguir al siguiente turno. En caso de no sacar ningún éxito en la tirada de trepar, la miniatura irá directamente a la base de la pared y sufrirá una caída.</p>
        <h3>Saltar</h3>
        <p>Una miniatura puede saltar una distancia horizontal, por ejemplo para salvar el espacio entre 2 edificios. Tira tantos dados como movimiento tengas al llegar al borde y desplaza la miniatura tantas pulgadas como éxitos. La armadura aumenta la dificultad:</p>
        <ul>
          <li>Sin armadura: <strong>3+</strong></li>
          <li>Con armadura: <strong>4+</strong></li>
        </ul>
        <p>Si la miniatura acaba suspendida en el aire, sufrirá una caída.</p>
        <h3>Caer</h3>
        <p>Al caer, una miniatura recibe 1 impacto automático por cada pulgada de caída, redondeando hacia arriba. Las armaduras no proporcionan sus beneficios contra los impactos causados por una caída. Si ha caído en su turno, no puede realizar ninguna acción más.</p>
        <h3>Dejarse caer</h3>
        <p>Una miniatura puede tirarse voluntariamente por un desnivel. Recibe 1 impacto por cada pulgada desplazada, igual que si cayera, pero ignorando la primera pulgada. Cuando una miniatura se deja caer, se coloca tocando la pared por donde ha bajado. Puede seguir con su turno si no recibe ningún daño. Las pulgadas descendidas no se tienen en cuenta para el movimiento total.</p>
        <p>Si en el momento de tocar al suelo acaba en contacto con un enemigo, puede atacar con 1 ataque adicional, incluso aunque haya recibido daño por la distancia recorrida.</p>
        <p><em>Ejemplo:</em> Un humano con su movimiento 4, puede mover 2 pulgadas, bajar un desnivel de 2 pulgadas (recibe 1 impacto y hace una tirada para resistir el daño). En caso de no haber recibido daño, puede mover sus 2 últimas pulgadas. Puede realizar su acción y si entra en contacto con un enemigo realizar su ataque normalmente.</p>
        <h3>Obstáculos</h3>
        <ul>
          <li><strong>Muros y vallas (hasta 1 pulgada de altura):</strong> Puedes pasar a través andando, corriendo o cargando, pero gastarás 1 pulgada al pasar por encima. Pierdes el ataque adicional por cargar.</li>
          <li><strong>Escombros:</strong> Te impiden correr. Puedes cargar, pero pierdes el ataque adicional.</li>
        </ul>
      `
    },
    combate: {
      title: 'Combate',
      html: `
        <p>Una miniatura que esté en contacto con otra miniatura enemiga puede realizar un ataque. Resuelve el ataque con las tiradas de: <strong>Impactar</strong> y <strong>Resistir</strong>.</p>
        <h3>Impactar</h3>
        <p>Tira tantos dados como tu atributo de ataque y trata de igualar o superar tu atributo de impacto. Los éxitos obtenidos son impactos que recibe la miniatura del rival, y deberá tratar de resistirlos.</p>
        <h3>Resistir</h3>
        <p>Cuando una miniatura recibe impactos, el propietario de esa miniatura tira tantos dados como impactos recibidos. Si iguala o supera su atributo de resistencia, habrá resistido ese impacto. Un fallo en la tirada de resistir se convierte en una herida.</p>
        <h3>Heridas</h3>
        <p>Resta del total de heridas el daño sufrido de esta manera. Indícalo con un marcador al lado de la miniatura o en la ficha de banda. Puedes restaurar las heridas sufridas con objetos o hechizos, pero nunca pueden superar el máximo que marca el atributo. Si se llega a 0 heridas, retira la miniatura del tablero.</p>
        <h3>Combate múltiple</h3>
        <p>Si hay más de 2 miniaturas combatiendo, estaremos hablando de un combate múltiple. Aunque las miniaturas no lo representan bien, los combatientes no son entes estáticos y están en movimiento. Esto quiere decir que puedes atacar a cualquier miniatura que forme parte del mismo combate múltiple, siempre que esté en contacto con otra miniatura tuya y no se encuentre a más de 1 pulgada.</p>
        <h3>Abandonar combate</h3>
        <p>Una miniatura puede elegir abandonar el combate en el que está envuelta. Colócala a 1 pulgada de la refriega, de forma que recorra el menor espacio posible. Esta acción consume toda la activación de la miniatura.</p>
        <h3>Orden de las tiradas</h3>
        <p>Las habilidades de las miniaturas y sus armas permiten repetir varios dados y modificar sus resultados. Nada impide repetir el mismo dado varias veces, aunque una habilidad solo se puede utilizar una vez en cada tirada. A la hora de resolver estas habilidades durante la tirada, se seguirá el siguiente orden:</p>
        <ol>
          <li>Habilidades que causan repetir toda la tirada.</li>
          <li>Habilidades que causan repetir los 1.</li>
          <li>Habilidades que causan repetir un solo dado.</li>
        </ol>
      `
    },
    disparo: {
      title: 'Disparo',
      html: `
        <p>Aquellas armas que tengan Alcance te permiten atacar a distancia. La miniatura utiliza su atributo de impacto para acertar al objetivo, pero el alcance y número de dados de ataque que indica el arma.</p>
        <p>Para disparar necesitas tener Línea de visión con la miniatura enemiga.</p>
        <h3>Penalizadores para impactar</h3>
        <ul>
          <li><strong>-1</strong> Si la miniatura se ha desplazado durante su turno.</li>
          <li><strong>-1</strong> Si el objetivo está en cobertura.</li>
          <li><strong>-1</strong> Si el objetivo tiene la habilidad Esquiva.</li>
        </ul>
        <p>Los éxitos se convierten en impactos que el enemigo tiene que resistir.</p>
        <h3>Cobertura</h3>
        <p>Si al trazar la Línea de visión al menos el 25% de la miniatura contraria está cubierta por cualquier elemento del campo de batalla, se considerará en cobertura.</p>
        <h3>Oculto</h3>
        <p>Una miniatura está oculta si no se es capaz de ver, como mínimo, el 25% de su superficie. Una miniatura no puede atacar de ninguna manera a otra que está oculta para ella, excepto con ataques de área. No te puedes ocultar de una miniatura a 6 pulgadas o menos de ti.</p>
      `
    },
    magia: {
      title: 'Magia',
      html: `
        <p>La Magia se divide en hechizos y plegarias. Llamamos Mago a una miniatura capaz de realizar magia, sean hechizos o plegarias.</p>
        <ul>
          <li>Una miniatura puede realizar un hechizo o plegaria por turno.</li>
          <li>El Mago se considera una miniatura de disparo, y si un hechizo o plegaria otorga dados de ataque, estos se ven afectados por todas las reglas y habilidades referentes al disparo.</li>
          <li>El Mago no tiene el penalizador por haber movido, aunque las miniaturas se pueden seguir beneficiando de la Cobertura o de la habilidad Esquiva.</li>
          <li>La Magia indica si afecta a miniaturas aliadas o enemigas, en caso contrario podrás hacer objetivo a cualquier miniatura.</li>
          <li>Si afecta a miniaturas aliadas, puede hacerse objetivo a él mismo.</li>
        </ul>
        <h3>Área</h3>
        <p>Si una magia te dice que coloques un área en el tablero, designa un punto dentro del Alcance y traza el radio a partir de él. Todas las miniaturas que toquen el área estarán afectadas, aunque sea parcialmente.</p>
        <h3>Aura</h3>
        <p>Es un efecto que se aplica a partir de la miniatura que lanza la magia. Calcula el radio de efecto a partir del centro de la miniatura, una vez ha terminado su activación. El radio de las Auras es de 6 pulgadas, a menos que se indique lo contrario. Algunos Vestigios funcionan como Aura.</p>
      `
    },
    bandas: {
      title: 'Bandas',
      html: `
        <p>El precio normal para crear una banda son 150 monedas de oro.</p>
        <p>Las bandas se componen de héroes y esbirros a una proporción mínima de 1 héroe por cada 2 esbirros.</p>
        <p><em>Ejemplo:</em> Tienes una banda con 4 héroes y 8 esbirros y puedes reclutar más miniaturas. Estás obligado a reclutar esbirros, pues no puedes tener un quinto héroe hasta tener como mínimo 10 esbirros.</p>
        <p>Una banda nunca puede tener más miniaturas de disparo que de combate. Recuerda que los Magos cuentan como miniaturas de disparo.</p>
        <h3>Esbirros Inferiores y Monstruos</h3>
        <p>Los esbirros con la habilidad Inferior cuentan como medio esbirro, por lo que necesitas 2 esbirros inferiores para desbloquear el espacio de 1 normal. Los esbirros con la habilidad Monstruo cuentan como un héroe en lugar de como un esbirro a la hora de confeccionar la lista.</p>
        <h3>Héroes</h3>
        <p>Son las miniaturas más importantes de la banda. Aparte de tener unas características superiores a los esbirros normales, en una campaña son capaces de ganar experiencia para conseguir mejoras. Si durante una partida un héroe acaba fuera de combate, no desaparece para siempre. Al acabar la partida tendrás que tirar en la Tabla de Secuelas de héroes.</p>
        <h3>Esbirros</h3>
        <p>Los esbirros no ganan experiencia. ¡Suerte si sobreviven para ver otro amanecer! Si durante una partida un esbirro acaba fuera de combate, al acabar la partida tendrás que tirar en la Tabla de Secuelas de Esbirros.</p>
        <h3>Puntos de experiencia</h3>
        <p>Al finalizar la partida, un héroe recibe 1 punto de experiencia, incluso aunque haya quedado fuera de combate. Además, puedes designar uno de los héroes que no hayan quedado fuera de combate y otorgarle 1 punto de experiencia adicional.</p>
        <ul>
          <li>Aprender un Talento: 2 puntos de experiencia</li>
          <li>Aumentar Movimiento, Ataques o Heridas: 3 puntos de experiencia</li>
          <li>Reducir Impacto o Resistencia: 5 puntos de experiencia</li>
        </ul>
        <p>Un mismo atributo no se puede mejorar más de una vez.</p>
        <h3>Valoración de la banda</h3>
        <ul>
          <li>Esbirros inferiores: añaden 1 de valor a la banda</li>
          <li>Esbirros normales: añaden 2 al valor de la banda</li>
          <li>Héroes: añaden 3 al valor de la banda</li>
          <li>Monstruos: añaden 4 al valor de la banda</li>
        </ul>
      `
    },
    habilidades: {
      title: 'Habilidades',
      html: `
        <p>Dentro de las habilidades se engloban todas las reglas que modifican el comportamiento de las miniaturas. Aquí están incluidos los efectos de los diferentes tipos de equipamiento.</p>
        <p><em>Ejemplo:</em> La habilidad Fuerza simboliza a una miniatura con un arma a 2 manos y es incompatible con la habilidad Escudo, que simboliza a una miniatura con un escudo.</p>
        <h3>Interacción entre habilidades</h3>
        <p>Un dado se puede repetir más de una vez si dos habilidades diferentes te permiten hacerlo, pero una misma habilidad solo se puede utilizar una vez.</p>
        <p><em>Ejemplo:</em> No me gusta la Tirada de Impactar y quiero repetirla con la habilidad Duelo. Como también tengo la habilidad Preciso, puedo repetir los 1 que he sacado en esta segunda tirada. Si el enemigo tiene Escudo, aún me podría obligar a repetir un dado.</p>
      `
    },
    partida: {
      title: 'Partida',
      html: `
        <p>Coloca con tu oponente los elementos de escenografía de la forma que acordéis en una mesa de 48x48 pulgadas.</p>
        <p>Elegir en qué 2 lados de la mesa vais a desplegar los jugadores (si no os ponéis de acuerdo, lanzar un dado para ver quién decide los lados). Las zonas de despliegue serán siempre en lados contrarios de la mesa.</p>
        <p>Una vez sepáis en qué 2 lados vais a desplegar, pero antes de decidir qué jugador despliega en cada uno, colocar alternativamente 7 Vestigios. Cualquier marcador de no más de 1 pulgada servirá. Los Vestigios no se pueden colocar a menos de 4 pulgadas de la zona de despliegue y no pueden tener otro Vestigio a menos de 8 pulgadas. Si al colocar los últimos no es posible seguir esta norma, lo puedes colocar donde quede más lejos de otro Vestigio.</p>
        <p>Una vez colocados los Vestigios, elige aleatoriamente qué jugador elige el lado donde desplegará las miniaturas. El jugador que ha escogido lado empieza desplegando todos sus esbirros, luego su oponente despliega los suyos. Después coloca 1 a 1 los héroes, siendo el jugador que ha elegido lado el primero que coloca. Finalmente, elige aleatoriamente qué jugador empieza la partida.</p>
        <h3>Vestigios en la partida</h3>
        <p>Cuando una miniatura entra en contacto con un Vestigio, tira 3D6 y consulta el resultado en la Tabla de Vestigios. La mayoría de Vestigios son objetos transportables; de lo contrario, se explica en su descripción.</p>
        <p>Si una miniatura se mueve hasta tocar un Vestigio, lo recoge y el turno de la miniatura acaba automáticamente. Una miniatura puede dar un Vestigio a otra con la que esté en contacto, acabando su turno; quien lo recibe puede activarse con normalidad. Si una miniatura deja fuera de combate a otra que lleva un Vestigio, se apodera de él.</p>
        <h3>Controlar el Área</h3>
        <p>Al final de la partida, la banda que controla un Vestigio de Área lo podrá reclamar. Para controlar el Área, debes tener dentro del Radio más miniaturas de tu banda que el oponente. En caso de empate, ningún jugador se lleva el Vestigio.</p>
        <h3>Final de la Partida</h3>
        <p>Cuando finaliza el turno 6, se lanza un dado. Con un resultado de 4+, hay un último turno. Con un resultado inferior, se acaba la partida. Al final de la partida, el jugador que tiene más Vestigios es el ganador. Si las dos bandas han conseguido el mismo número, hay un empate.</p>
        <h3>Campaña</h3>
        <p>Anota los números de Vestigios que hayas conseguido: esos son los Puntos de Victoria. Al acabar la partida, vende los Vestigios conseguidos tirando 1 dado por cada uno y gana esa cantidad de monedas de oro. Al finalizar la Campaña, el jugador con más Puntos de Victoria será el ganador.</p>
        <h3>Torneo</h3>
        <ul>
          <li>3 puntos por ganar la partida.</li>
          <li>1 punto por empatar la partida.</li>
          <li>0 puntos por perder la partida.</li>
        </ul>
      `
    },
    tabla_heridas: {
      title: 'Tablas de heridas (Secuelas)',
      html: `
        <h3>Secuelas de Héroes (2D6)</h3>
        <table class="rules-table">
          <thead><tr><th>2D6</th><th>Resultado</th><th>Efecto</th></tr></thead>
          <tbody>
            <tr><td><strong>2-3</strong></td><td>Muerte</td><td>Elimina la miniatura de la lista de banda.</td></tr>
            <tr><td><strong>4-5</strong></td><td>Herida grave</td><td>A tu elección, la miniatura pierde 1 de Movimiento, Ataque o Herida. Se pierde la próxima partida.</td></tr>
            <tr><td><strong>6</strong></td><td>Lesión</td><td>La miniatura se pierde la próxima partida.</td></tr>
            <tr><td><strong>7</strong></td><td>Tendinitis</td><td>Durante la próxima partida, la miniatura pierde 1 ataque y no puede utilizar Arcabuz, Arco o Ballesta.</td></tr>
            <tr><td><strong>8</strong></td><td>Esguince</td><td>La miniatura es Torpe durante la próxima partida.</td></tr>
            <tr><td><strong>9-10</strong></td><td>Recuperado</td><td>La miniatura se recupera completamente.</td></tr>
            <tr><td><strong>11-12</strong></td><td>Milagro</td><td>La miniatura se recupera completamente y gana 1 punto de experiencia.</td></tr>
          </tbody>
        </table>
        <h3>Secuelas de Esbirros (2D6)</h3>
        <table class="rules-table">
          <thead><tr><th>2D6</th><th>Resultado</th><th>Efecto</th></tr></thead>
          <tbody>
            <tr><td><strong>2-4</strong></td><td>Muerte</td><td>Elimina la miniatura de la lista de banda.</td></tr>
            <tr><td><strong>5-6</strong></td><td>Lesión</td><td>La miniatura se pierde la próxima partida.</td></tr>
            <tr><td><strong>7-12</strong></td><td>Recuperación</td><td>La miniatura no tiene ninguna consecuencia adversa.</td></tr>
          </tbody>
        </table>
      `
    },
    tabla_talentos: {
      title: 'Tabla de Talentos',
      html: `
        <p>Son aquellas habilidades que pueden aprender los héroes, ya sea porque han ganado la experiencia necesaria o porque disponen de la habilidad Talento en su perfil:</p>
        <table class="rules-table">
          <tbody>
            <tr><td>Acrobático</td><td>Brutal</td></tr>
            <tr><td>Camuflaje</td><td>Cruel</td></tr>
            <tr><td>Destreza</td><td>Duelo</td></tr>
            <tr><td>Duro</td><td>Escalar</td></tr>
            <tr><td>Escurridizo</td><td>Esquiva</td></tr>
            <tr><td>Explorar</td><td>Firme</td></tr>
            <tr><td>Furtivo</td><td>Guardaespaldas</td></tr>
            <tr><td>Regatear</td><td>Preciso</td></tr>
            <tr><td>Suicida</td><td>Superviviente</td></tr>
          </tbody>
        </table>
      `
    },
    tabla_vestigios: {
      title: 'Tabla de Vestigios (3D6)',
      html: `
        <table class="rules-table">
          <thead><tr><th>3D6</th><th>Vestigio</th><th>Efecto</th></tr></thead>
          <tbody>
            <tr><td><strong>3</strong></td><td>Colapso</td><td>El Vestigio explota y recibes 5 impactos directos. El Vestigio desaparece.</td></tr>
            <tr><td><strong>4</strong></td><td>Falso</td><td>El Vestigio no tiene ningún valor y desaparece.</td></tr>
            <tr><td><strong>5</strong></td><td>Pedrusco</td><td>Obtienes 1 Vestigio. Su portador pierde 1 de Movimiento.</td></tr>
            <tr><td><strong>6</strong></td><td>Vestigio maldito</td><td>Obtienes 1 Vestigio. Su portador tiene <em>Furia</em>.</td></tr>
            <tr><td><strong>7</strong></td><td>Orbe de Caos</td><td>Obtienes 1 Vestigio. Su portador tiene <em>Caótico</em>.</td></tr>
            <tr><td><strong>8</strong></td><td>Fuente mágica</td><td>Vestigio fijo con Área de Radio 3. Lo reclama quien lo controla al final de la partida. Las miniaturas dentro de su Radio obtienen <em>Regeneración</em>.</td></tr>
            <tr><td><strong>9</strong></td><td>Altar</td><td>Vestigio fijo con Área de Radio 3. Lo reclama quien lo controla al final de la partida. Las plegarias dentro del área ganan 3” de alcance y las Auras ganan 1”.</td></tr>
            <tr><td><strong>10</strong></td><td>Ruinas</td><td>Vestigio fijo con Área de radio 3. Lo reclama quien lo controla al final de la partida.</td></tr>
            <tr><td><strong>11</strong></td><td>Vestigio</td><td>Obtienes 1 Vestigio.</td></tr>
            <tr><td><strong>12</strong></td><td>Reliquia</td><td>Obtienes 1 Vestigio. +1D6 monedas de oro al venderlo.</td></tr>
            <tr><td><strong>13</strong></td><td>Orbe de Muerte</td><td>Obtienes 1 Vestigio. Durante esta partida, puedes usarlo como si fuera Veneno.</td></tr>
            <tr><td><strong>14</strong></td><td>Libro mágico</td><td>Obtienes 1 Vestigio. De la lista de hechizos, determina aleatoriamente cuál hay inscrito. Una miniatura con la regla Hechizos puede utilizar el hechizo inscrito.</td></tr>
            <tr><td><strong>15</strong></td><td>Espada Ardiente</td><td>Obtienes 1 Vestigio que otorga +1 Ataque a su portador.</td></tr>
            <tr><td><strong>16</strong></td><td>Armadura de Mithril</td><td>Obtienes 1 Vestigio. +1 a las Tiradas de Resistir. La miniatura no puede usar la habilidad Armadura.</td></tr>
            <tr><td><strong>17</strong></td><td>Iluminación</td><td>Obtienes 1 Vestigio. Si lo recoge un héroe, gana 1 punto de experiencia.</td></tr>
            <tr><td><strong>18</strong></td><td>Doble Vestigio</td><td>Obtienes 1 Vestigio y vuelves a tirar en la tabla.</td></tr>
          </tbody>
        </table>
      `
    }
  };

  function buildPowersTableHtml(list) {
    const rows = list
      .map(
        (item) => `<tr><td><strong>${escapeHtml(item.nombre)}</strong></td><td>${formatMo(item.mo)} mo</td><td>${escapeHtml(item.alcance)}</td><td>${escapeHtml(item.efecto)}</td></tr>`
      )
      .join('');
    return `<table class="rules-table"><thead><tr><th>Nombre</th><th>Coste</th><th>Alcance</th><th>Efecto</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function buildAbilitiesTableHtml() {
    const entries = Object.entries(state.remoteAbilities || {})
      .map(([, val]) => val)
      .filter((v) => v && v.name)
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));

    const rows = entries
      .map((ab) => `<tr><td><strong>${escapeHtml(ab.name)}</strong></td><td>${escapeHtml(ab.description || '')}</td></tr>`)
      .join('');
    return `<table class="rules-table"><thead><tr><th>Habilidad</th><th>Efecto</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function openRuleModal(sectionKey) {
    const titleEl = document.getElementById('rulesModalTitle');
    const bodyEl = document.getElementById('rulesModalBody');
    if (!titleEl || !bodyEl) return;

    if (sectionKey === 'tabla_hechizos') {
      titleEl.textContent = 'Tabla de Hechizos';
      bodyEl.innerHTML = buildPowersTableHtml(HECHIZOS_DATA);
    } else if (sectionKey === 'tabla_plegarias') {
      titleEl.textContent = 'Tabla de Plegarias';
      bodyEl.innerHTML = buildPowersTableHtml(PLEGARIAS_DATA);
    } else if (sectionKey === 'tabla_habilidades') {
      titleEl.textContent = 'Tabla de Habilidades';
      bodyEl.innerHTML = buildAbilitiesTableHtml();
    } else if (RULES_SECTIONS[sectionKey]) {
      titleEl.textContent = RULES_SECTIONS[sectionKey].title;
      bodyEl.innerHTML = RULES_SECTIONS[sectionKey].html;
    } else {
      return;
    }

    openModal('rulesModal');
  }

function setupRulesMenu() {
renderSavedWarbandsSelect();    
const dropdown = document.getElementById('rulesDropdown');
    const toggleBtn = document.getElementById('btnRulesToggle');
    const menu = document.getElementById('rulesMenu');
    const tablesBtn = document.getElementById('btnTablesToggle');
    const tablesSub = document.getElementById('tablesSubmenu');
    if (!dropdown || !toggleBtn || !menu) return;

    const applyReadableStyle = (el) => {
      if (!el) return;
el.style.setProperty('background', '#ffffff', 'important');
el.style.setProperty('background-color', '#ffffff', 'important');
el.style.setProperty('color', '#000000', 'important');
el.style.setProperty('border', '2px solid #111827', 'important');
el.style.setProperty('box-shadow', '0 16px 36px rgba(0, 0, 0, 0.45)', 'important');
      el.querySelectorAll('.rules-menu-item').forEach((item) => {
        item.style.setProperty('background', '#ffffff', 'important');
        item.style.setProperty('background-color', '#ffffff', 'important');
        item.style.setProperty('color', '#111827', 'important');
      });
    };

    const closeAll = () => {
      menu.classList.add('hidden');
      toggleBtn.setAttribute('aria-expanded', 'false');
      if (tablesSub && tablesBtn) {
        tablesSub.classList.add('hidden');
        tablesBtn.setAttribute('aria-expanded', 'false');
      }
    };

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.classList.contains('hidden');
      closeAll();
      if (willOpen) {
        menu.classList.remove('hidden');
        toggleBtn.setAttribute('aria-expanded', 'true');
        applyReadableStyle(menu);
      }
    });

    if (tablesBtn && tablesSub) {
      tablesBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = tablesSub.classList.toggle('hidden');
        tablesBtn.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
        if (!isHidden) {
          applyReadableStyle(tablesSub);
        }
      });
    }

    menu.addEventListener('mouseover', (e) => {
      const item = e.target.closest('.rules-menu-item');
      if (!item) return;
      item.style.setProperty('background-color', '#e5e7eb', 'important');
      item.style.setProperty('color', '#000000', 'important');
    });

    menu.addEventListener('mouseout', (e) => {
      const item = e.target.closest('.rules-menu-item');
      if (!item) return;
      item.style.setProperty('background-color', '#ffffff', 'important');
      item.style.setProperty('color', '#111827', 'important');
    });

    menu.addEventListener('click', (e) => {
      const item = e.target.closest('[data-rule-section]');
      if (!item) return;
      e.stopPropagation();
      closeAll();
      openRuleModal(item.dataset.ruleSection);
    });

    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) closeAll();
    });
  }

 // ==================== INICIALIZACIÓN ====================

  function init() {
    loadWarbandState();
    document.getElementById('warbandName').value = state.warbandName;
    document.getElementById('budgetInput').value = String(state.budget);
    const urlInput = document.getElementById('csvUrlInput');
    const abInput = document.getElementById('abilitiesCsvUrlInput');

    bindEvents();
setupRulesMenu();
    // Cargar caché de habilidades (segunda pestaña CSV) o respaldo integrado
    const abCached = getCachedAbilities();
    if (abCached && abCached.csvText) {
      try {
        const { map } = parseAbilitiesFromCsv(abCached.csvText);
        const abUrl = abCached.url || DEFAULT_ABILITIES_CSV_URL;
        state.remoteAbilities = map;
        state.abilitiesSourceUrl = abUrl;
        state.abilitiesSavedAt = abCached.savedAt || null;
        if (abInput) abInput.value = abUrl;
        if (navigator.onLine !== false) {
          fetchAbilitiesCsvFromUrl(abUrl, { silent: true });
        }
      } catch {
        // Si la caché está dañada, usar respaldo integrado y reintentar la URL oficial
        const { map } = parseAbilitiesFromCsv(SAMPLE_ABILITIES_CSV);
        state.remoteAbilities = map;
        state.abilitiesSourceUrl = DEFAULT_ABILITIES_CSV_URL;
        if (abInput) abInput.value = DEFAULT_ABILITIES_CSV_URL;
        if (navigator.onLine !== false) {
          fetchAbilitiesCsvFromUrl(DEFAULT_ABILITIES_CSV_URL, { silent: true });
        }
      }
    } else {
      const { map } = parseAbilitiesFromCsv(SAMPLE_ABILITIES_CSV);
      state.remoteAbilities = map;
      state.abilitiesSourceUrl = DEFAULT_ABILITIES_CSV_URL;
      if (abInput) abInput.value = DEFAULT_ABILITIES_CSV_URL;
      if (navigator.onLine !== false) {
        fetchAbilitiesCsvFromUrl(DEFAULT_ABILITIES_CSV_URL, { silent: true });
      }
    }

    // Cargar caché de bandas o respaldo integrado
    const cached = getCachedCsv();
    if (cached && cached.csvText) {
      try {
        const units = parseUnitsFromCsv(cached.csvText);
        const isManual = cached.sourceType === 'manual';
        const targetUrl = cached.url || DEFAULT_CSV_URL;
        if (urlInput) urlInput.value = isManual ? '' : targetUrl;

        applyAllUnits(units, isManual ? 'manual' : 'cache', isManual ? '' : targetUrl, cached.savedAt);

        if (!isManual && navigator.onLine !== false) {
          fetchCsvFromUrl(targetUrl, { silent: true });
        }
        return;
      } catch {
        // Si la caché está dañada, usar respaldo integrado
      }
    }

    if (urlInput) urlInput.value = DEFAULT_CSV_URL;
    const fallbackUnits = parseUnitsFromCsv(SAMPLE_UNITS_CSV);
    applyAllUnits(fallbackUnits, 'sample', DEFAULT_CSV_URL, null);

    if (navigator.onLine !== false) {
      fetchCsvFromUrl(DEFAULT_CSV_URL, { silent: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
