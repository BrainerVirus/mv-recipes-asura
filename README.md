# MangaVerse Asura-family recipes

Signed MangaVerse recipe registry for the Asura-family sources. The one provider
in this family is **Asura Scans** (`asurascans.com`).

- Registry: <https://brainervirus.github.io/mv-recipes-asura/index.json>
- Provider: `asurascans` v1.1.0 (`minHostVersion` `0.2.2`) — [`recipes/asurascans.recipe.json`](recipes/asurascans.recipe.json)
- Publisher fingerprint: `vhzO V3tC NqpT 6kx9 teYA _A` (`publisherId` `brainervirus`, key `asura-key-1`)
- Domains: `asurascans.com`, `api.asurascans.com`, `cdn.asurascans.com`
- Languages: `en` · Content flags: `nsfw: false`, `suggestive: false`, `violence: true`
- Operations (all GET): `search`, `browseLatest`, `browsePopular`, `detail`, `chapters`, `pages`
- Platform support: **Web (official gateway) + Desktop** (desktop fetches directly with no account required; web routes through the shared Cloudflare Worker gateway — verified 200 for API and `cdn.asurascans.com` images in the 2026-12-20 live egress spike)

Verify the checked-in signed bundle and registry locally with
`node scripts/sign.mjs --verify` (after `npm ci --ignore-scripts`). Compare the
fingerprint with the publisher through a separate channel before confirming an
install in the app.

## Recipe notes and upstream limits

- **JSON API host.** The recipe reads the JSON API from
  `https://api.asurascans.com/api/...`. The same-origin `https://asurascans.com/api/series/{slug}`
  and `/chapters` endpoints only answer for the deploy-token-suffixed slug
  (`solo-farming-in-the-tower-a2cee785`); the `api.` host accepts the bare slug.
  `mangaId` is therefore the bare `slug` (no token stored): search, browse,
  detail and chapters all pass it through unchanged.
- **Deploy token in HTML URLs.** Series and chapter pages on `asurascans.com`
  redirect `/comics/{bare-slug}[/chapter/{n}]` to `/comics/{slug}-{token}/...`.
  The `pages` operation requests the bare-slug chapter URL; the transport follows
  the same-origin redirect and the response is served on `asurascans.com`.
- **Chapter titles.** Upstream chapter rows often omit `title` (for example
  `damn-reincarnation`). The v2 grammar has no per-item fallback and `title` is a
  required chapter field, so `title` maps to the chapter number (`"105"`), `index`
  to the numeric `number`, and `releaseId` to the chapter row `id`. Upstream
  chapter titles are not surfaced.
- **Pages.** `pages` reads the chapter's JSON API endpoint
  (`https://api.asurascans.com/api/series/{mangaId}/chapters/{chapterId}`),
  mapping `json.data.chapter.pages[]` (`url` → `imageUrl`) directly instead of
  scraping HTML behind a Cloudflare challenge.
- **Detail shape.** `detail` lists both `json.series` and `json.data.series` in
  `items`, which requires MangaVerse `0.2.2` or newer (`minHostVersion: "0.2.2"`).
- **Tile-scrambled chapters.** Some chapters carry a `tiles[]` (4×5) manifest in
  the props JSON instead of plain pages. The recipe does not reassemble tiles; it
  returns the image URLs as rendered. Reassembly is a reader capability follow-up.
- **Premium / early-access chapters.** Surfaced as normal chapters (`is_premium`
  is not mapped). A locked chapter page may render no page images, in which case
  `pages` fails `extensions.recipe.parse.missing`. No clearance, cookies or
  bypass is bundled or attempted.
- **Headers.** Chapter HTML is behind Cloudflare; requests without a browser-like
  `Accept` header receive a challenge page. The recipe sets
  `accept: text/html,application/xhtml+xml` on `pages` and
  `accept: application/json` on the API operations, and relies on the app
  transport's browser-like `User-Agent`. No `contextHeaders` are declared.
- **Empty search.** `GET /api/search?q=` with no matches returns `data: null`; the
  recipe yields an empty result list with `hasMore: false`.
- **Language.** The source is English only (`languages: ["en"]`); operations
  declare no language query plan.

## Publish

1. Fork or copy the template, rename it and use `main`. In `family.json` set
   `name`, stable unique registry, publisher and key IDs, and the exact public
   HTTPS Pages `baseUrl` including the trailing slash.
2. Replace `recipes/html-fixture.recipe.json` with SDK v1/v2 JSON recipes.
   Use unique provider IDs and simple filenames. Remove `signed/fixture-html.json`
   when dropping the fixture. Remove old bundles when removing providers.
   Increase the family-wide `revision` on each changed release, including reverts;
   clients reject rollback and conflicting digests at the same revision.
3. [Generate keys and set the Actions secret](keys/README.md). Commit the public key.
4. With Node 24, run `npm ci --ignore-scripts` and `node scripts/validate.mjs`.
   Pull requests validate without secrets. Enable **Settings → Pages → GitHub Actions**,
   protect main, then merge or run the workflow on main. It signs, verifies and
   uploads a Pages artifact. The deployed `index.json` is authoritative; CI leaves
   the checked-in example unchanged.
5. Check the deployed registry and publish its fingerprint independently. Share
   the Pages URL. Users can choose **Add to web app** or **Add to desktop app**,
   compare fingerprints and review permissions before confirming. To import the
   family in a registry-capable client, use the absolute Pages `index.json` URL.
   App versions without link support can import a `signed/<id>.json` URL manually.

## Wire format

`registry-import.ts` reads `name`, `registryUrl`, `publisherKeys`, and `entries`.
Each entry has `name`, `manifestUrl` and a v2 descriptor. `manifestUrl` equals
`artifactLocator` and serves the raw recipe. For individual installs,
`recipe-install.ts` accepts `{descriptor, recipe, publisherKeys}`. The app derives
the provider manifest itself. `installUrl` (bundle), `fingerprint` (full) and
`displayFingerprint` (grouped, also used for `fp`) are Pages conventions outside
the signed descriptor. The links assume client route support. A same-site
fingerprint alone cannot establish publisher identity.

`scripts/sdk.mjs` is a generated ESM snapshot from MangaVerse
`01bec9c78444` (esbuild 0.28.2, Node platform,
external `zod` and `tldts`). It includes the SDK recipe schema and canonical
SHA-256 digest, plus descriptor parsing, agreement, signing bytes and fingerprint
helpers from `registry-signatures.ts`. Verify the checked-in example with
`node scripts/sign.mjs --verify`. CI runs `node scripts/sign.mjs` with the secret
before verifying. Verification checks the local public key, signatures, recipe
digests, bundles and index; device trust and revocation remain client decisions.

## Source policy

The 2026-12-20 policy guidance calls for declaring clearance needs where supported,
GET-only web access for approved sources, and user-assisted desktop clearance once
per domain. The checked-out `docs/overhaul/05-providers.md` excludes circumvention
and spoofing. The current strict schema has no generic clearance field. Premium
chapters are not bypassed; requirements are documented here until a clearance
field is supported. Never distribute cookies, credentials or bypass code. Signing
does not grant web approval.
