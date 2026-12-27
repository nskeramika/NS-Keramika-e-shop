import { getEntry } from 'astro:content';

/** Vrátí true, pokud stránka existuje a nemá vypnuté `visible`. */
export async function isPageVisible(id: string): Promise<boolean> {
  const entry = await getEntry('pages', id);
  if (!entry) return false;
  return entry.data.visible !== false;
}
