import type { CatalogListing } from '@kreezalid/sdk/front';
import Link from 'next/link';
import type { Locale, Translate } from '@/lib/i18n';
import { paths } from '@/lib/paths';

export function ListingCard({ listing, locale, t, eager = false }: { listing: CatalogListing; locale: Locale; t: Translate; eager?: boolean }) {
  const seller = listing.owner ?? listing.supplier ?? listing.user;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-line bg-surface">
      <div className="aspect-square overflow-hidden bg-line">
        {listing.cover && (
          <img
            src={listing.cover}
            alt=""
            width={400}
            height={400}
            loading={eager ? 'eager' : 'lazy'}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="text-sm font-medium leading-snug">
          {/* The link covers the whole card, so the card is one target for touch and keyboard. */}
          <Link href={paths.listing(locale, listing)} className="after:absolute after:inset-0">
            {listing.title}
          </Link>
        </h3>
        {seller?.public_name && <p className="text-xs text-muted">{seller.public_name}</p>}
        <p className="mt-auto pt-1 text-sm font-semibold">
          {listing.formatted_price}
          {listing.original_price && (
            <s className="ml-2 font-normal text-muted">
              <span className="sr-only">{t('listing.originalPrice')} </span>
              {listing.original_price}
            </s>
          )}
        </p>
        {listing.sponsored && <p className="text-xs text-muted">{t('search.sponsored')}</p>}
      </div>
    </article>
  );
}

export function ListingGrid({ listings, locale, t }: { listings: CatalogListing[]; locale: Locale; t: Translate }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {listings.map((listing, index) => (
        <li key={listing.id} className="flex">
          <ListingCard listing={listing} locale={locale} t={t} eager={index < 4} />
        </li>
      ))}
    </ul>
  );
}
