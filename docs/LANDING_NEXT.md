# Public landing page: "One Continuous Sheet"

The default public landing page is a static bundle in `public/landing-next/` (served at `/landing-next/`). Signed-out visitors to `/` are redirected there by `src/utils/landing.ts` (`LANDING_PATH`). The previous page is unchanged at `/welcome.html`.

## What it is
A single-canvas WebGL scroll story (three.js): metal tube-sheet wall, dive through the bore, assembled and exploded exchanger, morph into the general-arrangement drawing, title block, APPROVED stamp, and an iris that opens onto "Welcome back / Sign in". Everything is labelled "Illustrative".

## Contracts with the app
- Every Sign in link goes to `/?signin=1` (`SIGN_IN_PARAM`); the page never collects credentials.
- It loads the 3D model from `/models/hx-bem-2pass.glb` (already in `public/models/`).
- Returning visitors (localStorage key `mega:seen-landing`) get a compact "Welcome back" view with a "Watch the story" link.

## Query flags
- `?story=full` shows the full story even for returning visitors.
- `?motion=full` ignores the OS reduce-motion setting (review aid only). By default the page honours the OS setting and shows a static composition.
- `?review=1` shows a CPU timing readout (review aid only).

## Where the source is
The source is NOT in this repository. It lives in the separate local project `mega-landing-next` (folder `slice/`, with the director's bible, briefs and spikes). This folder is the built output:

```
cd mega-landing-next
npx vite build --config slice/vite.config.build.js     # writes dist-landing/
# then copy dist-landing/* into public/landing-next/ here
```

## Roll back
Set `LANDING_PATH` in `src/utils/landing.ts` back to `"/welcome.html"`.

## Known open items (not blockers for this release)
Real-hardware frame pacing and Safari/Firefox are untested; the serif headline uses a Georgia fallback until a licensed font file is added; copy awaits Mega EPC approval; the tube fly-through and the module gallery are not built yet.
