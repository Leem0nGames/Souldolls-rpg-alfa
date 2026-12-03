import { CraftRank, RANK_TABLE } from '../brand/VellumbraUIKit';
import { DollAppearance } from '../brand/DollSprite';
import { ElementId } from '../../engine/magic/Elements';

export type DollSlotId =
  | 'cabeza'
  | 'brazo_izq'
  | 'brazo_der'
  | 'piernas'
  | 'torso'
  | 'nucleo'
  | 'artefacto';

export interface EquipmentPiece {
  id: string;
  slot: DollSlotId;
  name: string;
  rank: CraftRank;
  rarity: 1 | 2 | 3 | 4 | 5;
  attackBonus: number;
  hpBonus: number;
  defenseBonus: number;
  element: ElementId;
}

export interface SlotDefinition {
  id: DollSlotId;
  label: string;
  iconPath: string;
  craftName: string;
  baseAtk: number;
  baseHp: number;
  baseDef: number;
  recipe: Record<MaterialId, number>;
}

export type MaterialId =
  | 'hilo_seda'
  | 'porcelana'
  | 'madera_lunar'
  | 'hierro'
  | 'cera_vela'
  | 'encaje_sombrio';

export interface MaterialDef {
  id: MaterialId;
  name: string;
  initialQty: number;
}

export const MATERIALS_CATALOG: MaterialDef[] = [
  { id: 'hilo_seda', name: 'Hilo de Seda Lunar', initialQty: 24 },
  { id: 'porcelana', name: 'Porcelana Pálida', initialQty: 18 },
  { id: 'madera_lunar', name: 'Madera Lunar', initialQty: 9 },
  { id: 'hierro', name: 'Lingote de Hierro', initialQty: 5 },
  { id: 'cera_vela', name: 'Cera de Vela', initialQty: 3 },
  { id: 'encaje_sombrio', name: 'Encaje Sombrío', initialQty: 2 },
];

export const DOLL_SLOTS: SlotDefinition[] = [
  {
    id: 'cabeza',
    label: 'Cabeza',
    iconPath: 'M6 10a6 6 0 0 1 12 0v4H6zM8 14v5h8v-5',
    craftName: 'Cofia de Porcelana',
    baseAtk: 2,
    baseHp: 14,
    baseDef: 3,
    recipe: {
      hilo_seda: 3,
      porcelana: 3,
      madera_lunar: 0,
      hierro: 0,
      cera_vela: 1,
      encaje_sombrio: 0,
    },
  },
  {
    id: 'brazo_izq',
    label: 'Brazo izq.',
    iconPath: 'M7 4h4v8l5 5-3 3-6-6z',
    craftName: 'Manga de Costura',
    baseAtk: 6,
    baseHp: 8,
    baseDef: 2,
    recipe: {
      hilo_seda: 4,
      porcelana: 2,
      madera_lunar: 1,
      hierro: 0,
      cera_vela: 0,
      encaje_sombrio: 0,
    },
  },
  {
    id: 'brazo_der',
    label: 'Brazo der.',
    iconPath: 'M7 4h4v8l5 5-3 3-6-6z',
    craftName: 'Guante de Aguja',
    baseAtk: 9,
    baseHp: 6,
    baseDef: 2,
    recipe: {
      hilo_seda: 3,
      porcelana: 2,
      madera_lunar: 0,
      hierro: 1,
      cera_vela: 0,
      encaje_sombrio: 0,
    },
  },
  {
    id: 'piernas',
    label: 'Piernas',
    iconPath: 'M7 3h10l-1 18h-3l-1-9-1 9H8z',
    craftName: 'Botines de Roble',
    baseAtk: 3,
    baseHp: 14,
    baseDef: 4,
    recipe: {
      hilo_seda: 2,
      porcelana: 2,
      madera_lunar: 2,
      hierro: 0,
      cera_vela: 0,
      encaje_sombrio: 0,
    },
  },
  {
    id: 'torso',
    label: 'Torso',
    iconPath: 'M8 4h8l4 4v4h-3v8H7v-8H4V8z',
    craftName: 'Corsé de Hierro',
    baseAtk: 4,
    baseHp: 22,
    baseDef: 6,
    recipe: {
      hilo_seda: 4,
      porcelana: 3,
      madera_lunar: 0,
      hierro: 2,
      cera_vela: 0,
      encaje_sombrio: 0,
    },
  },
  {
    id: 'nucleo',
    label: 'Núcleo',
    iconPath: 'M12 3l7 9-7 9-7-9z',
    craftName: 'Corazón de Cera',
    baseAtk: 8,
    baseHp: 18,
    baseDef: 2,
    recipe: {
      hilo_seda: 2,
      porcelana: 2,
      madera_lunar: 0,
      hierro: 0,
      cera_vela: 1,
      encaje_sombrio: 1,
    },
  },
  {
    id: 'artefacto',
    label: 'Artefacto',
    iconPath: 'M8 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 10h9v5h-3v-2',
    craftName: 'Llave del Horno',
    baseAtk: 10,
    baseHp: 12,
    baseDef: 4,
    recipe: {
      hilo_seda: 3,
      porcelana: 0,
      madera_lunar: 2,
      hierro: 1,
      cera_vela: 1,
      encaje_sombrio: 0,
    },
  },
];

export const INITIAL_EQUIPPED: Record<DollSlotId, EquipmentPiece | null> = {
  cabeza: {
    id: 'eq_cabeza_init',
    slot: 'cabeza',
    name: 'Cofia de Aprendiz',
    rank: 'C',
    rarity: 2,
    attackBonus: 2,
    hpBonus: 10,
    defenseBonus: 2,
    element: 'vela',
  },
  brazo_izq: {
    id: 'eq_brazo_i_init',
    slot: 'brazo_izq',
    name: 'Manga de Lino',
    rank: 'C',
    rarity: 1,
    attackBonus: 4,
    hpBonus: 6,
    defenseBonus: 1,
    element: 'hilo',
  },
  brazo_der: {
    id: 'eq_brazo_d_init',
    slot: 'brazo_der',
    name: 'Dedal de Latón',
    rank: 'B',
    rarity: 2,
    attackBonus: 7,
    hpBonus: 4,
    defenseBonus: 2,
    element: 'brasa',
  },
  piernas: {
    id: 'eq_piernas_init',
    slot: 'piernas',
    name: 'Medias de Lana',
    rank: 'C',
    rarity: 1,
    attackBonus: 2,
    hpBonus: 10,
    defenseBonus: 3,
    element: 'raiz',
  },
  torso: {
    id: 'eq_torso_init',
    slot: 'torso',
    name: 'Vestido Lirio Cosido',
    rank: 'B',
    rarity: 3,
    attackBonus: 4,
    hpBonus: 18,
    defenseBonus: 5,
    element: 'marea',
  },
  nucleo: {
    id: 'eq_nucleo_init',
    slot: 'nucleo',
    name: 'Alma Gotina',
    rank: 'A',
    rarity: 3,
    attackBonus: 8,
    hpBonus: 16,
    defenseBonus: 2,
    element: 'marea',
  },
  artefacto: null, // Empieza [VACÍO] fiel a Taller.dc.html
};

export interface WorkshopState {
  appearance: DollAppearance;
  soulElement: ElementId;
  equipped: Record<DollSlotId, EquipmentPiece | null>;
  materials: Record<MaterialId, number>;
  artisanExp: number;
  artisanMaxExp: number;
  artisanLevel: number;
}

export const INITIAL_WORKSHOP_STATE: WorkshopState = {
  appearance: {
    alma: '#5fe4d3',
    vestido: 'lirio',
    cabello: 'ciruela',
    mascara: false,
  },
  soulElement: 'marea',
  equipped: INITIAL_EQUIPPED,
  materials: MATERIALS_CATALOG.reduce((acc, m) => {
    acc[m.id] = m.initialQty;
    return acc;
  }, {} as Record<MaterialId, number>),
  artisanExp: 1200,
  artisanMaxExp: 1600,
  artisanLevel: 9,
};

export function computeWorkshopBonuses(equipped: Record<DollSlotId, EquipmentPiece | null>): {
  attackBonus: number;
  hpBonus: number;
  defenseBonus: number;
} {
  let attackBonus = 0;
  let hpBonus = 0;
  let defenseBonus = 0;

  (Object.keys(equipped) as DollSlotId[]).forEach((slot) => {
    const piece = equipped[slot];
    if (piece) {
      attackBonus += piece.attackBonus;
      hpBonus += piece.hpBonus;
      defenseBonus += piece.defenseBonus;
    }
  });

  return { attackBonus, hpBonus, defenseBonus };
}

export function getDiscountedRecipe(
  slotDef: SlotDefinition,
  targetRank: CraftRank
): Record<MaterialId, number> {
  const rankFactor = targetRank === 'S' ? 1.5 : targetRank === 'A' ? 1.25 : 1.0;
  const result = {} as Record<MaterialId, number>;
  (Object.keys(slotDef.recipe) as MaterialId[]).forEach((mat) => {
    const raw = slotDef.recipe[mat];
    if (raw <= 0) {
      result[mat] = 0;
    } else {
      // Ofelia Rango S aplica -10% Costo mínimo 1 unidad
      result[mat] = Math.max(1, Math.floor(raw * rankFactor * 0.9));
    }
  });
  return result;
}

export function buildCraftedPiece(
  slotDef: SlotDefinition,
  rank: CraftRank,
  element: ElementId
): EquipmentPiece {
  const mult = RANK_TABLE[rank].statBonus;
  const rarityMap: Record<CraftRank, 1 | 2 | 3 | 4 | 5> = {
    S: 5,
    A: 4,
    B: 3,
    C: 2,
    D: 1,
    E: 1,
  };
  return {
    id: `eq_${slotDef.id}_${Date.now()}`,
    slot: slotDef.id,
    name: `${slotDef.craftName} (${rank})`,
    rank,
    rarity: rarityMap[rank],
    attackBonus: Math.round(slotDef.baseAtk * mult),
    hpBonus: Math.round(slotDef.baseHp * mult),
    defenseBonus: Math.round(slotDef.baseDef * mult),
    element,
  };
}
