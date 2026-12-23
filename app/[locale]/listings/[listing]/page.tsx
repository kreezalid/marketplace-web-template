import type { CatalogListing } from '@kreezalid/sdk/front';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ApiCall } from '@/components/api-call';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { buttonClass, FormContext, FormMessages, inputClass } from '@/components/forms';
import { ListingGrid } from '@/components/listing-card';
import { Pickup } from '@/components/pickup';
import { addToCart } from '@/lib/actions';
import { getCategories, getListing, searchCatalog } from '@/lib/catalog';
import { categoryTrail } from '@/lib/categories';
import { siteUrl } from '@/lib/config';
import type { Locale, Translate } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { formatMoney } from '@/lib/money';
import { idFromSegment, paths } from '@/lib/paths';
import { pickupPlace } from '@/lib/pickup';
import { originalPrice, price } from '@/lib/price';
import { localeAlternates } from '@/lib/seo';
import { formState } from '@/lib/page-messages';
import { summary, toParagraphs } from '@/lib/text';

type Props = PageProps<'/[locale]/listings/[listing]'>;

const RELATED_SHOWN = 4;
// Room for the listings taken out of the results: this one, and those already shown.
const SIMILAR_READ = RELATED_SHOWN + 1;
const SAME_SELLER_READ = RELATED_SHOWN * 2 + 1;

async function load(props: Props) {
  const { locale: raw, listing: segment } = await props.params;
  const locale = raw as Locale;
  const id = idFromSegment(segment);
  if (id === null) {
    notFound();
  }
  return { locale, segment, listing: await getListing(locale, id) };
}

function images(listing: CatalogListing): { src: string; alt: string }[] {
  const medias = (listing.medias ?? [])
    .filter((media) => media.media_type === 'image' && media.src)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((media) => ({ src: media.src as string, alt: media.alt ?? '' }));
  if (medias.length === 0 && listing.cover) {
    return [{ src: listing.cover, alt: listing.title ?? '' }];
  }
  return medias;
}

/** Attribute values as text, labelled with the titles of the marketplace's filters when it has them. */
function attributeRows(listing: CatalogListing, titles: Map<string, string>): { label: string; value: string }[] {
  return Object.entries(listing.attributes ?? {})
    .map(([alias, value]) => {
      const values = (Array.isArray(value) ? value : [value]).filter((item) => item !== null && item !== '' && typeof item !== 'object');
      const fallback = alias.replace(/[_-]+/g, ' ');
      return { label: titles.get(alias) ?? fallback.charAt(0).toUpperCase() + fallback.slice(1), value: values.map(String).join(', ') };
    })
    .filter((row) => row.value !== '');
}

function productJsonLd(listing: CatalogListing, url: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: listing.title,
    description: summary(listing.description, 500),
    image: images(listing).map((image) => image.src),
    sku: listing.sku ?? undefined,
    offers:
      listing.price !== null && listing.price !== undefined && listing.currency
        ? {
            '@type': 'Offer',
            url,
            price: String(listing.price),
            priceCurrency: listing.currency,
            availability:
              listing.quantity === 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
            seller: listing.owner?.public_name ? { '@type': 'Organization', name: listing.owner.public_name } : undefined,
          }
        : undefined,
  };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, listing } = await load(props);
  const path = paths.listing(locale, listing).slice(locale.length + 1);
  const description = summary(listing.description);
  return {
    title: listing.title,
    description: description || undefined,
    alternates: localeAlternates(locale, path),
    openGraph: { title: listing.title, description: description || undefined, images: listing.cover ? [listing.cover] : undefined },
  };
}

/** Quantity, option when the listing has variants, and the button. Posted without JavaScript. */
function AddToCart({ listing, locale, back, t }: { listing: CatalogListing; locale: Locale; back: string; t: Translate }) {
  // `available` says whether a variant can be bought now: its stock, a string such as "0.0000", never equals 0.
  const variants = (listing.variants ?? []).filter((variant) => variant.id && variant.title && variant.available !== false);
  const soldOut = listing.settings?.stock_enabled && listing.quantity === 0;
  if (soldOut || (listing.has_variants && variants.length === 0)) {
    return null;
  }
  return (
    <form action={addToCart} className="flex flex-wrap items-end gap-3">
      <FormContext locale={locale} back={back} />
      <input type="hidden" name="listing_id" value={listing.id} />
      {variants.length > 0 && (
        <label className="min-w-48 flex-1 text-sm">
          <span className="mb-1 block font-medium">{t('listing.variant')}</span>
          <select name="variant_id" required defaultValue="" className={inputClass}>
            <option value="" disabled>
              {t('listing.chooseVariant')}
            </option>
            {variants.map((variant) => (
              <option key={variant.id} value={variant.id}>
                {variant.title}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="text-sm">
        <span className="mb-1 block font-medium">{t('listing.quantity')}</span>
        <input type="number" name="quantity" min={1} defaultValue={1} required className={`${inputClass} w-20`} />
      </label>
      <button type="submit" className={buttonClass}>
        {t('listing.addToCart')}
      </button>
    </form>
  );
}

function Price({ listing, locale, t }: { listing: CatalogListing; locale: Locale; t: Translate }) {
  const before = originalPrice(listing, locale);
  return (
    <p className="text-2xl font-semibold">
      {price(listing, locale)}
      {listing.price_unit && <span className="ml-1 text-base font-normal text-muted">/ {listing.price_unit}</span>}
      {before && (
        <s className="ml-3 text-base font-normal text-muted">
          <span className="sr-only">{t('listing.originalPrice')} </span>
          {before}
        </s>
      )}
    </p>
  );
}

/** The delivery methods the seller offers, with the price for one item. */
function Delivery({ listing, locale, t }: { listing: CatalogListing; locale: Locale; t: Translate }) {
  const methods = (listing.shipping_methods ?? []).filter((method) => method.title);
  if (methods.length === 0) {
    return null;
  }
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">{t('listing.delivery')}</h2>
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface text-sm">
        {methods.map((method) => (
          <li key={method.id} className="flex justify-between gap-4 px-4 py-3">
            <div className="space-y-1">
              <p className="font-medium">{method.title}</p>
              {method.is_hand_delivery && <Pickup place={pickupPlace(listing)} t={t} />}
            </div>
            <span className="text-muted">{Number(method.price ?? 0) === 0 ? t('cart.free') : formatMoney(method.price, listing.currency, locale)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Related({ title, listings, filter, locale, t }: {
  title: string;
  listings: CatalogListing[];
  /** The search that found them, for the "Show the API calls" switch. */
  filter: { name: 'category_id' | 'seller_id'; id: number | undefined; limit: number };
  locale: Locale;
  t: Translate;
}) {
  if (listings.length === 0) {
    return null;
  }
  return (
    <section className="mt-16">
      <h2 className="mb-5 text-2xl font-semibold tracking-tight">{title}</h2>
      <ApiCall
        t={t}
        http={`GET /front_api/v1/catalog/listings?${filter.name}=${filter.id}&limit=${filter.limit}`}
        sdk={`const { listings } = await front.catalog.search({ ${filter.name}: ${filter.id}, limit: ${filter.limit} });`}
      />
      <ListingGrid listings={listings} locale={locale} t={t} />
    </section>
  );
}

export default async function ListingPage(props: Props) {
  const { locale, segment, listing } = await load(props);
  const { errorKey } = formState(await props.searchParams);
  const path = paths.listing(locale, listing);
  if (path !== `/${locale}/listings/${segment}`) {
    permanentRedirect(path);
  }

  const t = getTranslator(locale);
  const categoryId = listing.category?.id;
  // The category's filters name the attributes in the marketplace's own words.
  const seller = listing.owner ?? listing.supplier ?? listing.user ?? null;
  const [tree, category, shop] = await Promise.all([
    getCategories(locale),
    categoryId ? searchCatalog(locale, { category_id: categoryId, limit: SIMILAR_READ }) : undefined,
    seller?.id ? searchCatalog(locale, { seller_id: seller.id, limit: SAME_SELLER_READ }) : undefined,
  ]);
  const facets = category?.facets;
  const similar = (category?.listings ?? []).filter((other) => other.id !== listing.id).slice(0, RELATED_SHOWN);
  const shown = new Set([listing.id, ...similar.map((other) => other.id)]);
  const sameSeller = (shop?.listings ?? []).filter((other) => !shown.has(other.id)).slice(0, RELATED_SHOWN);
  const titles = new Map((facets?.attributes ?? []).map((facet) => [facet.alias, facet.title]));
  const trail = categoryId ? categoryTrail(tree, categoryId) : [];
  const gallery = images(listing);
  const rows = attributeRows(listing, titles);

  return (
    <>
      <Breadcrumbs
        t={t}
        items={[
          { label: t('nav.home'), href: paths.home(locale) },
          ...trail.map((category) => ({ label: category.title ?? '', href: paths.category(locale, category) })),
          { label: listing.title ?? '' },
        ]}
      />
      <article className="grid gap-8 md:grid-cols-2">
        <section aria-label={t('listing.images')} className="space-y-3">
          {gallery[0] && (
            <img
              src={gallery[0].src}
              alt={gallery[0].alt || (listing.title ?? '')}
              width={800}
              height={800}
              fetchPriority="high"
              className="aspect-square w-full rounded-lg border border-line bg-line object-cover"
            />
          )}
          {gallery.length > 1 && (
            <ul className="grid grid-cols-4 gap-3">
              {gallery.slice(1).map((image) => (
                <li key={image.src}>
                  <a href={image.src}>
                    <img src={image.src} alt={image.alt} width={200} height={200} loading="lazy" className="aspect-square w-full rounded-md border border-line object-cover" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <header className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight">{listing.title}</h1>
            <Price listing={listing} locale={locale} t={t} />
            <ApiCall t={t} http={`GET /front_api/v1/catalog/listings/${listing.id}`} sdk={`const listing = await front.catalog.get(${listing.id});`} />
            {typeof listing.quantity === 'number' && listing.settings?.stock_enabled && (
              <p className="text-sm text-muted">{listing.quantity > 0 ? t('listing.inStock') : t('listing.outOfStock')}</p>
            )}
          </header>

          <FormMessages t={t} errorKey={errorKey} />
          <AddToCart listing={listing} locale={locale} back={path} t={t} />
          <ApiCall t={t} http="POST /front_api/v1/carts/{url_key}" sdk={`await front.carts.addItem(cart.url_key, { listing_id: ${listing.id}, quantity: 1 });`} />

          {seller?.key && (
            <section className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4">
              {seller.avatar && <img src={seller.avatar} alt="" width={48} height={48} className="h-12 w-12 rounded-full object-cover" />}
              <div className="text-sm">
                <p className="text-muted">{t('listing.soldBy')}</p>
                <Link href={paths.seller(locale, seller)} className="font-medium text-accent hover:underline">
                  {seller.public_name}
                </Link>
              </div>
            </section>
          )}

          {toParagraphs(listing.description).length > 0 && (
            <section>
              <h2 className="mb-2 text-lg font-semibold">{t('listing.description')}</h2>
              <div className="space-y-3 leading-relaxed whitespace-pre-line">
                {toParagraphs(listing.description).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </section>
          )}

          {rows.length > 0 && (
            <section>
              <h2 className="mb-2 text-lg font-semibold">{t('listing.details')}</h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                {rows.map((row) => (
                  <div key={row.label} className="contents">
                    <dt className="text-muted">{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <Delivery listing={listing} locale={locale} t={t} />
        </div>
      </article>
      <Related title={t('listing.similar')} listings={similar} filter={{ name: 'category_id', id: categoryId, limit: SIMILAR_READ }} locale={locale} t={t} />
      <Related title={t('listing.moreFrom', { name: seller?.public_name ?? '' })} listings={sameSeller} filter={{ name: 'seller_id', id: seller?.id, limit: SAME_SELLER_READ }} locale={locale} t={t} />
      <script
        type="application/ld+json"
        // JSON.stringify does not escape `<`: a title holding `</script>` would close the tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(listing, `${siteUrl()}${path}`)).replace(/</g, '\\u003c') }}
      />
    </>
  );
}
