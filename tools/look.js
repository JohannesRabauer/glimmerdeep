// Previews of other graphics, on top of the running game. Open the game with ?debug&look=1 … 5, or use the buttons at the top.
// The game hands over its picture in layers (floor and walls, marks on the floor, everything that stands, glowing effects)
// together with its list of lights; this file knows where every pixel is in the world and lights it again in WebGL.
const FT = window.FT, G = FT.G, PX = 38, HS = 512, HT = 32, NL = 18;
export const LOOKS = [
  { name: 'Jetzt / Now' },
  { name: '1 · Echtes Licht / Real light', proc: 0, amb: 0.1, light: 1.9, wet: 0.12, fog: 0.35, bloom: 0.55, sat: 1.05, exp: 1.15, motes: 0.5 },
  { name: '2 · Aus Stein gehauen / Carved stone', proc: 1, amb: 0.1, light: 2.3, wet: 0.22, fog: 0.4, bloom: 0.5, sat: 0.92, exp: 1.2, motes: 0.6 },
  { name: '3 · Regennacht / Rain night', proc: 1, amb: 0.1, light: 2.3, wet: 0.95, fog: 0.6, bloom: 0.75, sat: 0.9, exp: 1.2, rain: 1, storm: 1, cool: 1 },
  { name: '4 · Glut und Nebel / Ember and haze', proc: 1, amb: 0.05, light: 2.4, wet: 0.5, fog: 2.6, bloom: 1.0, sat: 1.12, exp: 1.05, embers: 1, warm: 1, haze: 1 },
  { name: '5 · Ölgemälde / Oil painting', proc: 1, amb: 0.2, light: 1.9, wet: 0.2, fog: 0.5, bloom: 0.35, sat: 1.28, exp: 1.25, paint: 1, motes: 0.3 },
];
const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes; uniform vec3 uView; uniform float uT; uniform vec2 uOrg;
uniform sampler2D tMap, tHgt;
const float PX = ${PX}.0;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.; a*=.5; } return s; }
vec2 isoOf(vec2 frag){ return (vec2(frag.x, uRes.y-frag.y)-uView.xy)/uView.z; }
vec2 at(vec2 iso, float z){ float s=(iso.y+z*PX)/16., d=iso.x/32.; return vec2(s+d,s-d)*.5; }
vec2 fragOf(vec3 p){ vec2 q=vec2((p.x-p.y)*32.,(p.x+p.y)*16.-p.z*PX)*uView.z+uView.xy; return vec2(q.x,uRes.y-q.y); }
vec4 hgt(vec2 p){ return texture(tHgt,(p-uOrg)/${HT}.0); }
vec3 lin(vec3 c){ return pow(max(c,0.),vec3(2.2)); }
const vec3 CAM=vec3(.612,.612,.5), RIGHT=vec3(.7071,-.7071,0.), UP=vec3(-.3536,-.3536,.866);
float block(vec2 a, float z, vec2 b, float zb, float jit, int n){ float o=0.; for(int i=1;i<n;i++){ float t=(float(i)-jit)/float(n); vec2 q=mix(a,b,t); float zz=mix(z,zb,t); vec4 h=hgt(q); o=max(o,smoothstep(.02,.2,h.r*1.5-zz)); o=max(o,.8*smoothstep(.15,.6,h.g)*smoothstep(-.1,.25,h.g*1.3-zz)*smoothstep(.25,.6,distance(q,a))); } return 1.-o; }
`;
const VS = '#version 300 es\nvoid main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0,1); }';
const LIT = HEAD + `
uniform sampler2D tArt,tMarks,tStand,tBase; uniform float uProc,uWet,uLight,uSolid,uSnow,uRain,uNat; uniform vec3 uAmb,uF,uW,uDir,uDirCol;
uniform int uN; uniform vec4 uL[${NL}]; uniform vec4 uC[${NL}]; uniform vec2 uMapS;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
vec4 cell(vec2 p){ ivec2 i=ivec2(floor(p)); if(i.x<0||i.y<0||i.x>=int(uMapS.x)||i.y>=int(uMapS.y)) return vec4(0); return texelFetch(tMap,i,0); }
float tall(vec4 c){ return c.r>.8?1.:c.r>.5?${(10 / 38).toFixed(3)}:0.; }
// flagstones: every tile is one slab, two halves or four quarters
float slabs(vec2 p, out vec2 id){ p+=(vec2(vn(p*3.1),vn(p*3.1+9.))-.5)*.05; vec2 c=floor(p),f=fract(p); float k=h1(c+3.); vec2 n=k<.38?vec2(1):k<.6?vec2(2,1):k<.82?vec2(1,2):vec2(2); vec2 q=f*n,g=fract(q); id=c*4.+floor(q); vec2 e=min(g,1.-g)/n; return min(e.x,e.y); }
float crackAt(vec2 p){ float a=abs(vn(p*2.3)-.5)+abs(vn(p*6.1+4.)-.5)*.25; return smoothstep(.0,.035,a+.6*step(.42,vn(floor(p)*.7+5.))); }
float stoneH(vec2 p){ vec2 id; float e=slabs(p,id); float r=h1(id); vec2 tilt=(h2(id)-.5)*.05; return smoothstep(.0,.055,e)*.075+r*.03+dot(fract(p)-.5,tilt)+fbm(p*7.)*.035+fbm(p*22.)*.012-(1.-crackAt(p))*.03; }
float landH(vec2 p){ if(uNat>3.5) return fbm(p*1.4)*.16+fbm(p*9.)*.025; float g=fbm(p*vec2(17.,9.))*.05+fbm(p*vec2(8.,23.)+3.)*.05; vec2 c=floor(p*3.),f=fract(p*3.)-.5-(h2(c)-.5)*.5; float peb=step(.8,h1(c+1.))*max(0.,.09-dot(f,f)*1.4); return fbm(p*1.7)*.12+(uNat>1.5?fbm(p*11.)*.06:g)+peb; }
float faceH(vec2 q, out vec2 id){ float row=floor(q.y*4.); float x=q.x*1.7+(mod(row,2.)*.5)+h1(vec2(row,2.))*.2+vn(q*4.)*.05; id=vec2(floor(x),row); vec2 f=vec2(fract(x)/1.7,fract(q.y*4.)/4.); vec2 e=min(f,vec2(1./1.7,.25)-f); return smoothstep(0.,.045,min(e.x,e.y))*.06+h1(id)*.035+fbm(q*9.)*.035+fbm(q*25.)*.012; }
float ggx(vec3 n, vec3 l, float rough){ vec3 h=normalize(l+CAM); float a=rough*rough,a2=a*a,nh=max(dot(n,h),0.),d=nh*nh*(a2-1.)+1.; return a2/(3.1416*d*d)*max(dot(n,l),0.)*.25/mix(max(dot(n,l),.1),1.,.5); }
void main(){
  vec2 iso=isoOf(gl_FragCoord.xy), uv=gl_FragCoord.xy/uRes, su=vec2(uv.x,1.-uv.y);
  float z=0.; vec4 c; vec2 p; float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); 
  if(uSolid<.5){ float hi=1.02; for(int i=0;i<34;i++){ float zz=1.02-float(i)*.031; if(zz<0.) zz=0.; p=at(iso,zz); if(tall(cell(p))>=zz){ z=zz; break; } hi=zz; z=0.; } if(z>0.){ float a=z,b=hi; for(int i=0;i<5;i++){ float m=(a+b)*.5; if(tall(cell(at(iso,m)))>=m) a=m; else b=m; } z=a; } }
  p=at(iso,z); c=cell(p); float H=tall(c); vec3 n=vec3(0,0,1), alb; float rough=.85, wet=0., kind=0.;
  vec4 art=texture(tArt,su), mk=texture(tMarks,su); float seen=0.; { vec2 q=(p+.0)/uMapS; seen=smoothstep(.25,.95,texture(tMap,q).a); }
  vec3 pos=vec3(p,z); bool top=H>.01&&z>H-.035; float g=0.; vec2 id;
  if(H<.01){ // the floor
    float e=.018; float h0,hx,hy; if(uSolid<.5){ h0=stoneH(p); hx=stoneH(p+vec2(e,0)); hy=stoneH(p+vec2(0,e)); } else { h0=landH(p); hx=landH(p+vec2(e,0)); hy=landH(p+vec2(0,e)); }
    float bump=uProc>.5?1.:.35; n=normalize(vec3(-(hx-h0)/e*bump*.8,-(hy-h0)/e*bump*.8,1.));
    if(uSolid<.5){ float ed=slabs(p,id); float r=h1(id+7.); alb=uF*(.62+.5*r)*(.7+.6*fbm(p*5.)); alb=mix(alb,alb*vec3(1.12,1.,.85),h1(id+1.)); alb*=mix(.28,1.,smoothstep(.0,.05,ed)); alb*=mix(.35,1.,crackAt(p));
      float mo=smoothstep(.52,.72,fbm(p*.9+3.)+.25*(1.-smoothstep(0.,.12,ed))); alb=mix(alb,vec3(.035,.05,.018)*(.6+fbm(p*14.)),mo*.65); rough=mix(.62,.95,mo); }
    else { float a=fbm(p*.7),b=fbm(p*12.); vec3 dirt=uNat>3.5?uF*.72:vec3(.075,.052,.032); alb=mix(uF*(.45+.9*b),dirt*(.5+b),smoothstep(.38,.72,a+.16*(b-.5))*(uNat>3.5?.4:.6)); if(c.b>.5) alb=mix(alb,vec3(.13,.115,.1)*(.5+b),.8); }
    float pud=smoothstep(.6-uWet*.17,.64-uWet*.12,fbm(p*.85+21.)+(uSolid<.5?(.075-h0)*1.2:(.12-h0)*.6))*smoothstep(.1,.5,uWet); wet=clamp(max(uWet*.45,pud),0.,1.); if(uNat>3.5) { wet*=.15; pud=0.; }
    vec3 ripple=vec3(0); if(uRain>0.) for(int k=0;k<2;k++){ vec2 rp=p*(2.6+float(k)*1.3)+float(k)*5.; vec2 rc=floor(rp); if(uSolid<.5&&h1(rc+77.)<.8) continue; float ph=fract(uT*1.3+h1(rc+float(k))), cyc=floor(uT*1.3+h1(rc+float(k))); vec2 d=fract(rp)-.5-(h2(rc+cyc*3.)-.5)*.5; float rr=length(d); float w=sin((rr-ph*.45)*50.)*smoothstep(.08,0.,abs(rr-ph*.42))*(1.-ph); ripple.xy+=d/max(rr,.01)*w; }
    n=normalize(mix(n,vec3(ripple.xy*.35,1.),pud*.93)+vec3(ripple.xy*.12,0.)*uWet);
    if(uProc>.5) alb*=mix(1.,.42,wet*.9); if(c.r<.1) wet=0.; if(uProc>.5) alb=alb; else alb=lin(art.rgb); rough=mix(rough,.09,pud); rough=mix(rough,rough*.55,wet*.8);
    if(uSnow>0.) { alb=mix(alb,vec3(.62,.7,.8),.75*smoothstep(.2,.5,fbm(p*1.1)+.2)); }
    alb=mix(alb,lin(mk.rgb/max(mk.a,.01)),mk.a); if(c.r<.1) alb=vec3(0);
  } else { kind=1.; float fx=1.-fract(p.x),fy=1.-fract(p.y); vec3 fn=fx<fy?vec3(1,0,0):vec3(0,1,0);
    if(uProc<.5){ alb=lin(art.rgb); n=top?vec3(0,0,1):fn; float l0=dot(art.rgb,vec3(.33)); vec2 px=1./uRes; float lx=dot(texture(tArt,su+vec2(px.x*1.5,0)).rgb,vec3(.33)),ly=dot(texture(tArt,su+vec2(0,-px.y*1.5)).rgb,vec3(.33)); n=normalize(n-(RIGHT*(lx-l0)+UP*(ly-l0))*2.2); }
    else if(top){ vec2 q=p*1.0; float e=.02,h0=fbm(q*4.)*.12+fbm(q*15.)*.03,hx=fbm((q+vec2(e,0))*4.)*.12+fbm((q+vec2(e,0))*15.)*.03,hy=fbm((q+vec2(0,e))*4.)*.12+fbm((q+vec2(0,e))*15.)*.03; n=vec3(-(hx-h0)/e*.7,-(hy-h0)/e*.7,1.);
      vec2 f=fract(p); float b=.075+.05*vn(p*9.); if(tall(cell(p+vec2(1,0)))<H-.05) n.x+=2.*smoothstep(b,0.,1.-f.x); if(tall(cell(p+vec2(0,1)))<H-.05) n.y+=2.*smoothstep(b,0.,1.-f.y); if(tall(cell(p-vec2(1,0)))<H-.05) n.x-=2.*smoothstep(b,0.,f.x); if(tall(cell(p-vec2(0,1)))<H-.05) n.y-=2.*smoothstep(b,0.,f.y); n=normalize(n);
      vec2 j=min(f,1.-f); alb=uW*(.55+.7*fbm(p*6.))*mix(.45,1.,smoothstep(.0,.035,min(j.x,j.y)+.02*vn(p*20.))); float mo=smoothstep(.5,.68,fbm(p*1.3+8.)); alb=mix(alb,vec3(.04,.058,.02)*(.5+fbm(p*17.)),mo*.7); if(uSnow>0.) alb=vec3(.6,.68,.78); rough=.8; }
    else { vec2 q=vec2(fx<fy?p.y:p.x+.37,z); float e=.016; vec2 t; float h0=faceH(q,id),hx=faceH(q+vec2(e,0),t),hy=faceH(q+vec2(0,e),t); vec3 tu=fx<fy?vec3(0,1,0):vec3(1,0,0); n=normalize(fn-(tu*(hx-h0)+vec3(0,0,1)*(hy-h0))/e*.75);
      alb=uW*(.5+.75*h1(id+3.))*(.6+.75*fbm(q*7.)); alb*=mix(.25,1.,smoothstep(.02,.07,h0)); float drip=smoothstep(.45,.75,fbm(vec2(q.x*5.,q.y*.8)))*(.4+uWet); alb*=1.-.45*drip; float mo=smoothstep(.55,.8,fbm(q*2.+4.)+.35*(1.-z)); alb=mix(alb,vec3(.03,.048,.016),mo*.6); rough=mix(.8,.3,drip*uWet); wet=drip*uWet*.3; } }
  float ao=1.; if(H<.01&&uSolid<.5){ float s=0.; for(int i=0;i<8;i++){ float a=float(i)*.785; s+=hgt(p+vec2(cos(a),sin(a))*(.25+.25*float(i%2))).r; } ao=1.-.6*s/5.3; } else if(kind>.5&&!top) ao=.45+.55*smoothstep(0.,.5,z);
  if(kind<.5) ao*=1.-.45*hgt(p).g;
  // whatever stands here: flat pictures, rounded by their outline
  vec4 st=texture(tStand,su); float emi=0.; vec3 soft=vec3(0); float spr=st.a;
  if(st.a>.02){ vec4 b=texture(tBase,su); vec3 sa=lin(st.rgb/max(st.a,.05)); float by=(b.r*255.*256.+b.g*255.)/4.-4000.; if(b.a<.5) by=iso.y;
    float hh=max(0.,(by-iso.y)/PX); vec2 gr=vec2(0), lu=vec2(0); vec2 px=uView.z/uRes; for(int i=0;i<12;i++){ float a=float(i)*.5236+jit*.3; vec2 d=vec2(cos(a),sin(a)); float r=i%3==0?2.:i%3==1?4.5:8.; vec4 q=texture(tStand,su+d*r*px); gr+=d*q.a; lu+=d*dot(q.rgb,vec3(.33))/(r*.35); }
    vec2 nn=-gr*.3-lu*.16; nn=vec2(nn.x,-nn.y); nn/=max(1.,length(nn)*1.08); vec3 vn3=normalize(RIGHT*nn.x+UP*nn.y+CAM*sqrt(max(0.,1.-dot(nn,nn)))); 
    vec2 bp=at(vec2(iso.x,by),0.); if(st.a>.5&&b.a>.5){ kind=2.; pos=vec3(bp,hh); n=vn3; rough=.5; ao=.55+.45*smoothstep(0.,.7,hh); wet=0.; { vec2 q=bp/uMapS; seen=max(seen,smoothstep(.2,.9,texture(tMap,q).a)); } }
    float mx=max(sa.r,max(sa.g,sa.b)),mn=min(sa.r,min(sa.g,sa.b)); float full=smoothstep(.55,.95,st.a); emi=smoothstep(.5,.95,mx)*smoothstep(.35,.8,(mx-mn)/max(mx,.01))*full; alb=mix(alb,sa,st.a*full); soft=lin(st.rgb)*(1.-full)*.9; if(uSnow>0.&&st.a>.5) alb=mix(alb,vec3(.6,.68,.78),.6*smoothstep(.35,.8,nn.y)); }
  vec3 col=alb*uAmb*ao*(kind>1.5?2.6:1.)*(.65+.35*n.z), F0=vec3(.035); vec3 v=pos+n*(kind>1.5?.0:.07); if(kind>1.5) v.z=max(v.z,.25);
  float wrap=kind>1.5?.7:0.;
  { float nl=max(0.,(dot(n,uDir)+wrap)/(1.+wrap)); if(nl>0.&&uDirCol.b>.001){ float sh=block(v.xy,v.z,v.xy+uDir.xy*2.2,v.z+uDir.z*2.2,jit,14); col+=uDirCol*sh*(alb*nl+ggx(n,uDir,rough)*.06*(1.+wet*3.)); } }
  for(int i=0;i<uN;i++){ vec3 d=uL[i].xyz-v; float R=uL[i].w,q=length(d); if(q>R) continue; vec3 l=d/q; float a=1.-q*q/(R*R); a*=a; a/=(kind>1.5?1.5:.42)+q*q*.28; float nl=max(0.,(dot(n,l)+wrap)/(1.+wrap)); float sh=1.; if(uC[i].a>.5) sh=block(v.xy,v.z,uL[i].xy,uL[i].z,jit,i<4?18:12);
    vec3 e=uC[i].rgb*a*sh*uLight; col+=e*alb*nl; col+=e*ggx(n,l,rough)*mix(.05,.25,wet)*(kind>1.5?.5:1.); if(kind>1.5) col+=e*pow(1.-max(dot(n,CAM),0.),3.)*max(0.,dot(l,n)+.2)*.28; }
  col+=alb*emi*1.5+soft*.8; if(kind<.5) col+=lin(mk.rgb)*.28;
  o0=vec4(col*seen,wet); o1=vec4(n.x,n.y,kind,z); if(kind>1.5) o1.w=pos.z;
}`;
const REF = HEAD + `
uniform sampler2D tLit,tNor,tStand,tBase,tGlow; out vec4 o; uniform float uSolid;
void main(){ vec2 uv=gl_FragCoord.xy/uRes, su=vec2(uv.x,1.-uv.y); vec4 a=texture(tLit,uv), n=texture(tNor,uv); vec3 col=a.rgb; 
  if(n.z<.5&&a.a>.08){ vec2 iso=isoOf(gl_FragCoord.xy); vec2 bend=vec2(n.x-n.y,(n.x+n.y))*vec2(26.,12.)*(1.05-a.a*.5); vec3 r=vec3(0); float hit=0.;
    for(int i=1;i<46;i++){ float s=float(i)*2.6; vec2 q=iso+bend*(s/60.)-vec2(0,s); vec2 f=vec2(q.x*uView.z+uView.x,uRes.y-(q.y*uView.z+uView.y)); vec2 w=f/uRes; if(w.y>1.||w.x<0.||w.x>1.) break; vec2 wu=vec2(w.x,1.-w.y);
      vec4 st=texture(tStand,wu); if(st.a>.6){ vec4 b=texture(tBase,wu); float by=(b.r*255.*256.+b.g*255.)/4.-4000.; if(b.a>.5&&abs(by-(iso.y-s*.5))<3.2){ r=texture(tLit,w).rgb; hit=1.; break; } }
      if(uSolid<.5){ float z=s*.5/PX; vec4 m=texture(tNor,w); if(m.z>.5&&m.z<1.5&&abs(m.w-z)<.07){ r=texture(tLit,w).rgb; hit=1.; break; } } }
    float fr=mix(.12,.62,a.a*a.a); if(hit<.5) r=vec3(.010,.013,.022)*(uSolid+.2); col=mix(col,col*.75+r*1.15,fr*step(.5,hit))+r*fr*(1.-hit); }
  vec4 g=texture(tGlow,su); col=col*(1.-g.a*.75)+lin(g.rgb)*1.05; o=vec4(col,1); }`;
const VOL = HEAD + `
uniform sampler2D tNor; uniform int uN; uniform vec4 uL[${NL}]; uniform vec4 uC[${NL}]; uniform float uFog,uSolid; uniform vec3 uDirCol,uAmb; out vec4 o;
void main(){ vec2 iso=isoOf(gl_FragCoord.xy); vec4 n=texture(tNor,gl_FragCoord.xy/uRes); float z0=n.w; float jit=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583)))); vec3 s=vec3(0); float den=0.;
  for(int i=0;i<9;i++){ float z=z0+(float(i)+jit)/9.*(1.9-z0); vec2 p=at(iso,z); float f=smoothstep(.25,.8,fbm(p*.55+vec2(uT*.09,-uT*.05)+z*.4)); float d=(.25+1.5*f)*exp(-z*1.1); den+=d; vec3 e=uAmb*.35+uDirCol*.05; for(int k=0;k<uN&&k<6;k++){ vec3 L=uL[k].xyz-vec3(p,z); float q=length(L),R=uL[k].w; if(q>R) continue; float a=1.-q/R; a*=a; float sh=uC[k].a>.5?block(p,z,uL[k].xy,uL[k].z,jit,9):1.; e+=uC[k].rgb*a*sh/(.6+q*q*.5); } s+=e*d; }
  o=vec4(s/9.*uFog*.2,den/9.*uFog*.12); }`;
const DOWN = `#version 300 es
precision highp float; uniform sampler2D tA; uniform vec2 uPx; uniform float uK; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uPx; vec4 s=vec4(0); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(tA,u+vec2(x,y)*uPx*.75)*(x==0&&y==0?.25:x==0||y==0?.125:.0625); if(uK>0.){ float l=max(s.r,max(s.g,s.b)); s*=max(0.,l-uK)/max(l,.001); } s.rgb=min(s.rgb,vec3(6)); o=s; }`;
const FIN = HEAD + `
uniform sampler2D tA,tV,tB1,tB2,tB3,tB4; uniform float uFall,uBloom,uExp,uSat,uRain,uSnow,uEmb,uMote,uCool,uWarm,uHaze,uFlash; out vec4 o;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 uv=gl_FragCoord.xy/uRes; vec2 w=uv; if(uHaze>0.){ float b=dot(texture(tB3,uv).rgb,vec3(.33)); w+=(vec2(vn(vec2(uv.x*40.,uv.y*26.-uT*2.4)),vn(vec2(uv.x*40.+7.,uv.y*26.-uT*2.4)))-.5)*.007*clamp(b*2.,0.,1.); }
  vec3 c=texture(tA,w).rgb; vec4 v=texture(tV,uv); c=c*(1.-clamp(v.a,0.,.8))+v.rgb; vec3 b=texture(tB1,uv).rgb*.3+texture(tB2,uv).rgb*.3+texture(tB3,uv).rgb*.25+texture(tB4,uv).rgb*.3; c+=b*uBloom;
  vec3 air=texture(tB3,uv).rgb+texture(tV,uv).rgb*.6; float asp=uRes.x/uRes.y;
  if(uRain*uFall>0.) for(int k=0;k<4;k++){ float s=14.+float(k)*13.; vec2 q=vec2(uv.x*asp+uv.y*.13,uv.y)*vec2(s*1.6,s*.16); q.y+=uT*(3.6+float(k)*.5)+h1(vec2(floor(q.x),k))*9.; vec2 i=floor(q),f=fract(q); float r=h1(i+float(k)*17.); float l=smoothstep(.09,.0,abs(f.x-.2-r*.6))*smoothstep(0.,.35,f.y)*smoothstep(.62,.35,f.y)*step(.45,r); c+=l*(vec3(.028,.034,.045)+air*.55+uFlash*.12)*(1.-.17*float(k))*uRain; }
  if(uSnow>0.) for(int k=0;k<5;k++){ float s=7.+float(k)*5.; vec2 q=vec2(uv.x*asp,uv.y)*s; q+=vec2(uT*(.35+.12*float(k))+sin(uT*.7+float(k))*.3,uT*(.9+.1*float(k))); vec2 i=floor(q),f=fract(q)-.5-(h2(i+float(k)*9.)-.5)*.7; c+=smoothstep(.07,.0,length(f))*step(.35,h1(i))*(vec3(.12,.14,.17)+air*.8)*uSnow; }
  if(uEmb>0.) for(int k=0;k<4;k++){ float s=6.+float(k)*4.; vec2 q=vec2(uv.x*asp,uv.y)*s; q+=vec2(sin(uT*.5+float(k)*2.+uv.y*5.)*.5,-uT*(.45+.16*float(k))); vec2 i=floor(q),f=fract(q)-.5-(h2(i+float(k)*9.)-.5)*.8; float r=h1(i+3.); c+=smoothstep(.055,.0,length(f*vec2(1.,.7)))*step(.72,r)*vec3(2.2,.6,.12)*(.55+.45*sin(uT*5.+r*40.))*uEmb; }
  if(uMote>0.) for(int k=0;k<3;k++){ float s=9.+float(k)*5.; vec2 q=vec2(uv.x*asp,uv.y)*s+vec2(uT*.07,sin(uT*.2+float(k))*.4); vec2 i=floor(q),f=fract(q)-.5-(h2(i+float(k)*9.)-.5)*.8; c+=smoothstep(.035,.0,length(f))*step(.6,h1(i))*air*2.2*uMote; }
  c*=uExp; { float m=max(c.r,max(c.g,c.b)); c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),smoothstep(.9,8.,m)*.5); c*=1./(1.+max(0.,m-.8)*.42); } float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,uSat),0.); c=mix(c,c*vec3(.78,.95,1.28)+vec3(.0,.0008,.003),uCool*smoothstep(.5,.0,l)); c=mix(c,c*vec3(1.12,.97,.86),uWarm*.7); c=aces(c); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.22);
  vec2 q=uv-.5; c*=1.-smoothstep(.28,.85,length(q*vec2(1.05,1.)))*.72; c+=(h1(gl_FragCoord.xy+fract(uT)*91.)-.5)*.022; o=vec4(c,1); }`;
// oil paint: every point takes the calmest of eight neighbourhoods, so edges stay and surfaces turn into strokes
const PAINT = HEAD + `
uniform sampler2D tA; uniform float uPaint; out vec4 o; vec3 s(vec2 p){ return texture(tA,p/uRes).rgb; }
void main(){ vec2 f=gl_FragCoord.xy; if(uPaint<.5){ o=vec4(s(f),1); return; } vec2 iso=isoOf(f); float an=vn(iso*.03)*6.28; vec3 best=vec3(0); float ws=0.; float R=2.1*uView.z/1.5+.7;
  for(int k=0;k<8;k++){ float a=float(k)*.7854+an; vec3 m=vec3(0),m2=vec3(0); float n=0.; for(int i=0;i<4;i++) for(int j=-1;j<=1;j++){ float r=(float(i)+.3)*R,b=a+float(j)*.3; vec3 c=s(f+vec2(cos(b),sin(b))*r); m+=c; m2+=c*c; n++; } m/=n; m2=abs(m2/n-m*m); float w=1./(1e-4+pow(dot(m2,vec3(1))*60.,3.)); w=min(w,4000.); best+=m*w; ws+=w; }
  vec3 c=best/ws; float e=0.; { vec3 a=s(f+vec2(1.6,0))-s(f-vec2(1.6,0)),b=s(f+vec2(0,1.6))-s(f-vec2(0,1.6)); e=length(a)+length(b); } float canvasT=vn(f*vec2(.9,.12))*.5+vn(f*vec2(.12,.9))*.5; float st=vn(vec2(dot(iso,vec2(cos(an),sin(an)))*.09,dot(iso,vec2(-sin(an),cos(an)))*.75)); c*=.93+.1*canvasT+.13*(st-.5); c*=1.-.25*smoothstep(.35,1.1,e); c=mix(vec3(dot(c,vec3(.33))),c,1.12); o=vec4(c,1); }`;

let gl, cv, prog = {}, tex = {}, fb = {}, size = '', cur = 0, view = [0, 0, 1], T, bolt = 0, nextBolt = 6;
const L2 = {}, layers = ['art', 'marks', 'stand', 'glow', 'base'];
let hc, hx, mapBuf, mapKey, full;
function compile(fs) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = { loc: gl.getUniformLocation(p, a.name), type: a.type }; } return { p, u }; }
function init(main) {
  cv = document.createElement('canvas'); cv.id = 'look'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'; main.before(cv);
  gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true }); if (!gl) throw new Error('no WebGL 2'); gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); gl.bindVertexArray(gl.createVertexArray());
  Object.entries({ LIT, REF, VOL, DOWN, FIN, PAINT }).forEach(([k, s]) => { try { prog[k] = compile(s); } catch (e) { throw new Error(k + ': ' + e.message); } });
  for (const l of layers) { const c = document.createElement('canvas'); L2[l] = c.getContext('2d'); tex[l] = mk(gl.LINEAR); } gl.bindTexture(gl.TEXTURE_2D, tex.base); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  tex.map = mk(gl.LINEAR); tex.hgt = mk(gl.LINEAR); hc = document.createElement('canvas'); hc.width = hc.height = HS; hx = hc.getContext('2d');
}
function mk(f) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
function target(name, w, h, n = 1) { const o = fb[name] = { f: gl.createFramebuffer(), t: [], w, h }; gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); for (let i = 0; i < n; i++) { const t = mk(gl.LINEAR); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); o.t.push(t); } gl.drawBuffers(o.t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); }
function resize(w, h) { size = w + 'x' + h; for (const o of Object.values(fb)) { o.t.forEach((t) => gl.deleteTexture(t)); gl.deleteFramebuffer(o.f); } fb = {}; cv.width = w; cv.height = h; for (const l of layers) { L2[l].canvas.width = w; L2[l].canvas.height = h; } target('lit', w, h, 2); target('ref', w, h); target('fin', w, h); target('vol', w >> 2, h >> 2); target('volb', w >> 2, h >> 2); for (let i = 1; i <= 4; i++) { target('b' + i, w >> (i + 1), h >> (i + 1)); } }
function pass(name, out, uni, tx) {
  const { p, u } = prog[name]; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, out ? out.w : cv.width, out ? out.h : cv.height); let n = 0;
  for (const [k, t] of Object.entries(tx)) if (u[k]) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[k].loc, n++); }
  for (const [k, v] of Object.entries(uni)) { const q = u[k]; if (!q) continue; if (q.type === gl.INT) gl.uniform1i(q.loc, v); else if (q.type === gl.FLOAT) gl.uniform1f(q.loc, v); else if (q.type === gl.FLOAT_VEC2) gl.uniform2fv(q.loc, v); else if (q.type === gl.FLOAT_VEC3) gl.uniform3fv(q.loc, v); else gl.uniform4fv(q.loc, v); }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const lin = (h, k = 1) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2) * k); };
const mute = (c, s) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map((v) => m + (v - m) * s); };
/** Trees and rocks come with a flat piece of ground under them; here the ground is made by the shader, so it is cut away. */
const bare = new WeakMap();
function strip(tiles) { if (bare.has(tiles)) return bare.get(tiles); const o = { ...tiles }, cut = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d'); q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, c.width, c.height), a = d.data, at = (((c.height * 0 + c.height - Math.round((c.height / im.height) * 3) - 1) * c.width + (c.width >> 1)) * 4); const g = [a[at], a[at + 1], a[at + 2]]; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - g[0]) + Math.abs(a[i + 1] - g[1]) + Math.abs(a[i + 2] - g[2]) < 14) a[i + 3] = 0; q.putImageData(d, 0, 0); const s = im.getContext('2d').getTransform().a; c.logical = s; return c; };
  for (const k of ['wall', 'big', 'low']) if (tiles[k]) o[k] = cut(tiles[k]); if (tiles.walls) o.walls = [o.wall]; bare.set(tiles, o); bare.set(o, o); return o; }
const hook = {
  begin(m) { if (G.map.wild && LOOKS[cur].proc) { full = bare.has(G.tiles) && bare.get(G.tiles) === G.tiles ? full : G.tiles; G.tiles = strip(G.tiles); } const w = m && document.getElementById('game').width, h = document.getElementById('game').height; if (size !== w + 'x' + h) resize(w, h); T = m; view = [m.e, m.f, m.a]; for (const l of layers) { const c = L2[l]; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); } },
  layer(n) { const c = L2[n]; c.setTransform(T); return c; },
  /** A wall of a dungeon: painted into the floor picture, and cut out of whatever stands behind it. */
  wall(it, tiles, S) { const h = ((it.x * 31 + it.y * 17) >>> 3) % 11, im = it.low ? tiles.low : tiles.walls[it.torch || h > 3 ? 0 : h > 1 ? 1 : 2] || tiles.wall, y = it.y - (it.low ? S.LOW : S.WH) - 1; L2.art.setTransform(T); L2.art.drawImage(im, it.x - 33, y); const s = L2.stand; s.globalCompositeOperation = 'destination-out'; s.drawImage(im, it.x - 33, y); s.globalCompositeOperation = 'source-over'; },
  /** Remembers how far down the picture the feet of this thing are. */
  base(it, iso) { let x, y, w = 60, h = 90; if (it.o && /^(stairs|up|page|herb)$/.test(it.o.kind)) return; if (it.k === 0 || it.k === 11) { x = it.x; y = it.y + 16; w = it.k ? 40 : 66; h = it.k ? 30 : 70; } else { const o = it.o; [x, y] = iso(o.x, o.y); if (o.kind === 'house') { w = 170; h = 190; y += 14; } else if (it.k === 2) { w = Math.max(84, o.r * 270); h = Math.max(90, o.r * 260); } } const c = L2.base, v = Math.max(0, Math.min(65535, Math.round((y + 4000) * 4))), a = c.getTransform; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgb(${v >> 8},${v & 255},0)`; c.fillRect(Math.round((x - w / 2) * T.a + T.e), Math.round((y - h) * T.a + T.f), Math.round(w * T.a), Math.round((h + 14) * T.a)); },
  render(lights, G, heroes) {
    const k = LOOKS[cur], m = G.map, solid = m.wild || m.town ? 1 : 0, t = G.rt % 1000, nat = solid ? { tree: 1, shroom: 1, rock: 2, pillar: 2, pine: 4 }[m.nature] || 1 : 0;
    // the map as a small picture: what is there and what has been seen (fading in)
    if (mapKey !== m) { mapKey = m; mapBuf = new Uint8Array(m.w * m.h * 4); }
    for (let i = 0; i < m.w * m.h; i++) { const e = G.edge[i], on = G.explored[i] && (m.tiles[i] || e); mapBuf[i * 4] = !on ? 0 : m.tiles[i] || solid ? 80 : e === 2 ? 160 : 255; mapBuf[i * 4 + 2] = m.road && m.road.has(i) ? 255 : 0; const a = mapBuf[i * 4 + 3], want = on ? 255 : 0; mapBuf[i * 4 + 3] = a + Math.sign(want - a) * Math.min(14, Math.abs(want - a)); }
    gl.bindTexture(gl.TEXTURE_2D, tex.map); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, mapBuf);
    // heights around the camera, for shadows: walls in red, everybody who stands around in green
    const cx = (G.cam.x / 32 + G.cam.y / 16) / 2, cy = (G.cam.y / 16 - G.cam.x / 32) / 2, ox = Math.floor(cx) - HT / 2, oy = Math.floor(cy) - HT / 2, q = HS / HT; hx.globalCompositeOperation = 'source-over'; hx.fillStyle = '#000'; hx.fillRect(0, 0, HS, HS); hx.globalCompositeOperation = 'lighter';
    if (!solid) for (let y = 0; y < HT; y++) for (let x = 0; x < HT; x++) { const X = x + ox, Y = y + oy, i = Y * m.w + X; if (X < 0 || Y < 0 || X >= m.w || Y >= m.h || m.tiles[i]) continue; hx.fillStyle = G.edge[i] === 2 ? '#2c0000' : '#aa0000'; hx.fillRect(x * q, y * q, q, q); }
    const dot = (x, y, r, h) => { hx.fillStyle = `rgb(0,${Math.round(h * 200)},0)`; hx.beginPath(); hx.arc((x - ox) * q, (y - oy) * q, r * q, 0, 7); hx.fill(); };
    if (solid) for (let y = 0; y < HT; y++) for (let x = 0; x < HT; x++) { const X = x + ox, Y = y + oy, i = Y * m.w + X; if (X < 0 || Y < 0 || X >= m.w || Y >= m.h) continue; if (!m.tiles[i] && G.edge[i]) dot(X + 0.5, Y + 0.5, 0.36, G.edge[i] === 2 ? 0.35 : 1); }
    for (const h of heroes) dot(h.x, h.y, 0.24, 1); for (const e of G.enemies) if (!e.dead) dot(e.x, e.y, Math.min(0.8, e.r * 0.8), e.boss ? 1.25 : 0.85); for (const e of G.minions) dot(e.x, e.y, 0.2, 0.8); for (const p of G.props) { if (p.kind === 'house') { hx.fillStyle = 'rgb(0,250,0)'; hx.fillRect((p.x - 1 - ox) * q, (p.y - 1 - oy) * q, 2 * q, 2 * q); } else if (/npc|cage|wagon|stall|well|chest/.test(p.kind)) dot(p.x, p.y, 0.28, p.kind === 'chest' ? 0.4 : 0.9); }
    gl.bindTexture(gl.TEXTURE_2D, tex.hgt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, hc);
    for (const l of layers) { gl.bindTexture(gl.TEXTURE_2D, tex[l]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, l === 'base' ? false : true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, L2[l].canvas); }
    // lights: brightest and nearest first, because only the first ones throw shadows
    const all = lights.filter((l) => l.add > 0 && l.a > 0.05).map((l) => { const s = (l.y + 24) / 16, d = l.x / 32, x = (s + d) / 2, y = (s - d) / 2; return { x, y, r: (l.r / 45) * 1.35, c: mute(lin(l.col, Math.min(1, l.a) * (0.35 + Math.min(1.1, l.add) * 0.7)), 0.66), w: l.a * l.r / (120 + Math.hypot(l.x - G.cam.x, (l.y - G.cam.y) * 1.6)) }; }); const hero = all.shift(); if (hero) { hero.x += 0.55; hero.y += 0.55; hero.r *= 1.15; hero.c = hero.c.map((v) => v * 2.1); all.sort((a, b) => b.w - a.w); all.unshift(hero); } all.length = Math.min(all.length, NL);
    const uL = new Float32Array(NL * 4), uC = new Float32Array(NL * 4); all.forEach((l, i) => { uL.set([l.x, l.y, i ? 0.72 : 1.5, l.r], i * 4); uC.set([...l.c.map((v) => v * 1.9), l.r > 1.6 && i < 9 ? 1 : 0], i * 4); });
    // moon, clouds, and every now and then lightning
    if (k.storm) { nextBolt -= 1 / 60; if (nextBolt < 0) { bolt = 1; nextBolt = 5 + Math.random() * 7; } } bolt *= 0.9; const fl = k.storm ? (window.__bolt ?? bolt) : 0, sky = m.sky, snow = sky && sky[2] === 'snow' && k.proc ? 1 : 0, rain = snow ? 0 : k.rain || 0;
    const dirK = (snow ? 0.45 : 1) * (solid ? (m.town ? 0.2 : 0.34 - (sky ? sky[1] * 0.5 : 0)) * (k.storm ? 0.45 : 1) : 0), dir = [0.62, -0.3, 0.72], dn = Math.hypot(...dir), amb = (solid ? [0.72, 0.8, 1.02] : [0.62, 0.74, 1.15]).map((v) => v * k.amb * (snow ? 1.1 : solid ? 2.6 : 1) * (G.event && G.event.kind === 'dark' ? 0.35 : 1) + fl * 0.05);
    const com = { uRes: [cv.width, cv.height], uView: view, uT: t, uOrg: [ox, oy], uMapS: [m.w, m.h], uN: all.length, uL, uC, uSolid: solid, uAmb: amb, uDir: dir.map((v) => v / dn), uDirCol: [(k.warm ? 0.9 : 0.62) * dirK * 2.4 + fl * 1.1, 0.7 * dirK * 2.4 + fl * 1.25, (k.warm ? 0.45 : 0.88) * dirK * 2.4 + fl * 1.6], uWet: solid && !k.rain ? k.wet * 0.6 : k.wet, uRain: rain, uFall: solid ? 1 : 0.0, uSnow: snow, uNat: nat, uProc: k.proc, uLight: k.light, uFog: k.fog * (solid ? 0.75 : 1), uBloom: k.bloom, uExp: k.exp * 1.25, uSat: k.sat, uEmb: k.embers || 0, uMote: k.motes || 0, uCool: k.cool || 0, uWarm: k.warm || 0, uHaze: k.haze || 0, uFlash: fl, uPaint: k.paint || 0, uF: mute(lin(G.pal.f1, 0.42), 0.42), uW: mute(lin(G.pal.wt, 0.95), 0.4) };
    const base = { tMap: tex.map, tHgt: tex.hgt };
    pass('LIT', fb.lit, com, { ...base, tArt: tex.art, tMarks: tex.marks, tStand: tex.stand, tBase: tex.base });
    pass('REF', fb.ref, com, { tLit: fb.lit.t[0], tNor: fb.lit.t[1], tStand: tex.stand, tBase: tex.base, tGlow: tex.glow });
    { const v = fb.vol, s = v.w / cv.width; pass('VOL', v, { ...com, uRes: [v.w, v.h], uView: view.map((x) => x * s) }, { ...base, tNor: fb.lit.t[1] }); pass('DOWN', fb.volb, { uPx: [1 / v.w, 1 / v.h], uK: 0 }, { tA: v.t[0] }); pass('DOWN', v, { uPx: [1 / v.w, 1 / v.h], uK: 0 }, { tA: fb.volb.t[0] }); }
    let src = fb.ref; for (let i = 1; i <= 4; i++) { const b = fb['b' + i]; pass('DOWN', b, { uPx: [1 / b.w, 1 / b.h], uK: i === 1 ? 0.35 : 0 }, { tA: src.t[0] }); src = b; }
    pass('FIN', k.paint ? fb.fin : null, com, { tA: fb.ref.t[0], tV: fb.vol.t[0], tB1: fb.b1.t[0], tB2: fb.b2.t[0], tB3: fb.b3.t[0], tB4: fb.b4.t[0] }); if (k.paint) pass('PAINT', null, com, { tA: fb.fin.t[0] });
  },
  finish() { const p = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); },
};
export function look(n) { cur = n; if (full) { G.tiles = full; full = null; } const main = document.getElementById('game'); if (n && !gl) init(main); G.look = n ? hook : null; if (cv) cv.style.display = n ? 'block' : 'none'; bar(); }
function bar() { let b = document.getElementById('lookbar'); if (!b) { b = document.createElement('div'); b.id = 'lookbar'; b.style.cssText = 'position:fixed;left:8px;top:140px;z-index:99;display:flex;flex-wrap:wrap;max-width:270px;gap:4px;font:700 13px sans-serif'; document.body.append(b); b.onclick = (e) => { const i = e.target.dataset.i; if (i != null) look(+i); }; } b.innerHTML = LOOKS.map((l, i) => `<button data-i="${i}" title="${l.name}" style="padding:7px 11px;border-radius:7px;border:1px solid #8a7040;cursor:pointer;background:${i === cur ? '#d08a30' : '#1c1624'};color:#fff">${i || '0'}</button>`).join('') + `<span style="align-self:center;color:#ffe0a0;text-shadow:0 1px 3px #000;margin-left:6px">${LOOKS[cur].name}</span>`; }
Object.assign(window, { look, lookHook: hook });
look(+(new URLSearchParams(location.search).get('look') || 0));
