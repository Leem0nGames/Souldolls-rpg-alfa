import { ElementId } from './Elements';

export interface SpellDefinition {
  id: string;
  name: string;
  element: ElementId;
  manaCost: number;
  cooldown: number; // seconds
  castTime: number; // seconds
  range: number;
  damage: number;
  heal: number;
  kind: 'projectile' | 'heal' | 'aoe';
  description: string;
}

export const SPELL_CATALOG: Record<string, SpellDefinition> = {
  fireball: {
    id: 'fireball',
    name: 'Orbe Ígneo',
    element: 'brasa',
    manaCost: 25,
    cooldown: 1.1,
    castTime: 0.2,
    range: 15,
    damage: 45,
    heal: 0,
    kind: 'projectile',
    description: 'Lanza una chispa de chimenea viva (Brasa). Eficaz ×2 contra Raíz, Escarcha e Hilo.',
  },
  heal: {
    id: 'heal',
    name: 'Luz de Vela',
    element: 'vela',
    manaCost: 26,
    cooldown: 4.5,
    castTime: 0.3,
    range: 7,
    damage: 32,
    heal: 50,
    kind: 'heal',
    description: 'Restaura la porcelana de tu muñeca y hiere ×2 a seres de Sombra cercanos.',
  },
  shockwave: {
    id: 'shockwave',
    name: 'Pulso de Tormenta',
    element: 'tormenta',
    manaCost: 30,
    cooldown: 3.5,
    castTime: 0.1,
    range: 5.5,
    damage: 38,
    heal: 0,
    kind: 'aoe',
    description: 'Descarga de campana arcana alrededor. Eficaz ×2 contra Marea e Hilo.',
  },
  marea_oleaje: {
    id: 'marea_oleaje',
    name: 'Gotina de Marea',
    element: 'marea',
    manaCost: 20,
    cooldown: 1.2,
    castTime: 0.15,
    range: 14,
    damage: 42,
    heal: 0,
    kind: 'projectile',
    description: 'Proyectil de agua de puerto. Eficaz ×2 contra Brasa y Piedra.',
  },
  raiz_esporas: {
    id: 'raiz_esporas',
    name: 'Espora de Raíz',
    element: 'raiz',
    manaCost: 22,
    cooldown: 1.4,
    castTime: 0.15,
    range: 14,
    damage: 40,
    heal: 15,
    kind: 'projectile',
    description: 'Semilla de musgo vivo que drena al enemigo y sana ligeramente.',
  },
  escarcha_cristal: {
    id: 'escarcha_cristal',
    name: 'Aguja de Escarcha',
    element: 'escarcha',
    manaCost: 24,
    cooldown: 1.4,
    castTime: 0.2,
    range: 15,
    damage: 44,
    heal: 0,
    kind: 'projectile',
    description: 'Cristal de biblioteca helada. Eficaz ×2 contra Raíz y Tormenta.',
  },
  piedra_monolito: {
    id: 'piedra_monolito',
    name: 'Golpe de Piedra',
    element: 'piedra',
    manaCost: 28,
    cooldown: 2.5,
    castTime: 0.2,
    range: 5.5,
    damage: 46,
    heal: 0,
    kind: 'aoe',
    description: 'Impacto de gárgola paciente. Eficaz ×2 contra Brasa, Escarcha y Tormenta.',
  },
  sombra_cuervo: {
    id: 'sombra_cuervo',
    name: 'Garra de Sombra',
    element: 'sombra',
    manaCost: 26,
    cooldown: 1.5,
    castTime: 0.15,
    range: 14,
    damage: 48,
    heal: 0,
    kind: 'projectile',
    description: 'Pluma oscura de cuervo. Mutuamente ×2 contra Vela.',
  },
  hilo_corte: {
    id: 'hilo_corte',
    name: 'Puntada de Hilo',
    element: 'hilo',
    manaCost: 22,
    cooldown: 1.3,
    castTime: 0.15,
    range: 14,
    damage: 44,
    heal: 0,
    kind: 'projectile',
    description: 'Aguja e hilo rojo del destino. Eficaz ×2 contra Sombra.',
  },
};

export const ELEMENT_PRIMARY_SPELL: Record<ElementId, string> = {
  brasa: 'fireball',
  vela: 'heal',
  tormenta: 'shockwave',
  marea: 'marea_oleaje',
  raiz: 'raiz_esporas',
  escarcha: 'escarcha_cristal',
  piedra: 'piedra_monolito',
  sombra: 'sombra_cuervo',
  hilo: 'hilo_corte',
};
