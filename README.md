# Kreezalid marketplace web template

Next.js storefront for multi-vendor marketplaces running on Kreezalid, for developers and agencies who want their own front. Server-rendered TypeScript on the App Router, talking to the Kreezalid Front API through [`@kreezalid/sdk`](https://www.npmjs.com/package/@kreezalid/sdk). Fork it, set one environment variable, deploy it on Vercel or as a Docker image.

It covers the buyer's side of a marketplace: home page, categories, search with filters, listing pages, seller profiles and reviews; sign-up, sign-in and password reset; a cart with listings from several sellers, a delivery method per seller and a delivery address; card payment on the page with 3-D Secure, and the buyer's orders. Not covered yet: buyer–seller messaging, the seller's space, Stripe Standard and the other payment connectors, bookings.

**[Live demo](https://headless-demo.kreezalid.com)**: this template on a sample marketplace. Its "Show the API calls" switch reveals the SDK call behind each block; card payments are in Stripe's test mode.

## Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16, App Router, React Server Components |
| Language | TypeScript, strict mode |
| Styling | Tailwind CSS 4 |
| API client | [`@kreezalid/sdk`](https://github.com/kreezalid/kreezalid-sdk-js), Front API namespace |
| Payments | Stripe.js and Stripe Elements |
| i18n | English, French, German, Spanish |
| Runtime | Node.js 20.9 or later |

## Quick start

```sh
git clone https://github.com/kreezalid/marketplace-web-template.git
cd marketplace-web-template
cp .env.example .env.local
npm install
npm run dev
```

```sh
# .env.local
KREEZALID_MARKETPLACE_URL=https://acme.mykreezalid.com
```

`http://localhost:3000` redirects to the visitor's language and renders the categories and listings of the marketplace. A 7-day trial marketplace works as a backend: its sample listings are enough to browse. Open `http://localhost:3000/setup` to see what is connected and what is missing. Signing members in and paying also need a storefront key (`KREEZALID_STOREFRONT_KEY`, below).

## What the marketplace needs

- The Front API open to external fronts, and a storefront key: Kreezalid opens it on request.
- Stripe Connect Custom, to take card payments on this site. Everything before the payment works without it.
- No paid app. Reviews appear on seller pages once the marketplace turns on its free reviews app. The address of a collection in person is the one on the listing, as the seller typed it: no maps app is needed.

## Environment variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `KREEZALID_MARKETPLACE_URL` | yes | Base URL of the marketplace. The Front API is served under `/front_api/v1`. |
| `SITE_URL` | in production | Public address of this site, used in canonical URLs, `hreflang` links, the sitemap and `robots.txt`. On Vercel, the production domain is used when it is not set. |
| `KREEZALID_STOREFRONT_KEY` | for members | Storefront key of the marketplace (`sfk_…`), sent in the `X-Storefront-Key` header. Generated in the back office under Settings → API → Front API, once Kreezalid has opened the marketplace's Front API to external fronts. The public catalog works without it; signing members in needs it. On a marketplace on the Build plan, the key is what opens the Front API while the storefront stays closed to the public. |
| `KREEZALID_SERVER_SECRET` | recommended | Server secret of the marketplace (`sfs_…`), shown once in the same screen. Sent with the key, it makes the calls count against the key's own rate limit instead of the server's IP address, and lets the API count each visitor apart (see `VISITOR_IP_HEADER`). Kept on the server: it never reaches the browser. |
| `KREEZALID_SIGNUP_GROUP_ID` | with member groups | Id of the member group new members join, such as the buyers' group. The group must be active and open to sign-ups. Without it, accounts created on this site belong to no group. |
| `SHOW_SETUP` | no | `true` opens `/setup` on a deployed site. With `npm run dev`, it is always open. |
| `SHOW_API_CALLS` | no | `true` adds a "Show the API calls" switch to every page: it reveals, on each block, the SDK call and the Front API request behind it. Meant for a demo. |
| `VISITOR_IP_HEADER` | behind a proxy | The header in which a proxy you trust writes the visitor's IP address, such as `x-real-ip`. With the server secret, the API then limits failed sign-ins per visitor rather than for the whole site. On Vercel, `x-forwarded-for` is used without this setting; elsewhere, without it, no address is sent. Never name a header the visitor can write themselves. |

The Stripe publishable key is not configured here: the payment endpoint returns the marketplace's own.

## Architecture

```
Browser ──► Next.js server ──► Kreezalid Front API ──► Kreezalid platform
            (Server Components)                       (catalog, search engine,
                                                        categories, reviews)
```

- **Catalog.** Every page is rendered on the server from the public catalog endpoints (`GET /catalog/listings`, `GET /catalog/listings/{id}`), the categories, the member directory and the reviews, with no token and no admin key. Search, filters, facets and sort options come from the marketplace's own search engine, so a page lists the same listings, in the same order, as the hosted storefront.
- **Filters.** The filter panel is a plain `GET` form whose fields `lib/search-params.ts` reads back: it works without JavaScript, and every filtered page has its own address.
- **Caching.** Catalog responses are the same for every visitor: Next.js reuses each one for 60 seconds, then refreshes it in the background (`CATALOG_REVALIDATE` in `lib/config.ts`). None is shown past five minutes (`CATALOG_MAX_AGE`): a change in the back office is online within that time, on every page.
- **Money.** Amounts come from the API and are written with the conventions of the page's language (`lib/money.ts`). The template never computes a price.
- **Content.** Listing and category texts are rendered as text, never as HTML, whatever the back office's editor stored.
- **SEO.** Titles, descriptions, canonical URLs and `hreflang` links on every page, Product structured data on listing pages, `sitemap.xml` and `robots.txt`. Pages narrowed by a search or a filter are marked `noindex`. Every page is readable with JavaScript disabled.
- **Languages.** Paths start with the locale (`/fr/categories/57150-arts-de-la-table`); `proxy.ts` sends a path without one to the visitor's language, from `Accept-Language`. Interface strings are translated in `messages/`; listings and categories come in the marketplace's own language, category titles translated when the marketplace provides a translation.

## Members, cart and delivery

- **Sign-in.** Sign-up, sign-in, sign-out and password reset are server-rendered forms posted to [Server Actions](lib/actions.ts): they work without JavaScript, and a reload never posts twice. The member's tokens live in an `httpOnly` cookie of this site (`kz_session`): the page's scripts cannot read them.
- **Tokens.** The Front API gives a one-hour access token and a refresh token. A page rendered on the server cannot set a cookie, so `proxy.ts` renews the tokens before they expire, on the request that comes in, and sends the new cookie with the response.
- **Cart.** A visitor's cart is a guest cart; its key stays in an `httpOnly` cookie (`kz_cart`). When they sign up or sign in, the cart becomes theirs; a member who signs in again finds their open cart. Each seller's items form one order of the cart, with its own delivery method. Choosing the delivery method and the address needs an account, as on the hosted storefront.
- **Account emails.** The password reset and account confirmation emails link to `/reset-password` and `/activate-account` on this site once its address is set under the storefront key, in Settings → API → Front API. Without it, they lead to the marketplace's own pages.

## Payment and orders

- **Card payment.** The payment page (`/checkout`) shows what the Front API says is due, the terms to accept and what stops the payment, if anything. The card is typed into [Stripe Elements](https://docs.stripe.com/payments/elements), loaded from Stripe with the marketplace's publishable key: the card number goes to Stripe, never to this site or to the marketplace. The marketplace must take cards through Stripe Connect Custom; the template needs no Stripe key of its own.
- **Steps.** [`lib/checkout-actions.ts`](lib/checkout-actions.ts) holds the three calls, as Server Actions, so the member's token stays on the server: start the payment with the buyer's answers (a SetupIntent comes back), confirm with the card Stripe.js collected, and confirm again after 3-D Secure. The Front API holds each seller's order on the card for its own amount, read on the server; the buyer's bank challenge, when it asks for one, opens on this page.
- **Charged when accepted.** An order is placed with its amount held on the card. The card is charged when the seller accepts the order; the order page says so while it waits.
- **Nothing to pay.** A cart with nothing to pay is placed by a plain form, without a card and without JavaScript. Paying by card needs JavaScript: Stripe's field cannot work without it.
- **Failures.** A declined card or a failed 3-D Secure places nothing and leaves the cart as it was: the buyer tries again, with the same card or another one. Sending the same confirmation twice never charges twice.
- **Orders.** After paying, the confirmation page lists the orders placed. The account lists every order the member placed as a buyer (`/account/orders`), with its lines, delivery, address and status.

## Project layout

```
app/[locale]/                pages: home, search, categories, listings, sellers, cart,
                             checkout, account and orders
app/sitemap.ts               sitemap of the categories, listings and sellers
components/                  listing cards, search view and filters, pagination, orders
components/account-menu.tsx  the signed-in member's menu, in the header
components/api-call.tsx      the calls shown when SHOW_API_CALLS is on, and their switch
components/card-payment.tsx  card form: Stripe Elements and 3-D Secure, in the browser
lib/catalog-cache.ts         how long a catalog response is reused
lib/kreezalid.ts             SDK client for the catalog, with the response cache
lib/session.ts               SDK client of the visitor, over the session cookie
lib/actions.ts               Server Actions: sign-in, cart, delivery, addresses
lib/checkout-actions.ts      Server Actions of the payment: start, confirm, 3-D Secure
lib/catalog.ts               catalog reads, shared within a request
lib/people.ts                names and initials, sellers of a list of listings
lib/price.ts                 a listing's price, or its free label
lib/search-params.ts         query string of the filter form, to and from the API
messages/                    interface strings, one JSON file per locale
proxy.ts                     locale prefix on every path, renewal of the member's tokens
theme.config.ts              name, tagline, logo, icon, colors, font
Dockerfile                   production image: a standalone Next.js server
```

## Customizing

The template ships with the identity of its demo store, Kiln & Loom. `theme.config.ts` holds the store's name and tagline, the logo, the browser tab icon, the two fonts and the seven colors the pages use. The home page has no content of its own to maintain: its banner, category pictures and sellers come from the catalog. Each color is a Tailwind color of the same name (`bg-accent`, `text-muted`), so a change there applies to every page. To add a language, add its JSON file to `messages/` and its code to `locales` in `lib/i18n.ts`.

## Scripts

| Command | Does |
|---------|------|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build; it needs no marketplace, pages are rendered on request |
| `npm start` | Serves the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Route types, then `tsc --noEmit` |
| `npm test` | Unit tests, with the Node.js test runner |

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkreezalid%2Fmarketplace-web-template&project-name=marketplace-web-template&repository-name=marketplace-web-template&env=KREEZALID_MARKETPLACE_URL&envDescription=Base%20URL%20of%20your%20Kreezalid%20marketplace%2C%20such%20as%20https%3A%2F%2Facme.mykreezalid.com&envLink=https%3A%2F%2Fgithub.com%2Fkreezalid%2Fmarketplace-web-template%23environment-variables)

The button copies this repository to your GitHub account and deploys it on Vercel. It asks for `KREEZALID_MARKETPLACE_URL` only; add the storefront key and the server secret in the project's settings when you need members. `SITE_URL` can stay empty: Vercel's production domain is used.

Anywhere else, use the Docker image. It holds a standalone Next.js server, and reads the marketplace and the keys when it starts, so one image serves any marketplace:

```sh
docker build -t marketplace-web-template .
docker run -p 3000:3000 \
  -e KREEZALID_MARKETPLACE_URL=https://acme.mykreezalid.com \
  -e SITE_URL=https://shop.example.com \
  -e KREEZALID_STOREFRONT_KEY=sfk_... \
  -e KREEZALID_SERVER_SECRET=sfs_... \
  -e VISITOR_IP_HEADER=x-real-ip \
  marketplace-web-template
```

## Documentation

- [Build a headless storefront](https://developers.kreezalid.com/guides/headless-storefront/): how the template uses the Front API, step by step
- [Front API reference](https://developers.kreezalid.com/apis/front-api/)
- [`@kreezalid/sdk`](https://github.com/kreezalid/kreezalid-sdk-js), the TypeScript client the template calls the API with

## Contributing

Issues and pull requests are welcome. The template is developed in Kreezalid's main repository and mirrored here, so a pull request is carried over by the team rather than merged on GitHub. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
