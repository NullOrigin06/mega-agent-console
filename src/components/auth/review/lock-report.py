import json,hashlib
from datetime import datetime,timezone
from pathlib import Path
root=Path('docs/lock-match');raw=Path('src/components/auth/review/.qa/lock')
m=json.loads((root/'metrics.json').read_text());transition=json.loads((root/'transition-metrics.json').read_text());captures={r['file']:r for r in json.loads((raw/'captures.json').read_text())}
m['productionTransition']=transition
m['generatedAt']=datetime.now(timezone.utc).isoformat()
m['gatePassed']=False
m['validation']={
 'typecheck':'npx tsc -b passed',
 'lint':'0 errors, 6 warnings',
 'vitest':'356 tests / 45 files passed',
 'landing':'30 tests passed; geometry verifier passed; hardware browser check passed (47 repeated scroll frames, calm hashes, context recovery, switch, native activation and fallbacks); corrected stale calm-pointer expectation to retain the existing cursor glow',
 'productionBuild':'AUTH_RELEASE_NO_ENV=1 VITE_API_MODE=real npm run build passed; production key guard passed; landing built and copied with scripts/build-landing-handoff.mjs',
 'journey':'Unchanged node journey.mjs --base http://127.0.0.1:5400: 70 pass / 1 fail (verify health: checker blocks verification POST). Offline network-fixtured unchanged assertions: 71 pass / 0 fail. No backend writes.',
 'transition':'5/5 common-matte auth-overlay samples below MAE 1.5; unmasked whole-frame rows and PNGs retained.'}

m['authorizedDeviations']=[{'candidate':s,'status':'pending owner decision'} for s in ['rotate-key dialog uses the real in-app modal','command uses the real Command Center beneath the transition','8-character guidance preserves backend minimum instead of prototype 10','reset account placeholder uses your account instead of a fixture identity','restricted account directs users to their workspace administrator instead of support@example.test']]
m['remainingDifferences']={
 'success':'Fixed the opaque auth-stage background that blocked the real workspace; removed opacity CSS lag during opening. All five auth-overlay comparisons pass MAE <1.5. Only the underlying full-viewport workspace layer is excluded using common-matte captures; no overlay pixels are excluded. Whole-frame comparisons and isolated-layer side-by-sides are retained. See productionTransition.method and wholeFrameRows.',
 'fixtureCoverage':'37 static fixture captures are distinct from the production bundle transition and browser journeys. State fixtures still rewrite screen/API values; no scene or transition formulas are rewritten.',
 'layouts':'Revoked and HOLD layouts, mobile success, rotate dialogs and command remain above the MAE 1.5 gate. Other rows retain smaller rasterization/annotation/perimeter differences. These are unresolved, not approved.',
 'landing':'Direct source repair applied: BFCache reconnect/refresh; mode/context invalidation; 60s refresh; 90s activation freshness limit; skipped paths clear storage. Native navigation does no capture. Bundle rebuilt and replaced.',
 'commits':'No commits requested or created; pre-existing uncommitted changes retained.'}
for r in m['rows']:
 file=r['size']+'-'+r['state']+'.png';r['plateBounds']=captures[file]['plate'];r['consoleSha256']=hashlib.sha256((raw/file).read_bytes()).hexdigest()
 ref=Path('C:/Users/PARTH/source/repos/mega-auth-prototype/mockups')/('desktop-1440x900' if r['size']=='1440x900' else r['size'])/(r['state']+'.png');r['approvedSha256']=hashlib.sha256(ref.read_bytes()).hexdigest()
for r in transition['rows']+transition['wholeFrameRows']:
 t=r['normalizedTime'];d=Path('src/components/auth/review/.qa/transition');r['consoleSha256']=hashlib.sha256((d/f"console-{'overlay-' if r['layer']=='overlay' else ''}{t}.png").read_bytes()).hexdigest();r['approvedSha256']=hashlib.sha256((d/f"reference-{'overlay-' if r['layer']=='overlay' else ''}{t}.png").read_bytes()).hexdigest()
refs={r['sideBySide'] for r in m['rows']+transition['rows']+transition['wholeFrameRows'] if r.get('sideBySide')}
for r in m['rows']+transition['rows']+transition['wholeFrameRows']:
 if r.get('sideBySide'):
  p=root/r['sideBySide'];r['sideBySideBytes']=p.stat().st_size;r['sideBySideSha256']=hashlib.sha256(p.read_bytes()).hexdigest();assert p.stat().st_size<400000,(p,p.stat().st_size)
assert len(m['rows'])==37
assert len(transition['rows'])==5
assert refs.issubset({p.name for p in root.glob('*.png')})
(root/'metrics.json').write_text(json.dumps(m,indent=2)+'\n');(root/'transition-metrics.json').write_text(json.dumps(transition,indent=2)+'\n')
print('Verified 37 fixture rows, 5 production transition rows,',len(refs),'referenced PNGs; all below 400KB; gatePassed=false')
