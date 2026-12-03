export type ElementId =
  | 'brasa'
  | 'marea'
  | 'raiz'
  | 'escarcha'
  | 'tormenta'
  | 'piedra'
  | 'sombra'
  | 'vela'
  | 'hilo';

export interface ElementDefinition {
  id: ElementId;
  name: string;
  main: string;
  deep: string;
  iconPath: string;
  souls: string;
  mood: string;
}

export const ELEMENTS: ElementDefinition[] = [
  {
    id: 'brasa',
    name: 'Brasa',
    main: '#f06060',
    deep: '#6e0c25',
    iconPath: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 1 3 2 3 1-3 0-5 1-8z',
    souls: 'Ascuita, Tizonzorro, Escarabujo',
    mood: 'Brasas bajo la ceniza y chimeneas encendidas.',
  },
  {
    id: 'marea',
    name: 'Marea',
    main: '#5fe4d3',
    deep: '#123f3c',
    iconPath: 'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z',
    souls: 'Gotina, Llorizna, Charquillo',
    mood: 'Lluvia eterna en el puerto, lágrimas.',
  },
  {
    id: 'raiz',
    name: 'Raíz',
    main: '#7a8a3f',
    deep: '#2a3c24',
    iconPath: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19L13 11',
    souls: 'Brotín, Hongolín, Calabruja',
    mood: 'Musgo, flores de tumba y hojas de otoño.',
  },
  {
    id: 'escarcha',
    name: 'Escarcha',
    main: '#d8fbf7',
    deep: '#4c5564',
    iconPath: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9',
    souls: 'Escarchín, Nevalba, Copélida',
    mood: 'Silencio de biblioteca helada.',
  },
  {
    id: 'tormenta',
    name: 'Tormenta',
    main: '#9b6bff',
    deep: '#3c1c6f',
    iconPath: 'M13 3L5 13h6l-1 8 8-10h-6z',
    souls: 'Erizón, Campanillo, Carillón',
    mood: 'Chispas, relojes y campanas.',
  },
  {
    id: 'piedra',
    name: 'Piedra',
    main: '#c2a77c',
    deep: '#443321',
    iconPath: 'M12 3l8 6-3 11H7L4 9z',
    souls: 'Piedrito, Gargolín, Lapidón',
    mood: 'Lápidas, minas y gárgolas pacientes.',
  },
  {
    id: 'sombra',
    name: 'Sombra',
    main: '#a79ba7',
    deep: '#2a1f2d',
    iconPath: 'M18 15A8 8 0 0 1 9 5a8 8 0 1 0 9 10z',
    souls: 'Grajito, Sombrerito, Cuervánima',
    mood: 'Cuervos, rincones y ojos que brillan.',
  },
  {
    id: 'vela',
    name: 'Vela',
    main: '#e8b84a',
    deep: '#5c4227',
    iconPath: 'M9 11h6v10H9zM12 3c2 2 2 4 0 6-2-2-2-4 0-6z',
    souls: 'Polillux, Farolito, Cirinela',
    mood: 'Faroles, polillas y tés a medianoche.',
  },
  {
    id: 'hilo',
    name: 'Hilo',
    main: '#ff8eb9',
    deep: '#490b18',
    iconPath: 'M6 6h12M6 18h12M8 6v12M16 6v12M8 10l8 4',
    souls: 'Ovillo, Tejedorcita, Madejina',
    mood: 'Costuras, telarañas y destino.',
  },
];

export const ELEMENT_MAP: Record<ElementId, ElementDefinition> = ELEMENTS.reduce(
  (acc, el) => {
    acc[el.id] = el;
    return acc;
  },
  {} as Record<ElementId, ElementDefinition>
);

export const ELEMENT_BEATS: Record<ElementId, ElementId[]> = {
  brasa: ['raiz', 'escarcha', 'hilo'],
  marea: ['brasa', 'piedra'],
  raiz: ['marea', 'piedra'],
  escarcha: ['raiz', 'tormenta'],
  tormenta: ['marea', 'hilo'],
  piedra: ['brasa', 'escarcha', 'tormenta'],
  sombra: ['vela'],
  vela: ['sombra'],
  hilo: ['sombra'],
};

/**
 * Matriz de ventajas oficial:
 * Si atacante gana a defensor -> ×2.
 * Si defensor gana a atacante -> ×½ (excepto Sombra ↔ Vela que es mutuo ×2).
 * En otro caso -> 1 (Neutro).
 */
export function getElementMultiplier(attacker: ElementId, defender: ElementId): 2 | 0.5 | 1 {
  if (ELEMENT_BEATS[attacker].includes(defender)) return 2;
  if (ELEMENT_BEATS[defender].includes(attacker)) return 0.5;
  return 1;
}

export function getElementWinsNames(id: ElementId): string {
  return ELEMENT_BEATS[id]
    .map((targetId) => {
      const target = ELEMENT_MAP[targetId];
      const mutual = ELEMENT_BEATS[targetId].includes(id);
      return mutual ? `${target.name} ↔` : target.name;
    })
    .join(', ');
}

export function getElementLosesNames(id: ElementId): string {
  const loses = ELEMENTS.filter(
    (other) => ELEMENT_BEATS[other.id].includes(id) && !ELEMENT_BEATS[id].includes(other.id)
  ).map((o) => o.name);
  return loses.length > 0 ? loses.join(', ') : 'Nadie';
}
