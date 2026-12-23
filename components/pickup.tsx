import type { Translate } from '@/lib/i18n';
import type { PickupPlace } from '@/lib/pickup';

/** Where an order is collected in person, or that the seller has not said it. */
export function Pickup({ place, t }: { place: PickupPlace | null; t: Translate }) {
  if (!place) {
    return <p className="text-sm text-muted">{t('pickup.unknown')}</p>;
  }
  return (
    <p className="text-sm text-muted">
      {t('pickup.at', { address: place.address })}
      {place.map && (
        <>
          {' · '}
          <a href={place.map} target="_blank" rel="noreferrer" className="text-accent hover:underline">
            {t('pickup.map')}
          </a>
        </>
      )}
    </p>
  );
}
