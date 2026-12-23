import type { CatalogListing } from '@kreezalid/sdk/front';

export type PickupPlace = {
  /** The listing's address, or its city when the seller gives no more. */
  address: string;
  /** A link to a map, only for a full address: a city is not a door. */
  map: string | null;
};

/** Where a listing is collected in person; null when it has no place. */
export function pickupPlace(listing: Pick<CatalogListing, 'address' | 'city' | 'lat' | 'lng'>): PickupPlace | null {
  const location = listing.address?.location?.trim();
  if (!location) {
    const city = listing.city?.trim();
    return city ? { address: city, map: null } : null;
  }
  const [lat, lng] = [Number(listing.lat ?? NaN), Number(listing.lng ?? NaN)];
  // A marketplace without an address search has addresses typed as text, and no position.
  const map =
    Number.isFinite(lat) && Number.isFinite(lng)
      ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`
      : `https://www.openstreetmap.org/search?query=${encodeURIComponent(location)}`;
  return { address: location, map };
}

/** The delivery methods of a listing by which the buyer collects the item in person. */
export function pickupMethodIds(listing: Pick<CatalogListing, 'shipping_methods'>): number[] {
  return (listing.shipping_methods ?? []).flatMap((method) => (method.is_hand_delivery && method.id ? [method.id] : []));
}
