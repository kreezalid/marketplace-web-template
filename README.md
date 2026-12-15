# Kreezalid marketplace web template

Next.js storefront for multi-vendor marketplaces running on Kreezalid. Server-rendered TypeScript on the App Router, talking to the Kreezalid Front API through `@kreezalid/sdk`. Fork it, set two environment variables, deploy it on Vercel or as a Docker image.

> **Status: in preparation.** The template's code is not published yet, and some of the Front API endpoints it relies on are still being built: the public catalog (`GET /catalog/listings`), the token refresh (`POST /auth/refresh`) and the checkout calls (`POST /carts/{url_key}/checkout`, then `/checkout/confirm`). This README describes the template as it will ship. For what the Front API serves today, see the [Front API reference](https://developers.kreezalid.com/apis/front-api/).

## Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js, App Router, React Server Components |
| Language | TypeScript, strict mode |
| Styling | Tailwind CSS |
| API client | [`@kreezalid/sdk`](https://github.com/kreezalid/kreezalid-sdk-js), Front API namespace |
| Payments | Stripe.js and Stripe Elements |
| i18n | English, French, German, Spanish |
| Runtime | Node.js 20 or later |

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
KREEZALID_STOREFRONT_KEY=sfk_...
```

`http://localhost:3000` now renders the categories and latest listings of the marketplace. A 7-day trial marketplace works as a backend.

## Environment variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `KREEZALID_MARKETPLACE_URL` | yes | Base URL of the marketplace. The Front API is served under `/front_api/v1`. |
| `KREEZALID_STOREFRONT_KEY` | yes | Storefront key of the marketplace, sent in the `X-Storefront-Key` header of every call. Generated in the back office under Settings → API → Front API, once Kreezalid has opened the marketplace's Front API to external fronts. It is not a secret; on a marketplace on the Build plan, it also opens the Front API while the storefront stays closed to the public. |
| `KREEZALID_SERVER_SECRET` | yes in production | Server secret of the marketplace (`sfs_…`), generated under Settings → API → Front API and shown once. The server sends it with each visitor's IP address (`X-Storefront-Secret`, `X-Storefront-Visitor-IP`), so that every visitor has their own rate limits and failed sign-ins. Without it, all visitors share the limits of the server's address. Keep it on the server: it is never sent to the browser. |
| `SESSION_SECRET` | yes in production | Signs the session cookie. 32 random bytes or more. |

The Stripe publishable key is not configured here: the checkout endpoint returns the one of the marketplace.

## Architecture

```
Browser ──► Next.js server ──► Kreezalid Front API ──► Kreezalid platform
  │          (RSC, route handlers)                     (orders, fees, emails,
  │                                                     webhooks, Stripe Connect)
  └── Stripe.js (card form, 3-D Secure)
```

- **Catalog.** Pages are rendered on the server from the public catalog endpoints (`GET /catalog/listings`, `GET /catalog/listings/{id}`), with no token and no admin key. Search, filters and facets use the marketplace's own search engine, so results match the hosted storefront.
- **Auth.** Login and sign-up go through route handlers. The access token and the single-use refresh token (`POST /auth/refresh`) live in an `httpOnly`, `SameSite=Lax` cookie and are never exposed to client-side JavaScript. An expired access token is refreshed once, then the user is sent back to login.
- **Cart.** A guest cart is created on first add and attached to the account at login.
- **Checkout.** `POST /carts/{url_key}/checkout` returns a SetupIntent secret; Stripe Elements collects the card; `POST /carts/{url_key}/checkout/confirm` places the orders or answers `requires_action`, and Stripe.js runs 3-D Secure on the page. Free orders are placed without a payment step.
- **Money.** Amounts, fees, captures and refunds are computed by the platform. The template renders what the API returns and never computes a price.
- **SEO.** Metadata, `sitemap.xml`, canonical URLs and `hreflang` per locale; every catalog page is readable with JavaScript disabled.

Scope at launch: catalog, buyer account, cart, shipping, Stripe Connect payments with custom accounts, order history. Not covered yet: buyer–seller messaging, seller space, Stripe Standard and the other payment connectors, bookings.

## Project layout

```
app/[locale]/          routes: catalog, listing, seller, cart, checkout, account
app/api/               route handlers: auth, cart, checkout
lib/kreezalid.ts       SDK client, one per request, token read from the cookie
lib/session.ts         cookie encryption and token refresh
messages/              UI strings, one JSON file per locale
theme.config.ts        colors, logo, fonts
```

## Scripts

| Command | Does |
|---------|------|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build |
| `npm start` | Serves the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests |

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/kreezalid/marketplace-web-template&env=KREEZALID_MARKETPLACE_URL,KREEZALID_STOREFRONT_KEY,KREEZALID_SERVER_SECRET,SESSION_SECRET)

Anywhere else, use the Docker image (Next.js standalone output):

```sh
docker build -t marketplace-web-template .
docker run -p 3000:3000 \
  -e KREEZALID_MARKETPLACE_URL=https://acme.mykreezalid.com \
  -e KREEZALID_STOREFRONT_KEY=sfk_... \
  -e KREEZALID_SERVER_SECRET=sfs_... \
  -e SESSION_SECRET="$(openssl rand -hex 32)" \
  marketplace-web-template
```

## Documentation

- [Front API reference](https://developers.kreezalid.com/apis/front-api/)
- [Build a headless storefront](https://developers.kreezalid.com/guides/headless-storefront/)

## Contributing

Issues and pull requests are welcome. The template is developed in Kreezalid's main repository and mirrored here: the team carries a merged pull request over, with you as its author.

## License

MIT. See [LICENSE](LICENSE).
