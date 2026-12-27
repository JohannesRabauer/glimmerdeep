// Glimmerdeep – the light. The game hands over flat drawings; these shaders know where every pixel is in the world and light it again.
// Floors, walls and weather are made here, the figures get a round body out of their outlines.
export const PX = 38, HT = 32, NL = 18; // height of one tile in pixels, size of the shadow map in tiles, number of lights
const HEAD = `
precision highp float; precision highp int;
uniform vec2 uRes; uniform vec3 uView; uniform float uT; uniform vec2 uOrg;
uniform sampler2D tMap, tHgt, tNoise; float FG=1.; // FG 0: figures that throw a real shadow do not count as a round one here
const float PX = ${PX}.0;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
// soft noise out of a small picture of random dots: far quicker than working it out, for the graphics card and for whoever has to translate this
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(tNoise,(i+f+.5)/256.,0.).r; }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<OCT;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.; a*=.5; } return s; }
vec2 isoOf(vec2 frag){ return (vec2(frag.x, uRes.y-frag.y)-uView.xy)/uView.z; }
float footOf(vec4 b, float y){ return y+mod((b.r*255.+b.g)*8.-y+1020.,2040.)-1020.; } // how far down the picture the thing stands that is seen here
vec2 at(vec2 iso, float z){ float s=(iso.y+z*PX)/16., d=iso.x/32.; return vec2(s+d,s-d)*.5; }
vec2 fragOf(vec3 p){ vec2 q=vec2((p.x-p.y)*32.,(p.x+p.y)*16.-p.z*PX)*uView.z+uView.xy; return vec2(q.x,uRes.y-q.y); }
vec4 hgt(vec2 p){ return textureLod(tHgt,(p-uOrg)/${HT}.0,0.); }
vec3 lin(vec3 c){ return pow(max(c,0.),vec3(2.2)); }
const vec3 CAM=vec3(.612,.612,.5), RIGHT=vec3(.7071,-.7071,0.), UP=vec3(-.3536,-.3536,.866);
float block(vec2 a, float z, vec2 b, float zb, float jit, int n, float own){ float o=0.; for(int i=1;i<n;i++){ float t=(float(i)-jit)/float(n); vec2 q=mix(a,b,t); float zz=mix(z,zb,t); vec4 h=hgt(q); o=max(o,smoothstep(.02,.2,h.r*1.5-zz)); float hg=max(h.g,h.b*FG); o=max(o,.85*smoothstep(.15,.6,hg)*smoothstep(-.1,.25,hg*1.3-zz)*smoothstep(own,own+.35,distance(q,a))); } return 1.-o; }
`;
export const VS = 'void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0,1); }';

/** The place itself, floor and walls: colour, direction, height, wetness. Built once per kind of place: STYLE -1 open land, 0 cellar, 1 grotto, 2 mine, 3 library, 4 castle. */
export const GEO = HEAD + `
uniform sampler2D tMarks,tRip; uniform float uWet,uCover,uNat; uniform vec3 uF,uW,uDirCol;
uniform int uWn; uniform vec4 uWv[4]; uniform vec2 uMapS;
out uvec4 g;
uint b8(float v){ return uint(clamp(v,0.,1.)*255.+.5); }
// all of it in one picture of whole numbers; with several pictures at once Windows would translate the shader a second time, right in the middle of the game
vec4 cell(vec2 p){ ivec2 i=ivec2(floor(p)); if(i.x<0||i.y<0||i.x>=int(uMapS.x)||i.y>=int(uMapS.y)) return vec4(0); return texelFetch(tMap,i,0); }
float tall(vec4 c){ return c.r>.8?1.:c.r>.5?${(10 / 38).toFixed(3)}:0.; }
// the ground heaves when something heavy lands: x, y, how far the wave has come, strength
float quake(vec2 p){ float z=0.; for(int i=0;i<uWn;i++){ float d=distance(p,uWv[i].xy),q=abs(d-uWv[i].z); if(q<1.1) z+=uWv[i].w*cos(q*1.428); } return z; }
float slabs(vec2 p, out vec2 id){ p+=(vec2(vn(p*3.1),vn(p*3.1+9.))-.5)*(STYLE>2?.012:.05); vec2 c=floor(p),f=fract(p); float k=h1(c+3.); vec2 n=STYLE==3?vec2(2):STYLE==4?vec2(1):k<.38?vec2(1):k<.6?vec2(2,1):k<.82?vec2(1,2):vec2(2); vec2 q=f*n,g=fract(q); id=c*4.+floor(q); vec2 e=min(g,1.-g)/n; return min(e.x,e.y); }
float crackAt(vec2 p){ float a=abs(vn(p*2.3)-.5)+abs(vn(p*6.1+4.)-.5)*.25; return smoothstep(.0,.035,a+.6*step(STYLE>2?.24:.42,vn(floor(p)*.7+5.))); }
// broken rock: the nearest of a few scattered points decides the slant of the face
float facet(vec2 p, out float e){ vec2 c=floor(p),f=fract(p); float a=9.,b=9.; vec2 w=vec2(0); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h2(c+g)*.8+.1; float d=length(g+o-f); if(d<a){ b=a; a=d; w=c+g; } else b=min(b,d); } e=b-a; return h1(w)*.6+dot(f-(w-c),(h2(w+5.)-.5))*.9; }
float stoneH(vec2 p){ if(STYLE==1){ float r=abs(vn(p*1.7)-.5)*2.; return fbm(p*1.6)*.2+smoothstep(0.,.35,r)*.07+fbm(p*13.)*.03; }
  if(STYLE==2){ float e; float f=facet(p*2.6,e); return f*.09+smoothstep(0.,.12,e)*.03+fbm(p*18.)*.018; }
  vec2 id; float e=slabs(p,id); if(STYLE>2) return smoothstep(.0,.03,e)*.035+h1(id)*.008+dot(fract(p)-.5,(h2(id)-.5)*.012)+fbm(p*20.)*.004-(1.-crackAt(p))*.02;
  vec2 tilt=(h2(id)-.5)*.05; return smoothstep(.0,.055,e)*.075+h1(id)*.03+dot(fract(p)-.5,tilt)+fbm(p*7.)*.035+fbm(p*22.)*.012-(1.-crackAt(p))*.03; }
float landH(vec2 p){ if(uNat>3.5) return fbm(p*1.4)*.16+fbm(p*9.)*.025; float g=fbm(p*13.+vn(p*2.)*3.)*.07; vec2 c=floor(p*3.),f=fract(p*3.)-.5-(h2(c)-.5)*.5; float peb=step(.8,h1(c+1.))*max(0.,.09-dot(f,f)*1.4); return fbm(p*1.7)*.12+(uNat>1.5?fbm(p*11.)*.06:g)+peb; }
float brick(vec2 q, vec2 n, float mor, out vec2 id){ float row=floor(q.y*n.y); float x=q.x*n.x+mod(row,2.)*.5+h1(vec2(row,2.))*.2; id=vec2(floor(x),row); vec2 f=vec2(fract(x)/n.x,fract(q.y*n.y)/n.y),e=min(f,1./n-f); return smoothstep(0.,mor,min(e.x,e.y)); }
float beam(vec2 q){ float a=abs(fract(q.x*.5+.5)-.5)*2.; return max(step(a,.09),step(.84,q.y)); }
float faceH(vec2 q, out vec2 id){ id=floor(q*4.);
  if(STYLE==1) return fbm(vec2(q.x*2.2,q.y*3.2))*.24+abs(vn(q*vec2(3.,5.))-.5)*.1+fbm(q*17.)*.03;
  if(STYLE==2){ float e; float f=facet(q*3.2,e)*.12+smoothstep(0.,.1,e)*.03+fbm(q*20.)*.02; return mix(f,.2+vn(q.y>.84?q*vec2(3.,40.):q*vec2(40.,3.))*.02,beam(q)); }
  if(STYLE==3){ float s=q.y*3.,fr=fract(s); float x=q.x*13.+h1(vec2(floor(s),4.))*3.; id=vec2(floor(x),floor(s)); float hh=.62+.26*h1(id+2.),f=fract(x); if(fr<.1) return .13; if(fr>hh||h1(id+9.)<.1) return -.05; return .03+.05*sqrt(max(0.,1.-pow(f*2.-1.,2.)))+.02*h1(id); }
  if(STYLE==4) return brick(q,vec2(.95,2.4),.03,id)*.05+h1(id)*.015+fbm(q*24.)*.008;
  return brick(q+vec2(vn(q*4.)*.03,0.),vec2(1.7,4.),.045,id)*.06+h1(id)*.035+fbm(q*9.)*.035+fbm(q*25.)*.012; }
float cover(vec2 p){ return uCover*smoothstep(.62-uCover*.5,.86-uCover*.5,fbm(p*1.1)+.28); }
void main(){
  vec2 iso=isoOf(gl_FragCoord.xy), uv=gl_FragCoord.xy/uRes, su=vec2(uv.x,1.-uv.y);
  float z=0.; vec4 c; vec2 p; float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  // from the height of the walls down to the floor the view passes only three or four tiles: look at those, one after the other
  if(STYLE>=0){ const float K=PX/32.; vec2 p0=at(iso,0.); float hi=1.001; for(int i=0;i<6;i++){ vec2 q=floor(p0+(hi-.0004)*K); vec2 b=(q-p0)/K; float lo=max(0.,max(b.x,b.y)),H=tall(cell(q+.5)); if(H>0.&&H>=lo){ z=min(max(H-.0004,(lo+H)*.5),hi-.0004); break; } hi=lo; if(hi<=0.) break; } }
  p=at(iso,z); c=cell(p); float H=tall(c); if(uWn>0&&H<.01) p=at(iso,quake(p)); vec3 n=vec3(0,0,1), alb; float rough=.85, wet=0., kind=0., shine=1.;
  vec4 mk=texture(tMarks,su); float seen=smoothstep(.25,.95,texture(tMap,p/uMapS).a);
  vec3 pos=vec3(p,z), own=vec3(0); bool top=H>.01&&z>H-.035; vec2 id;
  if(H<.01&&c.r<.1&&seen<=0.){} // the dark beyond: nobody will ever see it
  else if(H<.01){ // the floor
    const float e=.018; float h0=0.,hx=0.,hy=0.; vec2 px=p+vec2(e,0),py=p+vec2(0,e); for(int i=0;i<3;i++){ vec2 q=i==0?p:i==1?px:py; float v=STYLE>=0?stoneH(q):landH(q); if(i==0) h0=v; else if(i==1) hx=v; else hy=v; }
    float qx=0.,qy=0.; if(uWn>0){ float q0=quake(p); qx=quake(px)-q0; qy=quake(py)-q0; } n=normalize(vec3(-(hx-h0+qx*1.6)/e*.8,-(hy-h0+qy*1.6)/e*.8,1.));
    if(STYLE>=0){
      if(STYLE==1){ float b=fbm(p*5.); alb=uF*(.4+.9*b); float mo=smoothstep(.42,.62,fbm(p*.8+3.)); alb=mix(alb,vec3(.02,.06,.03)*(.5+1.3*fbm(p*14.)),mo*.8); rough=mix(.5,.95,mo); vec2 g=floor(p*9.); vec2 d=fract(p*9.)-.5-(h2(g)-.5)*.6; own=vec3(.05,.9,.5)*smoothstep(.16,.02,length(d))*step(.93,h1(g+2.))*mo*(.5+.5*sin(uT*1.3+h1(g)*40.)); }
      else if(STYLE==2){ float e2; float f=facet(p*2.6,e2); alb=uF*(.5+.55*f)*(.6+.7*fbm(p*7.)); vec2 g=floor(p*26.); own=mix(vec3(.3,.6,1.),vec3(1.,.25,.4),step(.5,h1(floor(p*.5))))*step(.988,h1(g))*pow(max(0.,sin(uT*1.7+h1(g+4.)*50.)),8.)*1.6; rough=.55; }
      else { float ed=slabs(p,id); float r=h1(id+7.); alb=uF*(.62+.5*r)*(.7+.6*fbm(p*5.));
        if(STYLE==3){ float ch=mod(id.x-floor(id.x/4.)*2.+id.y-floor(id.y/4.)*2.,2.); alb*=ch>.5?1.25:.42; rough=.36; alb*=mix(.35,1.,smoothstep(.0,.025,ed)); }
        else if(STYLE==4){ rough=.34; alb*=.85+.3*fbm(p*vec2(3.,11.)); vec2 g=abs(fract(p*.5)-.5); float l=smoothstep(.016,.006,abs(max(g.x,g.y)-.4)); alb=mix(alb*mix(.35,1.,smoothstep(.0,.025,ed)),vec3(.42,.27,.08),l*.8); shine=1.+l*2.; }
        else { alb=mix(alb,alb*vec3(1.12,1.,.85),h1(id+1.)); alb*=mix(.28,1.,smoothstep(.0,.05,ed)); rough=.62; }
        alb*=mix(.35,1.,crackAt(p)); float mo=smoothstep(.52,.72,fbm(p*.9+3.)+.25*(1.-smoothstep(0.,.12,ed)))*(STYLE==4?.25:1.); alb=mix(alb,vec3(.035,.05,.018)*(.6+fbm(p*14.)),mo*.65); rough=mix(rough,.95,mo); } }
    else { float a=fbm(p*.7),b=fbm(p*12.); vec3 dirt=uNat>3.5?uF*.72:vec3(.075,.052,.032); alb=mix(uF*(.45+.9*b),dirt*(.5+b),smoothstep(.38,.72,a+.16*(b-.5))*(uNat>3.5?.4:.6)); if(uNat<1.5){ float cl=fbm(p*4.+9.),bl=vn(vec2((p.x-p.y)*17.+cl*5.,(p.x+p.y)*7.+cl*6.)),k=smoothstep(.66,.4,a+.16*(b-.5)); alb*=mix(1.,.5+.62*bl+.45*cl,k); }
      if(c.b>.3&&c.b<.7){ float s=0.; for(int i=0;i<4;i++) s+=cell(p+vec2(i%2==0?.35:-.35,i<2?.35:-.35)).b*.5; float w=smoothstep(.25,.75,s+(b-.5)*.9); alb=mix(alb,vec3(.092,.074,.052)*(.55+.9*b)*(1.-.35*step(.86,h1(floor(p*7.)))),w*.85); }
      if(c.b>.7){ float e3; float f=facet(p*3.4,e3); alb=mix(alb,vec3(.13,.115,.1)*(.45+.8*f)*mix(.3,1.,smoothstep(0.,.1,e3)),.85); n=normalize(n+vec3(h2(floor(vec2(f*40.)))-.5,0.)*.35); } }
    float pud=smoothstep(.6-uWet*.17,.64-uWet*.12,fbm(p*.85+21.)+(STYLE>=0?(.075-h0)*1.2:(.12-h0)*.6))*smoothstep(.1,.5,uWet); wet=clamp(max(uWet*.45,pud),0.,1.); float sn=cover(p)*float(STYLE<0); wet*=1.-sn*.9; pud*=1.-sn;
    vec2 rip=texture(tRip,uv).xy; n=normalize(mix(n,vec3(rip*.5,1.),pud*.93)+vec3(rip*.22*uWet,0.));
    alb*=mix(1.,.42,wet*.9); if(c.r<.1) wet=0.; rough=mix(rough,.09,pud); rough=mix(rough,rough*.55,wet*.8);
    if(sn>0.){ alb=mix(alb,vec3(.42,.49,.6)*(.86+.2*fbm(p*6.)),sn*.92); n=normalize(mix(n,vec3(-(fbm((p+vec2(.05,0))*2.3)-fbm(p*2.3))*3.,-(fbm((p+vec2(0,.05))*2.3)-fbm(p*2.3))*3.,1.),sn*.8)); own=vec3(.5,.6,.8)*step(.994,h1(floor(p*34.)))*pow(max(0.,sin(uT*.8+h1(floor(p*34.)+4.)*50.)),10.)*sn*(uDirCol.b+.1); }
    { vec3 mc=lin(mk.rgb/max(mk.a,.01)); mc*=1./(1.+max(0.,max(mc.r,max(mc.g,mc.b))-.25)*1.6); alb=mix(alb,mc,mk.a*.9); } if(c.r<.1){ alb=vec3(0); own=vec3(0); }
  } else { kind=1.; float fx=1.-fract(p.x),fy=1.-fract(p.y); vec3 fn=fx<fy?vec3(1,0,0):vec3(0,1,0);
    if(top){ vec2 q=p; const float e=.02; float h0=0.,hx=0.,hy=0.; for(int i=0;i<3;i++){ vec2 w=q+(i==1?vec2(e,0):i==2?vec2(0,e):vec2(0)); float v=fbm(w*4.)*.12+fbm(w*15.)*.03; if(i==0) h0=v; else if(i==1) hx=v; else hy=v; } n=vec3(-(hx-h0)/e*.7,-(hy-h0)/e*.7,1.);
      vec2 f=fract(p); float b=.075+.05*vn(p*9.); if(tall(cell(p+vec2(1,0)))<H-.05) n.x+=2.*smoothstep(b,0.,1.-f.x); if(tall(cell(p+vec2(0,1)))<H-.05) n.y+=2.*smoothstep(b,0.,1.-f.y); if(tall(cell(p-vec2(1,0)))<H-.05) n.x-=2.*smoothstep(b,0.,f.x); if(tall(cell(p-vec2(0,1)))<H-.05) n.y-=2.*smoothstep(b,0.,f.y); n=normalize(n);
      vec2 j=min(f,1.-f); alb=uW*(.55+.7*fbm(p*6.))*(STYLE==1||STYLE==2?1.:mix(.45,1.,smoothstep(.0,.035,min(j.x,j.y)+.02*vn(p*20.)))); if(STYLE==3) alb=vec3(.06,.032,.016)*(.6+.9*vn(p*vec2(3.,30.))); float mo=smoothstep(.5,.68,fbm(p*1.3+8.))*(STYLE>1?.3:1.); alb=mix(alb,vec3(.04,.058,.02)*(.5+fbm(p*17.)),mo*.7); rough=.8; }
    else { vec2 q=vec2(fx<fy?p.y:p.x+.37,z); const float e=.016; vec2 t; float h0=0.,hx=0.,hy=0.; for(int i=0;i<3;i++){ float v=faceH(q+(i==1?vec2(e,0):i==2?vec2(0,e):vec2(0)),t); if(i==0){ h0=v; id=t; } else if(i==1) hx=v; else hy=v; } vec3 tu=fx<fy?vec3(0,1,0):vec3(1,0,0); n=normalize(fn-(tu*(hx-h0)+vec3(0,0,1)*(hy-h0))/e*.75);
      if(STYLE==3&&H>.5){ float fr=fract(q.y*3.); vec3 wd=vec3(.075,.038,.018)*(.6+.8*vn(q*vec2(4.,60.))); float r=h1(id+1.); vec3 bk=r<.3?vec3(.16,.03,.025):r<.55?vec3(.03,.06,.1):r<.75?vec3(.12,.075,.025):r<.9?vec3(.035,.075,.04):vec3(.2,.17,.12); bk*=.6+.7*h1(id+6.); float band=smoothstep(.03,.0,abs(fr-.3))+smoothstep(.03,.0,abs(fr-.5)); bk=mix(bk,vec3(.4,.27,.08),band*step(.5,h1(id+8.))*.7); alb=fr<.1?wd:h0<0.?vec3(.006):bk; rough=.6; }
      else { alb=uW*(.5+.75*h1(id+3.))*(.6+.75*fbm(q*7.)); if(STYLE!=1&&STYLE!=2) alb*=mix(.25,1.,smoothstep(.02,.07,h0)); else alb=uW*(.35+1.1*fbm(q*6.)); float b2=STYLE==2?beam(q):0.; alb=mix(alb,vec3(.1,.055,.025)*(.5+.9*vn(q.y>.84?q*vec2(3.,40.):q*vec2(40.,3.))),b2);
        float drip=smoothstep(.45,.75,fbm(vec2(q.x*5.,q.y*.8)))*(.4+uWet)*(1.-b2); alb*=1.-.45*drip; float mo=smoothstep(.55,.8,fbm(q*2.+4.)+.35*(1.-z))*(STYLE==4||STYLE==2?.25:1.); alb=mix(alb,vec3(.03,.048,.016),mo*.6); rough=mix(.8,.3,drip*uWet); wet=drip*uWet*.3;
        if(STYLE==2&&b2<.5){ float ve=smoothstep(.045,.0,abs(fbm(q*1.6+3.)-.5))*smoothstep(.45,.65,vn(q*.7+floor(p.x+p.y))); vec3 cr=mix(vec3(.12,.45,1.),vec3(1.,.12,.3),step(.6,h1(floor(p*.25)))); own=cr*ve*(.22+.1*sin(uT*1.1+q.x*3.)); alb=mix(alb,cr*.3,ve); rough=mix(rough,.18,ve); }
        if(STYLE==1){ float gl=smoothstep(.62,.8,fbm(q*3.+9.)); own=vec3(.03,.5,.26)*gl*(.3+.12*sin(uT+q.x*4.)); }
        if(STYLE==4){ float w=fract(q.x*.25)*4.; if(w<.62&&w>.08&&h1(floor(vec2(q.x*.25,p.x+p.y)))<.5&&z>.18-.1*abs(w-.35)){ float fold=sin(w*34.)*.5+.5; alb=mix(vec3(.07,.018,.1),vec3(.12,.03,.16),fold); float em=smoothstep(.13,.11,abs(length(vec2(w-.35,(z-.6)*1.1))-.0)); alb=mix(alb,vec3(.4,.27,.07),em*step(.5,fract(length(vec2(w-.35,z-.6))*16.))); n=normalize(fn+tu*(cos(w*34.)*.35)); rough=.9; } } } } }
  float ao=1.; if(H<.01&&STYLE>=0){ float s=0.; for(int i=0;i<8;i++){ float a=float(i)*.785; s+=hgt(p+vec2(cos(a),sin(a))*(.25+.25*float(i%2))).r; } ao=1.-.6*s/5.3; } else if(kind>.5&&!top) ao=.45+.55*smoothstep(0.,.5,z);
  if(kind<.5){ vec4 hh=hgt(p); ao*=1.-max(.7*hh.g,.5*hh.b); }
  if(kind<.5) own+=lin(mk.rgb)*.13;
  alb=sqrt(max(alb,0.)); own=sqrt(max(own,0.)*.4);
  g=uvec4(b8(alb.r)|b8(alb.g)<<8|b8(alb.b)<<16|b8(rough)<<24, packSnorm2x16(n.xy), b8(own.r)|b8(own.g)<<8|b8(own.b)<<16|b8(wet)<<24, uint(clamp(z*.9,0.,1.)*4095.)|uint(kind)<<12|(n.z<0.?1u:0u)<<14|uint(clamp(ao,0.,1.)*63.)<<15|uint(clamp(seen,0.,1.)*63.)<<21|uint(clamp((shine-1.)*.5,0.,1.)*31.)<<27);
}`;
/** The figures, and the light on everything. */
export const LIT = HEAD + `
uniform highp usampler2D tG; uniform sampler2D tStand,tBase,tPuff,tBody,tShade; uniform vec4 uKnee; uniform int uCast; uniform float uWet,uLight,uSolid,uCover,uCloud; uniform vec3 uAmb,uDir,uDirCol;
uniform int uN; uniform vec4 uL[${NL}],uC[${NL}]; uniform vec2 uMapS,uWind;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
const vec3 KEY=vec3(-.27,.66,.70);
float ggx(vec3 n, vec3 l, float rough){ vec3 h=normalize(l+CAM); float a=rough*rough,a2=a*a,nh=max(dot(n,h),0.),d=nh*nh*(a2-1.)+1.; return a2/(3.1416*d*d)*max(dot(n,l),0.)*.25/mix(max(dot(n,l),.1),1.,.5); }
void main(){
  vec2 iso=isoOf(gl_FragCoord.xy), uv=gl_FragCoord.xy/uRes, su=vec2(uv.x,1.-uv.y); float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  ivec2 ip=ivec2(gl_FragCoord.xy); uvec4 gb=texelFetch(tG,ip,0); vec4 a0=vec4(gb.x&255u,gb.x>>8&255u,gb.x>>16&255u,gb.x>>24)/255.,a2=vec4(gb.z&255u,gb.z>>8&255u,gb.z>>16&255u,gb.z>>24)/255.; vec2 nx=unpackSnorm2x16(gb.y); float gz=float(gb.w&4095u)/4095./.9;
  vec3 alb=a0.rgb*a0.rgb,own=a2.rgb*a2.rgb*2.5; float rough=a0.a,wet=a2.a,ao=float(gb.w>>15&63u)/63.,seen=float(gb.w>>21&63u)/63.,shine=1.+float(gb.w>>27)/31.*2.,emi=0.,kind=float(gb.w>>12&3u),sg=(gb.w>>14&1u)==1u?-1.:1.; vec3 n=vec3(nx,sg*sqrt(max(0.,1.-dot(nx,nx)))),pos=vec3(at(iso,gz),gz);
  // whatever stands here. The drawing is flat, but its ink lines tell where one part ends and the next begins: every part becomes a cushion, the lines become creases.
  vec4 st=texture(tStand,su); vec3 soft=vec3(0); bool scen=false;
  if(st.a>.02){ vec4 b=texture(tBase,su); vec3 raw=st.rgb/max(st.a,.05),sa=lin(raw); float by=footOf(b,iso.y); if(b.a<.5) by=iso.y;
    float hh=max(0.,(by-iso.y)/PX), full=smoothstep(.55,.95,st.a), mx0=max(raw.r,max(raw.g,raw.b)), col=smoothstep(.1,.19,mx0);
    vec2 e=uView.z*1.3/uRes; vec4 pf=texture(tPuff,uv); float bd=texture(tBody,uv).r;
    vec2 g1=vec2(texture(tPuff,uv+vec2(e.x,0)).a-texture(tPuff,uv-vec2(e.x,0)).a,texture(tPuff,uv+vec2(0,e.y)).a-texture(tPuff,uv-vec2(0,e.y)).a);
    vec4 bx=texture(tBody,uv+vec2(e.x*2.,0))-texture(tBody,uv-vec2(e.x*2.,0)),byy=texture(tBody,uv+vec2(0,e.y*2.))-texture(tBody,uv-vec2(0,e.y*2.)); vec2 g2=vec2(bx.r+bx.g*.6,byy.r+byy.g*.6);
    vec2 loc=vec2(mod(iso.x-mod(b.b*255.+.5,128.)*.5+96.,64.)-32.,iso.y-by); float gr=fbm(loc*.42+3.); vec2 rub=vec2(fbm(loc*.42+vec2(3.6,3.))-gr,gr-fbm(loc*.42+vec2(3.,3.6)));
    bool pers=b.a>.5&&b.b<.499; vec2 nn=-g1*1.7-g2*2.3-(pers?0.:.6)*rub*col; nn/=max(1.,length(nn)*1.05); vec3 sn=normalize(RIGHT*nn.x+UP*nn.y+CAM*sqrt(max(0.,1.-dot(nn,nn))));
    vec3 fill=pf.rgb/max(pf.a,.03); float fm=max(fill.r,max(fill.g,fill.b)); vec3 crease=mix(vec3(.004),fill*min(.5,mix(.17,.055,smoothstep(.55,.9,bd))/max(fm,.001)),smoothstep(.02,.16,pf.a)); if(b.b<.5) crease*=.38; sa=mix(crease,sa,col); // eyes, brows and outlines of figures stay dark
    float mx=max(sa.r,max(sa.g,sa.b)),mn=min(sa.r,min(sa.g,sa.b)),sat=(mx-mn)/max(mx,.01); emi=smoothstep(.5,.95,mx)*smoothstep(.68,.8,sat)*full; // only fire and magic shine by themselves, faces do not
    // people and creatures are lit evenly, as they were drawn: a hard light only makes their faces pale and blotchy
    if(st.a>.5&&b.a>.5){ kind=2.; scen=b.b>.499; if(!scen){ sa*=mix(1./(1.+max(0.,mx-.25)*1.35),1.,emi); sa*=mix(1.,.9,smoothstep(.2,.34,sat)*smoothstep(.86,.74,sat)*smoothstep(.22,.4,mx)*step(sa.b,sa.g)*step(sa.g,sa.r)); sn=normalize(mix(sn,CAM,.92)); } pos=vec3(at(vec2(iso.x,by),0.),hh); n=sn; float metal=smoothstep(.42,.12,sat)*smoothstep(.1,.28,mx)*(1.-smoothstep(.6,.8,mx)); rough=mix(.62,.3,metal); shine=mix(.55,2.2,metal); sa*=mix((scen?.74+.52*gr:1.),.7,metal); ao=(.5+.5*smoothstep(0.,.7,hh))*mix(.5,1.,smoothstep(.35,.95,pf.a+.25*bd)); wet=0.; rough=mix(rough,rough*.6,uWet*uSolid); seen=max(seen,smoothstep(.2,.9,texture(tMap,pos.xy/uMapS).a)); }
    alb=mix(alb,sa,st.a); soft=lin(st.rgb)*(1.-full)*.16; if(st.a>.5) own=vec3(0); if(uCover>0.&&uSolid>.5&&st.a>.5) alb=mix(alb,vec3(.56,.64,.75),.8*uCover*smoothstep(.25,.75,nn.y)); }
  bool fig=kind>1.5,man=fig&&!scen; vec4 shd=vec4(0); bool gnd=kind<.5&&uCast>0; if(gnd){ shd=texture(tShade,uv); float dk=.8*shd.a*uSolid*(1.-.6*uCloud); for(int i=0;i<uCast&&i<uN;i++){ float q=min(1.,length(uL[i].xyz-pos)/uL[i].w); dk=max(dk,shd[i]*uC[i].a*(1.-q*q)); } ao*=1.-.55*dk; } float key=max(0.,dot(n,KEY)*.6+.4); vec3 amb=uAmb; if(man&&uSolid<.5&&uN>0){ float q=min(1.,length(uL[0].xyz-pos)/uL[0].w); q=1.-q*q; amb+=uC[0].rgb*.02*q*q; } vec3 col=alb*amb*ao*(man?2.28:fig?(.75+2.9*key*key)*1.25:.6+.4*n.z); vec3 v=pos+n*(fig?.0:.07); if(fig) v.z=max(v.z,.25);
  float wrap=scen?.6:fig?.16:0., own2=scen?1.1:fig?.5:.25, rim=fig?pow(1.-max(dot(n,CAM),0.),2.5):0.; if(man) rim*=.1; col+=amb*rim*(.5+.5*n.z)*(alb+.03)*2.2;
  { float nl=max(0.,(dot(n,uDir)+wrap)/(1.+wrap)); if(nl>0.&&uDirCol.b>.001){ FG=gnd?0.:1.; float sh=(1.-.9*shd.a*uSolid)*block(v.xy,v.z,v.xy+uDir.xy*2.2,v.z+uDir.z*2.2,jit,SUNSTEPS,own2); sh*=mix(1.,smoothstep(.3,.62,fbm(pos.xy*.13+uT*(.02+uWind*.05))),uCloud); col+=uDirCol*sh*(alb*nl+ggx(n,uDir,rough)*.06*shine*(1.+wet*3.)); } }
  for(int i=0;i<uN;i++){ vec3 d=uL[i].xyz-v; float R=uL[i].w,q=length(d); if(q>R) continue; vec3 l=d/q; float a=1.-q*q/(R*R); a*=a; a/=(fig?1.4:.42)+q*q*.28; float nl=max(0.,(dot(n,l)+wrap)/(1.+wrap)); float sh=1.; if(uC[i].a>.01&&a>.003&&(nl>0.||fig)){ bool has=gnd&&i<uCast; FG=has?0.:1.; sh=mix(1.,block(v.xy,v.z,uL[i].xy,uL[i].z,jit,i<2?SH1:SH2,own2)*(has?1.-.94*shd[i]:1.),uC[i].a); }
    vec3 e=uC[i].rgb*a*sh*uLight; if(man&&i==0) e*=.4; if(scen) e*=.75; col+=e*alb*nl*(fig&&!man?1.3:1.); col+=e*min(ggx(n,l,rough)*mix(.05,.2,wet)*shine*(man?.05:fig?.8:1.),.7); col+=e*rim*max(0.,dot(l,n)+.2)*(alb+.04)*1.6; }
  { float m=max(col.r,max(col.g,col.b)); col*=1./(1.+max(0.,m-(fig?uKnee.z:uKnee.x))*(fig?uKnee.w:uKnee.y)); if(man){ float g=dot(col,vec3(.3,.59,.11)); col=max(vec3(0),mix(vec3(g),col,mix(1.02,1.35,uSolid)))*.8; } }
  col+=alb*emi*1.5+soft*.8+own;
  o0=vec4(col*seen,wet); o1=vec4(n.x,n.y,kind,pos.z);
}`;
export { SOFT } from './shade.js';
/** What the ink encloses, in half size: colour and "not a line". Blurred a little it is a cushion for every part, blurred a lot the body as a whole. */
export const MASK = HEAD + `
uniform sampler2D tStand; uniform float uBody; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy/uRes, su=vec2(uv.x,1.-uv.y), d=.25/uRes; vec4 s=vec4(0),b=vec4(0); for(int i=0;i<4;i++){ vec4 t=texture(tStand,su+vec2(i%2==0?-d.x:d.x,i<2?-d.y:d.y)); vec3 r=t.rgb/max(t.a,.05); float m=t.a*smoothstep(.1,.19,max(r.r,max(r.g,r.b))); s+=vec4(lin(r)*m,m); b+=vec4(smoothstep(.4,.8,t.a),m,0,0); } o=(uBody>.5?b:s)*.25; }`;
export const BLUR = `precision highp float; uniform sampler2D tA; uniform vec2 uPx; uniform vec2 uDirB; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uPx; vec4 s=vec4(0); float w=0.; for(int i=-5;i<=5;i++){ float k=exp(-float(i*i)*.1); s+=texture(tA,u+uDirB*uPx*float(i))*k; w+=k; } o=s/w; }`;
/** Where there is anything to mirror, roughly, one dot for eight by eight: does a figure or thing stand here, is there a wall, and from which height to which. NEAR counts, WIDE then looks as far around as five steps of a mirrored ray can reach. */
export const NEAR = `precision highp float; precision highp int; uniform sampler2D tStand,tNor; out vec4 o;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy)*8,n=textureSize(tNor,0)-1,t=textureSize(tStand,0)-1; vec4 r=vec4(0.,0.,9.,-9.); for(int y=0;y<8;y+=1) for(int x=0;x<8;x+=1){ ivec2 q=min(c+ivec2(x,y),n); r.r=max(r.r,texelFetch(tStand,ivec2(min(q.x,t.x),clamp(t.y-q.y,0,t.y)),0).a); vec2 w=texelFetch(tNor,q,0).zw; r.g=max(r.g,w.x); r.b=min(r.b,w.y); r.a=max(r.a,w.y); } o=r; }`;
export const WIDE = `precision highp float; precision highp int; uniform sampler2D tA; uniform vec3 uView; out vec4 o;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy),n=textureSize(tA,0)-1,k=ivec2(ceil((vec2(3.4,6.8)*uView.z+2.)/8.)); vec4 r=vec4(0.,0.,9.,-9.); for(int y=-k.y;y<=k.y;y++) for(int x=-k.x;x<=k.x;x++){ vec4 e=texelFetch(tA,clamp(c+ivec2(x,y),ivec2(0),n),0); r=vec4(max(r.rg,e.rg),min(r.b,e.b),max(r.a,e.a)); } o=r; }`;
/** Puddles and wet stone mirror what stands behind them. */
export const REF = HEAD + `
uniform sampler2D tLit,tNor,tStand,tBase,tGlow,tNear; out vec4 o; uniform float uSolid; uniform vec3 uAmb,uGlow;
void main(){ vec2 uv=gl_FragCoord.xy/uRes, su=vec2(uv.x,1.-uv.y); vec4 a=texture(tLit,uv), n=texture(tNor,uv); vec3 col=a.rgb;
#if MIRROR
  if(n.z<.5&&a.a>.08){ vec2 iso=isoOf(gl_FragCoord.xy); vec2 bend=vec2(n.x-n.y,(n.x+n.y))*vec2(26.,12.)*(1.05-a.a*.5); vec3 r=vec3(0); float hit=0.;
    ivec2 nm=textureSize(tNear,0)-1;
    // five steps at a time: only where the rough picture says that there is something to mirror are they really taken
    for(int j=1;j<MIRROR&&hit<.5;j+=5){ { float s=float(j+2)*2.6,z=s*.5/PX; vec2 q=iso+bend*(s/60.)-vec2(0,s); vec2 f=vec2(q.x*uView.z+uView.x,uRes.y-(q.y*uView.z+uView.y)); vec4 e=texelFetch(tNear,clamp(ivec2(floor(f/8.)),ivec2(0),nm),0); if(e.r<=.6&&(uSolid>.5||e.g<.5||z+.15<e.b||z-.15>e.a)) continue; }
    for(int i=j;i<min(j+5,MIRROR);i++){ float s=float(i)*2.6; vec2 q=iso+bend*(s/60.)-vec2(0,s); vec2 f=vec2(q.x*uView.z+uView.x,uRes.y-(q.y*uView.z+uView.y)); vec2 w=f/uRes; if(w.y>1.||w.x<0.||w.x>1.) break; vec2 wu=vec2(w.x,1.-w.y);
      vec4 st=textureLod(tStand,wu,0.); if(st.a>.6){ vec4 b=textureLod(tBase,wu,0.); float by=footOf(b,iso.y); if(b.a>.5&&abs(by-(iso.y-s*.5))<3.2){ r=textureLod(tLit,w,0.).rgb; hit=1.; break; } }
      if(uSolid<.5){ float z=s*.5/PX; vec4 m=textureLod(tNor,w,0.); if(m.z>.5&&m.z<1.5&&abs(m.w-z)<.07){ r=textureLod(tLit,w,0.).rgb; hit=1.; break; } } } }
    float fr=mix(.12,.62,a.a*a.a); if(hit<.5) r=uAmb*.07*(uSolid+.2); col=mix(col,col*.75+r*1.15,fr*step(.5,hit))+r*fr*(1.-hit); }
#endif
  vec4 g=texture(tGlow,su); if(n.z>1.5) g*=uGlow.x; vec3 gl=lin(g.rgb)*uGlow.y; float gm=max(gl.r,max(gl.g,gl.b)); gl*=1./(1.+gm*.35); col=col*(1.-g.a*.45)+gl; o=vec4(col,1); }`;
export const VOL = HEAD + `
uniform sampler2D tNor; uniform int uN; uniform vec4 uL[${NL}]; uniform vec4 uC[${NL}]; uniform float uFog,uSolid; uniform vec3 uDirCol,uAmb; uniform vec2 uWind; out vec4 o;
void main(){ vec2 iso=isoOf(gl_FragCoord.xy); vec4 n=texture(tNor,gl_FragCoord.xy/uRes); float z0=n.w; float jit=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583)))); vec3 s=vec3(0); float den=0.;
  for(int i=0;i<AIR;i++){ float z=z0+(float(i)+jit)/float(AIR)*(1.9-z0); vec2 p=at(iso,z); float f=smoothstep(.25,.8,fbm(p*.55+vec2(.09,-.05)*uT-uWind*uT*.6+z*.4)); float d=(.25+1.5*f)*exp(-z*1.1); den+=d; vec3 e=uAmb*.35+uDirCol*.05; for(int k=0;k<uN&&k<6;k++){ vec3 L=uL[k].xyz-vec3(p,z); float q=length(L),R=uL[k].w; if(q>R) continue; float a=1.-q/R; a*=a; float sh=uC[k].a>.01?mix(1.,block(p,z,uL[k].xy,uL[k].z,jit,AIR,.25),uC[k].a):1.; e+=uC[k].rgb*a*sh/(.6+q*q*.5); } s+=e*d; }
  o=vec4(s/float(AIR)*uFog*.2,den/float(AIR)*uFog*.12); }`;
export const DOWN = `precision highp float; uniform sampler2D tA; uniform vec2 uPx; uniform float uK; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uPx; vec4 s=vec4(0); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(tA,u+vec2(x,y)*uPx*.75)*(x==0&&y==0?.25:x==0||y==0?.125:.0625); if(uK>0.){ float l=max(s.r,max(s.g,s.b)); s*=max(0.,l-uK)/max(l,.001); } s.rgb=min(s.rgb,vec3(6)); o=s; }`;
export const FIN = HEAD + `
uniform sampler2D tA,tV,tB1,tB2,tB3,tB4,tNor; uniform vec3 uGlow; uniform float uBloom,uExp,uSat,uCool,uWarm,uGrey,uCold; out vec4 o;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 uv=gl_FragCoord.xy/uRes;
  vec3 c=texture(tA,uv).rgb; vec4 v=texture(tV,uv); float veil=mix(1.,uGlow.z,smoothstep(1.2,1.9,texture(tNor,uv).z)); c=c*(1.-clamp(v.a,0.,.8)*veil)+v.rgb*veil; vec3 b=texture(tB1,uv).rgb*.3+texture(tB2,uv).rgb*.3+texture(tB3,uv).rgb*.25+texture(tB4,uv).rgb*.3; c+=b*uBloom*veil;
  c*=uExp; { float m=max(c.r,max(c.g,c.b)); c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),smoothstep(.9,8.,m)*.5); c*=1./(1.+max(0.,m-.8)*.42); } float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,uSat*(1.-uGrey*.9)*(1.-uCold*.6)),0.); c=mix(c,c*vec3(.78,.95,1.28)+vec3(.0,.0008,.003),clamp(uCool*smoothstep(.5,.0,l)+uCold*.8,0.,1.)); c=mix(c,c*vec3(1.12,.97,.86),uWarm*.7); c*=1.-uGrey*.45; c=aces(c); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.22);
  vec2 q=uv-.5; c*=1.-smoothstep(.28,.85,length(q*vec2(1.05,1.)))*.72; c+=(h1(gl_FragCoord.xy)-.5)*.014; o=vec4(c,1); }`;

/** The weather. Every drop, flake, leaf or spark is a thing with a place in the world: it falls to one spot on the ground (or on a head, or on a wall), and what stands in front hides it.
 *  uMode 0: in the air. 1: the splash where a drop has landed. 2: the ring it leaves in the puddle. */
export const SKY_VS = HEAD + `
uniform int uKind,uMode,uN; uniform vec4 uL[${NL}],uC[${NL}]; uniform vec2 uCam,uSpan,uWind,uMapS; uniform vec3 uAmb,uDirCol,uTint; uniform float uFlash,uSolid;
out vec2 q; out float vz; flat out vec4 tint; flat out float life; flat out float seed; flat out int form;
void main(){ int c=gl_VertexID; vec2 k=vec2(c==1||c==2||c==4,c==2||c==4||c==5); float id=float(gl_InstanceID); vec2 own=h2(vec2(id*1.7+.3,id*.37+5.)); bool drip=uKind==5;
  float T=uKind==0?1.1:uKind==1?6.5:uKind==2?4.:uKind==3?7.:uKind==4?5.5:1.6+own.x*2.6; float u=uT/T+h1(vec2(id,7.7)),cyc=mod(floor(u),991.),f=fract(u); if(drip) f=min(1.,f*T/1.1);
  vec2 r=drip?own:h2(vec2(id*1.7+.3,cyc*3.1+.7)), g0=uCam-uSpan*.5+vec2(0,70), iso=g0+mod(r*uSpan-g0,uSpan), p=at(iso,0.);
  ivec2 ci=ivec2(floor(p)); vec4 m=ci.x<0||ci.y<0||ci.x>=int(uMapS.x)||ci.y>=int(uMapS.y)?vec4(0):texelFetch(tMap,ci,0); vec4 h=hgt(p); float gz=max(h.r>.5?1.:h.r*1.5,max(h.g,h.b)*1.15); if(drip&&m.r>.5) m=vec4(0);
  float z=0.,al=0.,sz=1.,len=0.,s=0.; vec2 off=vec2(0); form=0; vec3 col=vec3(1);
  const float LAND=.3;
  if(uKind==0||drip){ float a=f/LAND; if(uMode==0){ z=mix(drip?4.5:9.,gz,drip?a*a:a); al=step(a,1.)*smoothstep(0.,.15,a); len=drip?.16+a*.3:.8; off=uWind*(z-gz); } else { s=(f-LAND)/(uMode==1?.2:.7); al=step(0.,s)*step(s,1.); z=gz; if(uMode==2&&gz>.12) al=0.; } col=vec3(.62,.72,.85); }
  else if(uKind==1){ float a=min(1.,f/.8); z=mix(6.5,gz+.02,a); off=uWind*(z-gz)+vec2(sin(uT*1.1+id),cos(uT*.9+id*2.))*.16*(1.-a*a); al=smoothstep(0.,.08,f)*(1.-smoothstep(.86,1.,f)); sz=1.1+1.5*own.y; form=1; }
  else if(uKind==2){ z=.05+f*(1.6+2.2*own.x); off=vec2(sin(uT*1.3+id),cos(uT*1.7+id*3.))*.22*f+uWind*z; al=sin(f*3.14)*(.5+.5*sin(uT*9.+id*4.)); sz=.8+.9*own.y; form=1; }
  else if(uKind==3){ z=.15+own.x*1.7+sin(uT*.5+id)*.15; off=vec2(sin(uT*.23+id),cos(uT*.31+id*3.))*.6+uWind*(f-.5)*6.; al=sin(f*3.14)*(.55+.45*sin(uT*(1.+own.y)+id*7.)); sz=.8+1.1*own.y; form=1; }
  else { float a=min(1.,f/.85); z=mix(3.6,gz+.03,a); off=(uWind*2.2+vec2(.3,-.2))*(z-gz)+vec2(sin(uT*2.+id),cos(uT*1.6+id))*.25*(1.-a); al=smoothstep(0.,.1,f)*(1.-smoothstep(.93,1.,f)); sz=3.4+1.4*own.y; form=2; col=mix(vec3(.55,.2,.05),vec3(.5,.36,.08),own.x); s=(1.-a)*uT*5.+id; }
  vec3 P=vec3(p+off,z); vec3 li=uAmb*1.2+uDirCol*.5+uFlash*.6; for(int i=0;i<uN&&i<9;i++){ vec3 d=uL[i].xyz-P; float R=uL[i].w,qq=dot(d,d); if(qq>R*R) continue; float a=1.-qq/(R*R); li+=uC[i].rgb*a*a/(.7+qq*.35); }
  if(uKind==2) li=vec3(1); if(uKind==3) li=li*.8+.35; tint=vec4(col*uTint*li,al*smoothstep(.3,.9,m.a)*(m.r>0.?1.:0.)); life=s; seed=fract(id*.618+cyc*.31);
  float K=uView.z; vec2 A=fragOf(P), fr; vz=z;
  if(uMode==2){ const float R=.36; q=(k-.5)*2.*R; fr=fragOf(vec3(p+q,0)); }
  else if(uMode==1){ q=k*2.-1.; fr=A+vec2(q.x*6.5,(q.y+.55)*6.5)*K; vz=z+.12; form=3; }
  else if(form==0){ vec2 B=fragOf(P+vec3(uWind*len,len)), d=normalize(B-A+vec2(0,.001)); q=vec2(k.x*2.-1.,k.y); fr=mix(A,B,k.y)+vec2(d.y,-d.x)*q.x*max(.62*K,.8); vz=z+len*k.y; }
  else { q=k*2.-1.; vec2 w=q*sz*K; if(form==2){ float a=s; w=vec2(cos(a*.7),sin(a*.7))*q.x*sz*K+vec2(-sin(a*.7),cos(a*.7))*q.y*sz*.55*K*(.25+.75*abs(cos(a))); } fr=A+w; }
  gl_Position=tint.a<=.001?vec4(2,2,0,1):vec4(fr/uRes*2.-1.,0,1);
}`;
export const SKY = `precision highp float; precision highp int; uniform sampler2D tNor; uniform vec2 uRes; uniform float uPower; in vec2 q; in float vz; flat in vec4 tint; flat in float life; flat in float seed; flat in int form; out vec4 o;
void main(){ float z0=texture(tNor,gl_FragCoord.xy/uRes).w; if(vz<z0-.09) discard; float a=0.,cov=0.;
  if(form==0) a=(1.-q.x*q.x)*(1.-q.y)*.5;
  else if(form==1) a=smoothstep(1.,.1,length(q));
  else if(form==2){ float d=length(q*vec2(1.,1.+.8*q.x*q.x)); a=smoothstep(1.,.8,d)*(1.-.4*smoothstep(.12,.0,abs(q.y))); cov=a; }
  else { float s=life; for(int i=0;i<6;i++){ float k=float(i),r1=fract(sin(k*12.9+seed*78.2)*43758.5),r2=fract(sin(k*39.3+seed*11.1)*24634.6); vec2 c=vec2((r1-.5)*2.*s*.95,-.55+(.5+r2)*4.*s*(1.-s*(.75+.5*r2))*.62); a+=smoothstep(.15,.03,distance(q,c))*step(-.6,c.y); } a+=smoothstep(.16,.0,abs(length(vec2(q.x,(q.y+.55)*2.1))-s*.6))*.3; a*=(1.-s)*.75; }
  o=vec4(tint.rgb*a*tint.a*uPower,cov*tint.a); }`;
export const RING = `precision highp float; precision highp int; in vec2 q; in float vz; flat in vec4 tint; flat in float life; flat in int form; out vec4 o; void main(){ float d=length(q),r=life*.33; float w=sin((d-r)*75.)*smoothstep(.085,0.,abs(d-r))*(1.-life)*tint.a; o=vec4(q/max(d,.004)*w,0,0); }`;
