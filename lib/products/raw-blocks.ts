/** Natural stones are cut from quarried blocks; engineered surfaces are not. */
export const naturalStoneCategories = ["marble", "indian-marble", "granite", "quartzite", "onyx", "sandstone", "travertine-limestone"] as const;
export type NaturalStoneCategory = (typeof naturalStoneCategories)[number];

export function isNaturalStoneCategory(category: string): category is NaturalStoneCategory {
  return (naturalStoneCategories as readonly string[]).includes(category);
}
