/**
 * Gives each guest a different stylist. `options[i]` lists the stylists free
 * for guest i, in order of preference. Returns one stylist per guest, or null
 * when no fair assignment exists (for example two guests, one free stylist).
 */
export function assignStaff(
  options: readonly (readonly string[])[],
): string[] | null {
  const chosen: string[] = [];
  const used = new Set<string>();
  // Guests with the fewest choices first: dead ends are found sooner.
  const order = options
    .map((list, index) => ({ list, index }))
    .sort((a, b) => a.list.length - b.list.length);

  const place = (position: number): boolean => {
    const next = order[position];
    if (!next) return true;
    for (const staff of next.list) {
      if (used.has(staff)) continue;
      used.add(staff);
      chosen[next.index] = staff;
      if (place(position + 1)) return true;
      used.delete(staff);
    }
    return false;
  };
  return place(0) ? chosen : null;
}
