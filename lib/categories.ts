import type { Category } from '@kreezalid/sdk/front';

/** The category and its ancestors, top first, found in a category tree. */
export function categoryTrail(tree: Category[], id: number): Category[] {
  for (const category of tree) {
    if (category.id === id) {
      return [category];
    }
    const below = categoryTrail(category.children ?? [], id);
    if (below.length > 0) {
      return [category, ...below];
    }
  }
  return [];
}
