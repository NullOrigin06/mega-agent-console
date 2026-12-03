import json, hashlib
from pathlib import Path
root=Path('docs/lock-match');raw=Path('src/components/auth/review/.qa/lock');m=json.loads((root/'metrics.json').read_text());c={r['file']:r for r in json.loads((raw/'captures.json').read_text())}
notes={
 'allSceneStates': 'Approved PNGs have a bright one-pixel perimeter at x=0, x=width-1, y=0 and y=height-1 that is absent in console captures. Its origin remains unresolved. Smaller SVG grid/dimension differences include prototype rounding to one decimal vs full-precision console paths. No perimeter or other pixels are masked. This is an unresolved mismatch, not an approved exception.',
 'signup': 'Password hint and empty gauge say 8 characters in console vs 10 in prototype, preserving the existing real-form policy/validation. The console lacks the prototype drawer-extra wrapper (12px gap); at 1366x768 its children inherit the form 10px gap and change layout. The extra confirm-field dimension on the right is missing.',
 'reset': 'Console says your account because the URL token does not expose a trusted account identity; the mockup says engineer@example.test. Hint/gauge use the existing 8-character policy vs 10 in the prototype. These content differences are measured, not excluded.',
 'revoked': 'Prototype body contains support@example.test and MES-AUTH-403 in bold; console now renders these strings too, but residual note/body layout pixels still differ. Root cause of the residual plate MAE is unresolved.',
 'rate-limited': 'The prototype browser repairs invalid nested paragraph/div markup around its draining timer; the React console uses valid block markup. The attempted spacing match still leaves layout differences in the HOLD note and downstream fields. Not an authorized deviation.',
 'session-expired': 'Plate pixels match; the exterior SESSION ENDED triangle/label are still absent in the console SVG layer.',
 'signed-out': 'Plate pixels match; the exterior SESSION ENDED triangle/label are still absent in the console SVG layer.',
 'auth-failed': 'Console error is placed in the actual form with invalid field styling, but missing exterior red bracket/arrows/CHECK EMAIL OR PASSWORD label and residual form-alert typography differ from the prototype.',
 'authenticating': 'Plotter path and Signing in label are present. Disabled submit styling differs from prototype aria-disabled-only busy styling; this accounts for residual button/plate pixels.',
 'verify-sent': 'Plate pixels match; the AWAITING EMAIL exterior label extends over the hatch and differs in exact placement/rasterization.',
 'success': 'The real console uses CSS animation duration 1.1s and a live workspace underlay; prototype uses a coordinated GSAP 950ms light-led dissolve with its demo Command Center. Review freezes iris u=.3 and CSS time .30s, which are not equivalent timelines. Stamp, scale, opacity and underlying workspace pixels differ. Not an approved exception.',
 'success-late': 'Same transition mismatch as success at iris u=.75/CSS .75s, with large differences from the live console workspace vs the prototype demo beneath it.',
 'command': 'Actual console navigation, header, engineering modules, jobs/charts, badges and account controls differ throughout the frame from the prototype demo Command Center. Offline mock fixture data (including MOCK API status) are visible. No attempt was made to replace working workspace functionality with the static demo.',
 'rotate-key': 'Actual Radix dialog (480px), workspace backdrop, key content/copy controls differ from the prototype native dialog (520px) and demo underlay. Generated key strings are offline fixtures and are NOT excluded from metrics.',
 'rotate-key-confirm': 'Actual Radix password-confirmation dialog, text, controls, autofocus and workspace underlay differ from the approved native-dialog mockup. Focus is blurred consistently before capture; no caret exclusion is needed.'
}
m['remainingDifferences']=notes;m['gatePassed']=False;m['authorizedDesignDeviations']=[]
m['validation']={'typecheck':'tsc -b passed via production build','lint':'passed with 5 existing warnings','vitest':'342 tests, 43 files passed','productionBuild':'passed with env files disabled; production key guard passed','browser':'mobile signup/back; context loss/restore; reduced motion zero WebGL contexts passed','server':'stopped; no listener on port 5390','git':'index.lock Permission denied; all changes uncommitted'}
m['stateSummary']={}
for state in dict.fromkeys(r['state'] for r in m['rows']):
 rows=[r for r in m['rows'] if r['state']==state];m['stateSummary'][state]={'maeMin':min(r['mae'] for r in rows),'maeMax':max(r['mae'] for r in rows),'ssimMin':min(r['ssim'] for r in rows),'ssimMax':max(r['ssim'] for r in rows)}
for r in m['rows']:
 file=r['size']+'-'+r['state']+'.png';r['plateBounds']=c[file]['plate'];r['consoleSha256']=hashlib.sha256((raw/file).read_bytes()).hexdigest();ref=Path('C:/Users/PARTH/source/repos/mega-auth-prototype/mockups')/('desktop-1440x900' if r['size']=='1440x900' else r['size'])/(r['state']+'.png');r['approvedSha256']=hashlib.sha256(ref.read_bytes()).hexdigest()
 if r['sideBySide']:r['sideBySideBytes']=(root/r['sideBySide']).stat().st_size;assert r['sideBySideBytes']<400000
assert len(m['rows'])==37
assert len([r for r in m['rows'] if r['state']=='signin'])==5
assert {p.name for p in root.glob('*.png')}=={r['sideBySide'] for r in m['rows'] if r['sideBySide']}
(root/'metrics.json').write_text(json.dumps(m,indent=2),encoding='utf-8')
print('Verified 37 metrics, exact sheet selection, five signin sheets, all PNGs below 400000 bytes; max',max(p.stat().st_size for p in root.glob('*.png')))
