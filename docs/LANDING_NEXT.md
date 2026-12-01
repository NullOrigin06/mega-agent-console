# Public landing page: "One Continuous Sheet"

This is the only public landing page. It is a static bundle in `public/landing-next/` (served at `/landing-next/`). Signed-out visitors to `/` are redirected there by `src/utils/landing.ts` (`LANDING_PATH`), and the login screen's "Back to home" link points to it too. The redirect does NOT happen for signed-in users, for `/?signin=...` links (they open the login screen), for password-reset and email-verification links, or when `VITE_LANDING=off` is set; expect the auth screen on those URLs.

The earlier landing pages (the dark scroll page at `/welcome.html` and the unreleased light editorial page) were removed. Old URLs redirect here: `/welcome.html`, `/welcome` and `/landing.html` (see `vercel.json` for Vercel and `public/_redirects` for Cloudflare Pages; keep them in sync, and delete `vercel.json` at the Cloudflare cutover described in `DEPLOYMENT.md`).

## What it is
A single-canvas WebGL scroll story (three.js): metal tube-sheet wall, dive through the bore, assembled and exploded exchanger, morph into the general-arrangement drawing, title block, APPROVED stamp, and an iris that opens onto "Welcome back / Sign in". Everything is labelled "Illustrative".

## Contracts with the app
- Every Sign in link goes to `/?signin=1` (`SIGN_IN_PARAM`); the page never collects credentials.
- It loads the 3D model from `/models/hx-bem-2pass.glb` (in `public/models/`).
- Everyone gets the animated story by default, returning visitors included. The only stored preference is `mega:landing-view` (`still` or `story`), set by the "Still version" / "Animated story" button in the masthead.

## Motion and fallbacks
- Default: the full animated story.
- If the OS asks for reduced motion: the story still runs, but in a **calm** mode driven only by the visitor's own scrolling (no idle sweep, no timed opening, no pointer effects, no scroll easing, no trailing effects).
- The static "still" page is shown only when the visitor chooses it (masthead button, or `?view=still`) or when it is unavoidable: no WebGL2, a software renderer, a data-saver setting, graphics-context loss or a load error.

## Query flags
- `?view=still` / `?view=story` force a view (overrides the saved preference).
- `?motion=full` forces full motion even when the OS asks for reduced motion; `?motion=calm` forces calm motion.
- `?review=1` shows a CPU timing readout (review aid only).

## Where the source is
The source is NOT in this repository. It lives in the separate local project `mega-landing-next` (folder `slice/`, with the director's bible, briefs and spikes). This folder is the built output:

```
cd mega-landing-next
npx vite build --config slice/vite.config.build.js     # writes dist-landing/
# then copy dist-landing/* into public/landing-next/ here
```

## Getting the removed pages back
**Dark page (`public/welcome.html` plus its scripts and fonts in `public/welcome/`):** in git history. Restore both the HTML and the folder from the parent of the commit that removed them:

```
git log --diff-filter=D --oneline -- public/welcome.html      # find the removing commit
git checkout <parent-of-that-commit> -- public/welcome.html public/welcome
```

**Light editorial page (`public/landing.html` plus `public/landing/`):** it was never committed, so git cannot restore it. The only copy is the archive outside the repo at `C:\Users\PARTH\source\repos\_archive\landing-previous-2026-12-01\` (`landing.html`, `landing/`). That archive also holds a convenience copy of the dark page and the author's one-line local `landing.ts` edit as a patch.

## Known open items
Real-hardware frame pacing and Safari/Firefox are untested; the serif headline uses a Georgia fallback until a licensed font file is added; copy awaits Mega EPC approval; the tube fly-through and the module gallery are not built yet.
