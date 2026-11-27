
export default {
  bootstrap: () => import('./main.server.mjs').then(m => m.default),
  baseHref: '/',
  criticalCssPlans: [[1,"/styles-BDNDUZBE.css",1473,["*","*:before","*:after","body","button","input"],[["@media(prefers-reduced-motion:reduce){"]],[[37,":root","{color-scheme:dark;--bg:#0a0d11;--bg-deep:#080b0e;--panel:#11161d;--panel-2:#0d1218;--line:#1e2933;--line-strong:#2b3a47;--text:#dbe5ed;--muted:#8d9aa7;--dim:#75828f;--accent:#3fe0c0;--blue:#7aa2ff;--amber:#ffb454;--danger:#ff6b6b;--font-mono:\"JetBrains Mono\", \"Cascadia Mono\", \"SFMono-Regular\", Consolas, \"Liberation Mono\", Menlo, monospace;font-family:var(--font-mono);font-size:14px;line-height:1.5;font-variant-ligatures:none;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}",[0],["var(--font-mono)"]],[5,[1,2,3],"{box-sizing:border-box}",[0,0,0]],[5,["html",4],"{min-height:100%}",[0,0]],[5,4,"{margin:0;min-height:100dvh;background-color:var(--bg);background-image:radial-gradient(1200px 600px at 50% -10%,rgba(63,224,192,.05),transparent 60%),linear-gradient(rgba(255,255,255,.018) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.018) 1px,transparent 1px);background-size:100% 100%,32px 32px,32px 32px;color:var(--text)}",[0]],[5,[5,6],"{font:inherit}",[3,3]],[5,".sr-only","{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}",[1]],[21,[1,2,3],"{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}",[0,0,0],0]]]],
  locale: undefined,
  routes: [
  {
    "renderMode": 1,
    "preload": [
      "chunk-ZDJBPM7T.js"
    ],
    "route": "/"
  },
  {
    "renderMode": 1,
    "redirectTo": "/",
    "relativeRedirect": true,
    "route": "/**"
  }
],
  entryPointToBrowserMapping: undefined,
  assets: {
    'index.csr.html': {size: 2223, hash: '8c83a0ad1366c44c', text: () => import('./assets-chunks/index_csr_html.mjs').then(m => m.default)},
    'index.server.html': {size: 1282, hash: 'db7f3ec17ff8e100', text: () => import('./assets-chunks/index_server_html.mjs').then(m => m.default)}
  },
};
