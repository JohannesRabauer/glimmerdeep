// Glimmerdeep – light for the painted scenes: the title, the intro and the films get the same kind of light as the game (look.js).
// A scene is painted in layers: what is far away, what stands in front, what glows, and the writing. A shader then lights the layers and puts them together.
import { stage } from './sprites.js';
import { weatherSound } from './audio.js';

const VERT = `#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 uRes; uniform float uT,uGy,uKind,uRain,uFade; uniform sampler2D tF,tB,tG,tT,tA; uniform vec4 uL[6]; uniform vec3 uC[6],uAmb; out vec4 o;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n=h21(p); return vec2(n,h21(p+n+7.1)); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
vec3 lin(vec3 c){ return c*c*(.6+.4*c); }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
`;
const LIT = HEAD + `
float body(vec2 p){ return textureLod(tF,p,1.).a*.2+textureLod(tF,p,3.).a*.35+textureLod(tF,p,4.6).a*.45; }
/** Paving seen at a slant: xy = lean of the stone, z = joint, w = tone. */
vec4 stones(vec2 g){ vec2 i=floor(g),f=fract(g); float a=9.,b=9.; vec2 v=vec2(0),id=vec2(0); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=vec2(x,y),q=c+.5+(h22(i+c)-.5)*.55-f; float d=dot(q,q); if(d<a){ b=a; a=d; v=q; id=i+c; } else if(d<b) b=d; } return vec4(v,smoothstep(.02,.2,sqrt(b)-sqrt(a)),h21(id)); }
void main(){
  vec2 q=gl_FragCoord.xy/uRes, p=vec2(q.x,1.-q.y), px=1./uRes; float asp=uRes.x/uRes.y;
  vec4 f=texture(tF,p); vec3 bk=texture(tB,p).rgb, gl=texture(tG,p).rgb; float a=f.a;
  vec3 bn=vec3(0,0,1), ba=lin(bk); float wet=0., ground=0.;
  if(uGy>0.&&p.y>uGy){ float d=(p.y-uGy)/max(.05,1.-uGy), z=1./(d*1.5+.14); ground=smoothstep(0.,.03,d);
    vec2 g=vec2((p.x-.5)*asp*z*3.4,z*5.); vec3 base=uKind>1.5?vec3(.24,.29,.40):uKind>.5?vec3(.085,.10,.05):vec3(.115,.105,.12); ba=mix(ba,max(ba,base*mix(1.,.55,d)),ground);
    if(uKind<.5){ vec4 s=stones(g*1.5); float k=clamp(1.5-z*.28,0.,1.); bn=normalize(vec3(-s.xy*vec2(.9,1.3)*k*s.z,1.)); ba*=mix(1.,(.62+.62*s.w)*(.35+.65*s.z),k)*1.35; wet=smoothstep(.42,.7,fbm(g*.55+3.))*.75+.2; bn=normalize(mix(bn,vec3(0,0,1),wet*.6)); }
    else { float n=fbm(g*vec2(2.2,1.4)); bn=normalize(vec3((vn(g*7.)-.5)*.7,(vn(g*7.+9.)-.5)*.7,1.)); ba*=.55+n*1.05; wet=uKind>1.5?.25:.05; }
  } else {
    float n=fbm(p*vec2(asp,1.)*26.), m=fbm(p*vec2(asp,1.)*26.+vec2(.35,.3)); float wall=uGy>0.?0.:1.; bn=normalize(vec3((n-m)*2.2*wall,(m-n)*2.2*wall,1.)); ba*=1.+wall*(.4*n-.2); ba=mix(ba,vec3(lum(ba)),.22*(1.-wall))*(1.+.35*(1.-wall));
    if(uGy>0.){ float hi=smoothstep(uGy*.86,uGy*.25,p.y), c=fbm(vec2(p.x*asp*1.7+uT*.012,p.y*4.6)+fbm(p*3.+uT*.01)); float k=smoothstep(.4,.78,c)*hi; ba=mix(ba*(1.-.35*k),lin(mix(bk,vec3(.42,.42,.56),.42))*(.55+.7*smoothstep(.45,.9,c)),k*.75); bn=vec3(0,0,1); }
  }
  float e=3.; vec2 gr=vec2(body(p+vec2(e,0)*px)-body(p-vec2(e,0)*px),body(p+vec2(0,e)*px)-body(p-vec2(0,e)*px));
  vec3 fc=f.rgb/max(a,.01); float l0=lum(textureLod(tF,p-px*1.5,1.).rgb), l1=lum(textureLod(tF,p+px*1.5,1.).rgb);
  vec3 fn=normalize(vec3(-gr*9.-vec2(l1-l0)*1.1,1.));
  vec3 n=normalize(mix(bn,fn,a)), alb=mix(ba,lin(fc),a);
  // what stands between here and the main light throws a shadow: long on the ground, faint in the air
  float occ=0.; vec2 to=uL[0].xy-p; float j=h21(gl_FragCoord.xy+fract(uT)*61.); for(int i=0;i<12;i++) occ+=textureLod(tF,p+to*(float(i)+j)/12.*.62,2.).a; occ/=12.;
  float sh=1.-smoothstep(.04,.6,occ)*mix(mix(.3,.72,ground),.22,a);
  float near=textureLod(tF,p-vec2(0.,10.)*px,3.).a*(1.-a)*ground; // where feet touch the ground
  vec3 li=uAmb*(1.-.5*near)*(a>.5?mix(.8,1.2,clamp(.5-n.y*.8,0.,1.)):1.), sp=vec3(0), field=textureLod(tG,p,6.).rgb;
  for(int i=0;i<6;i++){ vec3 c=uC[i]; if(c.r+c.g+c.b<.001) continue; vec2 d=(uL[i].xy-p)*vec2(asp,1.); float r=uL[i].z, k=dot(d,d)/(r*r); float at=1./(1.+k*2.6)*smoothstep(9.,2.,k);
    vec3 L=normalize(vec3(d,r*.42+.04)); float nl=clamp((dot(n,L)+.25)/1.25,0.,1.); li+=c*at*nl*(i==0?sh:1.); vec3 H=normalize(L+vec3(0,0,1)); sp+=c*at*pow(max(0.,dot(n,H)),mix(26.,60.,wet))*(a>.5?.10:.05+.4*wet)*(i==0?sh:1.); }
  li+=field*.7; float m=max(li.r,max(li.g,li.b)); li*=1./(1.+max(0.,m-.75)*.75);
  vec3 col=alb*li+sp;
  float rim=pow(clamp(length(fn.xy)*1.15,0.,1.),2.)*a; col+=alb*rim*(uC[0]*.35*clamp(dot(normalize(fn.xy+.001),normalize(to*vec2(asp,1.)+.001)),0.,1.)+vec3(.10,.13,.22));
  float own=smoothstep(.62,.95,lum(fc))*a; col=mix(col,max(col,lin(fc)*.95),own*.75);
  if(ground>0.&&a<.99){ float w=(fbm(vec2(p.x*asp*60.,p.y*150.-uT*.4))-.5)*.02*(1.+uRain); vec2 mp=vec2(p.x+w,uGy-(p.y-uGy)*.86); vec3 mir=lin(textureLod(tF,mp,3.).rgb)*.6+textureLod(tG,mp,3.5).rgb*.9; float far=smoothstep(1.,.0,(p.y-uGy)/(1.-uGy)); col+=mir*wet*(.35+.5*far)*(1.-a)*ground; }
  col+=lin(gl)*mix(.72,.24,a); o=vec4(col,1.); }`;
const FIN = HEAD + `
vec3 soft(vec2 q,float l){ vec2 e=exp2(l)*.75/uRes; return (textureLod(tA,q+e*vec2(1,1),l).rgb+textureLod(tA,q+e*vec2(-1,1),l).rgb+textureLod(tA,q+e*vec2(1,-1),l).rgb+textureLod(tA,q-e,l).rgb)*.25; }
float streaks(vec2 p,float s,float v){ p.x+=p.y*.13; p*=vec2(s,s*.055); float c=floor(p.x), r=h21(vec2(c,s)); p.y-=uT*v*(.8+.5*r)+r*9.; float k=h21(vec2(c,floor(p.y))); vec2 f=fract(p); return step(.62,k)*smoothstep(.5,.42,abs(f.x-.5)*6.)*smoothstep(0.,.75,f.y)*smoothstep(1.,.9,f.y); }
void main(){
  vec2 q=gl_FragCoord.xy/uRes, p=vec2(q.x,1.-q.y); float asp=uRes.x/uRes.y; vec3 c=texture(tA,q).rgb;
  vec3 air=soft(q,6.); vec3 b=max(soft(q,2.)-.35,0.)*.35+max(soft(q,3.5)-.25,0.)*.35+max(soft(q,5.)-.14,0.)*.4; c+=b;
  if(uGy>0.){ float fog=smoothstep(.34,0.,abs(p.y-uGy-.02))*(.25+.75*fbm(vec2(p.x*asp*2.6-uT*.03,p.y*7.+uT*.015))); c=mix(c,air*1.15+vec3(.012,.015,.026),fog*.42); } else c=mix(c,air,.10+.1*fbm(p*vec2(asp,1.)*3.+uT*.03));
  if(uRain>0.){ float r=streaks(p*vec2(asp,1.),58.,2.3)*.5+streaks(p*vec2(asp,1.)+3.,34.,1.9)*.7+streaks(p*vec2(asp,1.)+7.,96.,2.7)*.3; c+=r*uRain*(air*1.6+vec3(.035,.045,.065));
    if(p.y>uGy&&uGy>0.){ float d=(p.y-uGy)/(1.-uGy), z=1./(d*1.5+.14); vec2 g=vec2((p.x-.5)*asp*z*3.4,z*5.)*2.2, i=floor(g); float s=h21(i), k=fract(uT*1.5+s*7.); vec2 f=fract(g)-.5-(h22(i+floor(uT*1.5+s*7.))-.5)*.5; float rr=length(f); c+=smoothstep(.05,0.,abs(rr-k*.32))*(1.-k)*uRain*step(.35,s)*(air*2.+.03)*smoothstep(0.,.12,d); } }
  c*=1.5; c=c*(c*2.2+.05)/(c*(c*2.1+.62)+.12); c=pow(clamp(c,0.,1.),vec3(1./1.55)); float l=lum(c); c=mix(vec3(l),c,1.1); c=mix(c,c*vec3(.93,.98,1.1),smoothstep(.4,0.,l)); c+=(h21(gl_FragCoord.xy+fract(uT*7.)*91.)-.5)*.022; c*=uFade;
  vec4 t=texture(tT,p); o=vec4(clamp(c,0.,1.)*(1.-t.a)+t.rgb,1.); }`;

let told = 0, cv = null, gl = null, dead = false, prog = null, tex = {}, fbo = null, hdr = null, size = '', born = 0, since = 0, lit = [], cur = null;
const L2 = {}, layers = { tF: 'front', tB: 'back', tG: 'glow', tT: 'top' };
const AMB = { night: [0.5, 0.56, 0.8], dark: [0.42, 0.44, 0.62], dusk: [0.72, 0.6, 0.68], day: [0.95, 0.95, 0.92], dawn: [0.9, 0.78, 0.76], snow: [0.62, 0.72, 0.95], deep: [0.45, 0.46, 0.66] };
const KIND = { day: 1, dawn: 0, snow: 2 };

function open() {
  cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false }); if (!gl || !gl.getExtension('EXT_color_buffer_float')) { dead = true; gl = null; return; }
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; prog = null; tex = {}; fbo = null; size = ''; });
  gl.bindVertexArray(gl.createVertexArray()); since = performance.now(); prog = {};
  for (const [k, src] of [['lit', LIT], ['fin', FIN]]) { const p = gl.createProgram(); for (const [ty, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, src]]) { const sh = gl.createShader(ty); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh); } gl.linkProgram(p); prog[k] = { p, u: null }; }
}
function ready() {
  if (prog.ok) return true; const ext = gl.getExtension('KHR_parallel_shader_compile'); if (ext && !Object.values(prog).every((x) => gl.getProgramParameter(x.p, ext.COMPLETION_STATUS_KHR))) return false;
  for (const x of [prog.lit, prog.fin]) { if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) { console.warn('limelight', gl.getAttachedShaders(x.p).map((s) => gl.getShaderInfoLog(s)).join('\n')); dead = true; return false; } x.u = {}; const n = gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(x.p, i); x.u[a.name.replace('[0]', '')] = gl.getUniformLocation(x.p, a.name); } }
  born = performance.now(); return (prog.ok = true);
}
function fresh(min) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
function resize(w, h) {
  size = w + 'x' + h; cv.width = w; cv.height = h; for (const t of [...Object.values(tex), hdr]) if (t) gl.deleteTexture(t); if (fbo) gl.deleteFramebuffer(fbo);
  for (const [k, l] of Object.entries(layers)) { const c = (L2[l] ||= document.createElement('canvas').getContext('2d')).canvas; c.width = w; c.height = h; tex[k] = fresh(k === 'tF' || k === 'tG' ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); }
  hdr = fresh(gl.LINEAR_MIPMAP_LINEAR); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA16F, w, h); fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, hdr, 0);
}
/** Everything painted so far moves to the back: it is a wall or a sky, not a figure. first: only the first time in a picture. */
export function cut(c, first) {
  if (!cur || c !== L2.front || (first && cur.cut)) return; if (first) cur.cut = true;
  L2.back.drawImage(c.canvas, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.restore();
}
/** Where the ground begins (in the painter's own units), under which sky, and whether it rains. */
export function setting(c, y, sky, rain = 0) { if (!cur || c !== L2.front) return; const m = c.getTransform(); cur.gy = (m.d * y + m.f) / c.canvas.height; cur.sky = sky; cur.rain = rain; }
export function rain(k) { if (cur) cur.rain = k; }

/** Paints paint(c) into canvas `to` in this light, k pixels per unit. false: not possible here, paint it the plain way. */
export function limelight(to, k, t, mood, paint) {
  if (dead) return false; if (!gl) { if (cv && since && performance.now() - since > 60000) cv = null; open(); if (!gl) return false; }
  if (!ready()) { if (dead) return false; if (performance.now() - since > 4000) return false; const c = to.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#04030a'; c.fillRect(0, 0, to.width, to.height); return true; }
  const w = to.width, h = to.height; if (size !== w + 'x' + h) resize(w, h);
  for (const l of Object.values(layers)) { const c = L2[l]; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; if (l === 'back' || l === 'glow') { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); } else c.clearRect(0, 0, w, h); }
  cur = { gy: -1, sky: mood, rain: 0, cut: false }; lit = [];
  const was = stage.on, c = L2.front; stage.on = { stand: c, marks: c, top: L2.top, glow: L2.glow, k: 1, hear(d, x, y, r, col, a) { const m = d.getTransform(), R = (r * Math.hypot(m.a, m.b)) / h; if (R * a > 0.012) lit.push({ x: (m.a * x + m.c * y + m.e) / w, y: (m.b * x + m.d * y + m.f) / h, r: R, a: a * d.globalAlpha, col, s: R * a * d.globalAlpha }); } };
  c.save(); c.setTransform(k, 0, 0, k, 0, 0); const S = cur; try { paint(c); } finally { stage.on = was; cur = null; c.restore(); }
  if (S.rain > 0 && performance.now() - told > 400) { told = performance.now(); weatherSound({ rain: S.rain, wind: 0.25, room: 0.08 }); }
  lit.sort((a, b) => b.s - a.s); const some = []; for (const l of lit) { const o = some.find((q) => Math.hypot((q.x - l.x) * w / h, q.y - l.y) < 0.05); if (o) o.a = Math.min(1.2, o.a + l.a * 0.4); else if (some.length < 6) some.push({ ...l }); }
  const last = some.length === 6 ? some[5].s : 0, P = new Float32Array(24), C = new Float32Array(18); some.forEach((l, i) => { P.set([l.x, l.y, Math.max(0.05, l.r * 0.8), 0], i * 4); const v = parseInt(l.col.slice(1, 7), 16), q = Math.min(1, l.a * 2.1) * 2.1 * (last ? Math.min(1, (l.s - last) / last + (i < 5 ? 0.15 : 0)) : 1); C.set([((v >> 16) / 255) ** 1.6 * q, (((v >> 8) & 255) / 255) ** 1.6 * q, ((v & 255) / 255) ** 1.6 * q], i * 3); });
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); Object.entries(layers).forEach(([n, l], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, L2[l].canvas); if (n === 'tF' || n === 'tG') gl.generateMipmap(gl.TEXTURE_2D); });
  const A = AMB[S.sky] || AMB.dark; gl.viewport(0, 0, w, h);
  for (const [x, out] of [[prog.lit, fbo], [prog.fin, null]]) {
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, out ? null : hdr); if (!out) gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out); gl.useProgram(x.p); const u = x.u; Object.keys(layers).forEach((n, i) => u[n] && gl.uniform1i(u[n], i)); if (u.tA) gl.uniform1i(u.tA, 4);
    gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uT, t % 600); gl.uniform1f(u.uGy, S.gy); if (u.uKind) gl.uniform1f(u.uKind, KIND[S.sky] || 0); gl.uniform1f(u.uRain, S.rain); if (u.uFade) gl.uniform1f(u.uFade, Math.min(1, (performance.now() - born) / 700)); if (u.uL) { gl.uniform4fv(u.uL, P); gl.uniform3fv(u.uC, C); gl.uniform3fv(u.uAmb, A); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const d = to.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalAlpha = 1; d.globalCompositeOperation = 'source-over'; d.drawImage(cv, 0, 0); return true;
}
