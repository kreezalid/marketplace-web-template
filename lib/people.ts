import type { CatalogListing, PublicUser } from '@kreezalid/sdk/front';

/** What the header calls the signed-in member: their first name, or the name the marketplace shows. */
export function shortName(member: { first_name?: string | null; public_name?: string | null }): string {
  return member.first_name?.trim() || member.public_name?.trim() || '';
}

/** One or two letters for a name: `Alice Martin` → `AM`. */
export function initials(...names: (string | null | undefined)[]): string {
  const words = names.join(' ').split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => [...(word ?? '')][0]?.toLocaleUpperCase() ?? '').join('');
}

export type SellerPreview = { seller: PublicUser; city: string | null; listings: CatalogListing[] };

/** The sellers of these listings, in order of appearance, each with their first listings. */
export function sellersOf(listings: CatalogListing[], { sellers = 4, each = 3 } = {}): SellerPreview[] {
  const found = new Map<string, SellerPreview>();
  for (const listing of listings) {
    const seller = listing.owner;
    if (!seller?.key) {
      continue;
    }
    const preview = found.get(seller.key) ?? { seller, city: listing.city || null, listings: [] };
    if (preview.listings.length < each) {
      preview.listings.push(listing);
    }
    found.set(seller.key, preview);
  }
  return [...found.values()].slice(0, sellers);
}
