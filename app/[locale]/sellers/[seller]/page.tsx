import type { Review } from '@kreezalid/sdk/front';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { ApiCall } from '@/components/api-call';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { ListingGrid } from '@/components/listing-card';
import { Pagination } from '@/components/pagination';
import { getSeller, getSellerReviews, REVIEWS_READ, searchCatalog } from '@/lib/catalog';
import type { Locale, Translate } from '@/lib/i18n';
import { getTranslator } from '@/lib/messages';
import { keyFromSegment, paths } from '@/lib/paths';
import { parseSearchParams } from '@/lib/search-params';
import { localeAlternates } from '@/lib/seo';
import { summary, toParagraphs } from '@/lib/text';

type Props = PageProps<'/[locale]/sellers/[seller]'>;

const REVIEWS_SHOWN = 20;

async function load(props: Props) {
  const { locale: raw, seller: segment } = await props.params;
  const locale = raw as Locale;
  const key = keyFromSegment(segment);
  if (key === null) {
    notFound();
  }
  return { locale, segment, key, seller: await getSeller(locale, key) };
}

function rating(reviews: Review[]): number | null {
  const notes = reviews.map((review) => Number(review.note)).filter((note) => Number.isFinite(note) && note > 0);
  return notes.length === 0 ? null : notes.reduce((sum, note) => sum + note, 0) / notes.length;
}

function ReviewItem({ review, locale, sellerName, t }: { review: Review; locale: Locale; sellerName: string; t: Translate }) {
  const note = Number(review.note);
  const date = review.reviewed_at ?? review.completed_at ?? review.created;
  return (
    <li className="space-y-2 rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{review.customer?.public_name}</span>
        {date && (
          <time dateTime={date} className="text-muted">
            {new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(date))}
          </time>
        )}
      </div>
      {Number.isFinite(note) && note > 0 && (
        <p className="text-sm">
          <span className="sr-only">{t('seller.rating', { rating: note })}</span>
          <span aria-hidden="true" className="text-accent">
            {'★'.repeat(Math.round(note))}
            <span className="text-line">{'★'.repeat(5 - Math.round(note))}</span>
          </span>
        </p>
      )}
      {review.review && <p className="text-sm leading-relaxed">{review.review}</p>}
      {review.answer && (
        <div className="border-l-2 border-line pl-3 text-sm text-muted">
          <p className="font-medium">{t('seller.answer', { name: sellerName })}</p>
          <p>{review.answer}</p>
        </div>
      )}
    </li>
  );
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, seller } = await load(props);
  const path = paths.seller(locale, seller).slice(locale.length + 1);
  return {
    title: seller.public_name,
    description: summary(seller.store?.description) || getTranslator(locale)('seller.metaDescription', { name: seller.public_name ?? '' }),
    alternates: localeAlternates(locale, path),
  };
}

export default async function SellerPage(props: Props) {
  const { locale, segment, key, seller } = await load(props);
  const state = parseSearchParams(await props.searchParams);
  const path = paths.seller(locale, seller);
  if (path !== `/${locale}/sellers/${segment}`) {
    permanentRedirect(path);
  }

  const t = getTranslator(locale);
  const [result, reviews] = await Promise.all([
    searchCatalog(locale, { seller_id: seller.id, page: state.page }),
    getSellerReviews(locale, key),
  ]);
  const average = rating(reviews ?? []);
  const name = seller.public_name ?? '';

  return (
    <>
      <Breadcrumbs t={t} items={[{ label: t('nav.home'), href: paths.home(locale) }, { label: name }]} />
      {seller.store?.cover && (
        <img src={seller.store.cover} alt="" width={1200} height={300} className="mb-6 h-48 w-full rounded-lg object-cover" />
      )}
      <header className="flex items-center gap-4">
        {seller.avatar && <img src={seller.avatar} alt="" width={80} height={80} className="h-20 w-20 rounded-full border border-line object-cover" />}
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{name}</h1>
          {reviews && average !== null && (
            <p className="mt-1 text-sm text-muted">
              {t('seller.rating', { rating: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(average) })} ·{' '}
              {reviews.length === 1
                ? t('seller.oneReview')
                : t('seller.reviewCount', { count: reviews.length === REVIEWS_READ ? `${REVIEWS_READ}+` : reviews.length })}
            </p>
          )}
        </div>
      </header>
      <ApiCall t={t} http={`GET /front_api/v1/directories/${key}`} sdk={`const seller = await front.directories.get('${key}');`} />

      {toParagraphs(seller.store?.description).length > 0 && (
        <section className="mt-6 max-w-3xl space-y-3">
          <h2 className="sr-only">{t('seller.about')}</h2>
          {toParagraphs(seller.store?.description).map((paragraph, index) => (
            <p key={index} className="leading-relaxed">
              {paragraph}
            </p>
          ))}
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold tracking-tight">{t('seller.listings')}</h2>
        <ApiCall t={t} http={`GET /front_api/v1/catalog/listings?seller_id=${seller.id}`} sdk={`const { listings, pagination } = await front.catalog.search({ seller_id: ${seller.id}, page: ${state.page} });`} />
        {result.listings.length === 0 ? (
          <p className="text-sm text-muted">{t('seller.noListings')}</p>
        ) : (
          <ListingGrid listings={result.listings} locale={locale} t={t} />
        )}
        {result.pagination && <Pagination path={path} state={state} page={result.pagination} t={t} />}
      </section>

      {reviews && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-semibold tracking-tight">{t('seller.reviews')}</h2>
          <ApiCall t={t} http={`GET /front_api/v1/reviews/user/${key}?as=vendor&limit=${REVIEWS_READ}`} sdk={`const reviews = await front.reviews.listForUser('${key}', { as: 'vendor', limit: ${REVIEWS_READ} });`} />
          {reviews.length === 0 ? (
            <p className="text-sm text-muted">{t('seller.noReviews')}</p>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {reviews.slice(0, REVIEWS_SHOWN).map((review) => (
                <ReviewItem key={review.id} review={review} locale={locale} sellerName={name} t={t} />
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
