export type TechniqueCategory = 'basics' | 'oll' | 'pll'

export interface Technique {
  id: string
  category: TechniqueCategory
  categoryName: string
  /** Algorithm in standard notation (face moves only). */
  algorithm: string
}

/** Algorithms are stored as data; names and descriptions are looked up in the locale files. */
export const TECHNIQUES: Technique[] = [
  { id: 'sexy', category: 'basics', categoryName: 'Basics', algorithm: "R U R' U'" },
  { id: 'sledgehammer', category: 'basics', categoryName: 'Basics', algorithm: "R' F R F'" },
  { id: 'sune', category: 'oll', categoryName: 'Orientation of the Last Layer', algorithm: "R U R' U R U2 R'" },
  { id: 'antisune', category: 'oll', categoryName: 'Orientation of the Last Layer', algorithm: "R U2 R' U' R U' R'" },
  { id: 'oll33', category: 'oll', categoryName: 'Orientation of the Last Layer', algorithm: "F R U R' U' F'" },
  { id: 'tperm', category: 'pll', categoryName: 'Permutation of the Last Layer', algorithm: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  { id: 'yperm', category: 'pll', categoryName: 'Permutation of the Last Layer', algorithm: "F R U' R' U' R U R' F' R U R' U' R' F R F'" },
  { id: 'uaperm', category: 'pll', categoryName: 'Permutation of the Last Layer', algorithm: "R U' R U R U R U' R' U' R2" },
  { id: 'jbperm', category: 'pll', categoryName: 'Permutation of the Last Layer', algorithm: "R U R' F' R U R' U' R' F R2 U' R' U'" },
]
