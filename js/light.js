/* Soft blue light: an original blurred gradient that drifts slowly behind the whole page.
   Deep navy and azure behind the hero and footer, pale ice behind the reading sections; the change follows the page as it scrolls.
   It is a blur, so it is drawn tiny and scaled up: almost free, even on slow phones. The film grain is a small tile in CSS that jumps about, so it shimmers like film. */
(() => {
  'use strict';
  const c = document.getElementById('light'); if (!c) return;
  const gl = c.getContext('webgl', {alpha: false, antialias: false, powerPreference: 'low-power'}); if (!gl) return;
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 r,m,e;uniform float t,s;
vec3 deep(float h){
  vec3 c=mix(vec3(.085,.115,.265),vec3(.12,.24,.50),smoothstep(.0,.26,h));
  c=mix(c,vec3(.16,.55,.94),smoothstep(.2,.55,h));
  c=mix(c,vec3(.46,.79,1.),smoothstep(.5,.78,h));
  return mix(c,vec3(.80,.93,1.),smoothstep(.74,1.05,h));
}
vec3 pale(float h){
  vec3 c=mix(vec3(.60,.82,1.),vec3(.76,.90,1.),smoothstep(.05,.42,h));
  return mix(c,vec3(.94,.98,1.),smoothstep(.38,.85,h));
}
void main(){
  vec2 u=gl_FragCoord.xy/r;float y=1.-u.y,asp=r.x/r.y;
  vec2 p=(u-.5)*vec2(min(asp,1.35),1.)+m*.07;
  float yy=p.y-s*.32;
  /* long soft bands leaning from bottom left to top right, like light through moving water */
  vec2 q=vec2(p.x*.86+yy*.42,yy*.92-p.x*.52);
  float T=t*.17;
  q+=vec2(sin(T*.7),cos(T*.55))*.09;
  q.x+=.24*sin(q.y*3.1+T*1.2+.7);q.y+=.20*sin(q.x*3.4-T+1.9);
  q.x+=.09*sin(q.y*5.6-T*1.3+3.);q.y+=.07*sin(q.x*6.1+T*.9);
  float h=.5+.34*sin(q.y*6.2+1.2*sin(q.x*2.3+T*.7)+T*.6)+.22*sin(q.x*4.3-q.y*1.6-T*.8+.6);
  /* keep the headline on deep blue; let the light rise under the phones */
  float top=y+s;
  float wide=step(1.,asp);
  vec2 k=(vec2(u.x-.5,top-mix(.44,.38,wide)))/vec2(mix(.95,.44,wide),mix(.47,.37,wide));
  float d=dot(k,k),hold=exp(-d*.95);
  float hd=h*.92-hold*.34-.10*smoothstep(.14,.0,top)+.34*smoothstep(.72,1.05,top);
  /* soften bright light behind the white text, without flattening it */
  float calm=.385*(1.-exp(-max(hd,0.)/.26));
  hd=mix(hd,min(hd,calm),smoothstep(.10,.52,hold));
  float foot=smoothstep(e.y-.16,e.y,y);
  hd=mix(hd,h*.42,foot);
  float lit=smoothstep(e.x-.42,e.x+.02,y)*(1.-foot);
  gl_FragColor=vec4(mix(deep(hd),pale(h),lit),1.);
}`;
  const sh = (k, src) => { const o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), uR = U('r'), uT = U('t'), uS = U('s'), uM = U('m'), uE = U('e');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, hero = document.querySelector('.hero'), foot = document.querySelector('footer');
  let raf = 0, last = 0, clock = 12, was = scrollY, push = 0, mx = 0, my = 0, tx = 0, ty = 0, H = 1, a = 1e6, b = 1e6;
  /* the page colour follows the light at the bottom edge, so nothing pale shows under the address bar */
  let tone = '';
  const under = y => { const b1 = (a - y) / H, b2 = (b - y) / H, st = (p, q, v) => { v = Math.max(0, Math.min(1, (v - p) / (q - p))); return v * v * (3 - 2 * v); }, ft = st(b2 - .16, b2, 1), lit = st(b1 - .42, b1 + .02, 1) * (1 - ft), mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k), q8 = v => Math.round(v * 10) / 10;
    const col = 'rgb(' + mix(mix([42, 126, 224], [26, 44, 98], q8(ft)), [206, 232, 255], q8(lit)).map(Math.round) + ')'; if (col !== tone) { tone = col; document.documentElement.style.backgroundColor = col; } };
  const draw = () => { const y = scrollY; gl.uniform1f(uT, clock); gl.uniform1f(uS, y / H); gl.uniform2f(uM, mx, my); gl.uniform2f(uE, (a - y) / H, (b - y) / H); gl.drawArrays(gl.TRIANGLES, 0, 3); if (hero && foot) under(y); };
  const size = () => { const W = c.clientWidth; H = c.clientHeight || 1; const top = el => el.getBoundingClientRect().top + scrollY; if (hero) a = top(hero) + hero.offsetHeight; if (foot) b = top(foot);
    const k = 300 / Math.max(W, H), w = Math.max(2, W * k | 0), h = Math.max(2, H * k | 0); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(uR, w, h); } draw(); };
  const tick = now => { raf = 0; if (document.hidden) return; raf = requestAnimationFrame(tick); const e = Math.min(now - last, 100) / 1000; last = now; const v = Math.min(3, Math.abs(scrollY - was) / Math.max(e, .008) / 900); was = scrollY; push += (v - push) * Math.min(1, e * 4); clock += e * (1 + push * 1.6); /* scrolling stirs the light */ const k = Math.min(1, e * 2.5); mx += (tx - mx) * k; my += (ty - my) * k; draw(); };
  const go = () => { if (!still && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  size(); c.classList.add('on'); addEventListener('resize', size); new ResizeObserver(size).observe(document.body);
  if (still) addEventListener('scroll', draw, {passive: true});
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; }, {passive: true});
  c.addEventListener('webglcontextlost', () => c.classList.remove('on'));
  document.addEventListener('visibilitychange', go); go();
})();
