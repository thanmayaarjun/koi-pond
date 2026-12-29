export const SPRITE_VS = `#version 300 es
layout(location=0) in vec2 aPos; layout(location=1) in vec2 aUv;
uniform vec2 uRes; uniform float uFlip; out vec2 vUv;
void main(){ vUv=aUv; vec2 c=aPos/uRes*2.-1.; gl_Position=vec4(c.x,-c.y*uFlip,0.,1.); }`;

export const SPRITE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec3 uTint; uniform float uAlpha, uLod, uFin, uFloor; uniform vec4 uFlat;
void main(){
  if(uFloor>.5){ // soften the pebbles, then colour them with the water
    vec3 t=textureLod(uTex,vUv,uLod).rgb; float l=dot(t,vec3(.3,.55,.15));
    o=vec4(uTint*(.62+.85*mix(l,.47,.45))*mix(vec3(1.),t/max(l,.05),.5),1.); o.rgb=mix(o.rgb,uFlat.rgb,uFlat.a); return;
  }
  vec4 t=uLod>0.?textureLod(uTex,vUv,uLod):texture(uTex,vUv); // premultiplied
  if(uLod>0.){ vec2 e=smoothstep(vec2(-.14),vec2(.08),vUv)*smoothstep(vec2(-.14),vec2(.08),1.-vUv); t*=e.x*e.y; } // feather shadow edges
  if(uFin>.5){ // fins and tail fade to 20% at the tips
    float side=smoothstep(.36,.95,abs(vUv.y-.5)*2.), tail=smoothstep(.56,1.,vUv.x);
    t*=1.-.8*max(side,tail);
  }
  o=mix(vec4(t.rgb*uTint,t.a),vec4(uFlat.rgb*t.a,t.a),uFlat.a)*uAlpha;
}`;

export const WATER_VS = `#version 300 es
layout(location=0) in vec2 aPos; out vec2 vP; uniform vec2 uRes;
void main(){ vec2 c=aPos*2.-1.; vP=vec2(aPos.x,1.-aPos.y)*uRes; gl_Position=vec4(c,0.,1.); }`;

export const WATER_FS = `#version 300 es
precision highp float;
in vec2 vP; out vec4 o;
uniform sampler2D uScene; uniform vec2 uRes; uniform float uT;
uniform vec4 uRip[10]; uniform int uRipN;
uniform vec3 uDeep, uLight, uMoonCol; uniform float uCaustic, uScrim, uVig; uniform vec3 uMoon;
float web(vec2 q,float t){
  q+=.65*sin(q.yx*1.25+vec2(t*.62,t*.47)); q+=.42*sin(q.yx*2.2-vec2(t*.4,-t*.53)); q+=.2*sin(q.yx*4.1+t*.7);
  float a=abs(sin(q.x)+sin(q.y))*.5; return pow(1.-a,9.);
}
float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
void main(){
  vec2 p=vP;
  vec2 n=vec2(sin(p.y*.021+uT*.7)+sin((p.x+p.y)*.013-uT*.5), sin(p.x*.019-uT*.6)+sin((p.x-p.y)*.015+uT*.55))*1.15;
  float glint=0.;
  for(int i=0;i<uRipN;i++){
    vec4 r=uRip[i]; vec2 d=p-r.xy; float l=length(d)+.001, front=l-r.z*135.;
    float w=exp(-front*front/1900.)*exp(-r.z*1.05)*r.w, s=cos(front*.15)*w;
    n+=d/l*s*13.; glint+=s*(.5-.5*d.y/l);
  }
  vec2 uv=(p+n)/uRes; vec3 c=texture(uScene,vec2(uv.x,1.-uv.y)).rgb;
  float ca=web((p+n*2.2)*.0135,uT)*.7+web((p.yx+n*2.)*.0088+4.,uT*.8)*.6;
  c+=uLight*ca*uCaustic*(.35+c);
  vec2 q=p/uRes-.5;
  float mid=exp(-dot(q*vec2(1.9,4.6),q*vec2(1.9,4.6))*2.2);
  c=mix(c,uDeep,mid*uScrim);
  c=mix(c,uDeep*.8,smoothstep(.32,.86,length(q*vec2(1.,.95)))*uVig);
  c+=uLight*glint*.3;
  // slow flecks of light on the surface
  vec2 fp=p/170.+vec2(uT*.025,uT*.04), id=floor(fp), fl=fract(fp)-.25-.5*vec2(hash(id),hash(id+9.)); fl=vec2(fl.x+fl.y,fl.y-fl.x);
  c+=uLight*exp(-dot(fl*vec2(75.,17.),fl*vec2(75.,17.)))*(.5+.5*sin(uT*.6+hash(id+3.)*40.))*.2;
  // the moon lies on the surface, so ripples pull it apart
  vec2 m=(p+n*vec2(2.6,1.3)-uMoon.xy)/uMoon.z; float md=length(m);
  float disc=1.-smoothstep(.93,1.03,md), sea=noise(m*1.5+7.)*.7+noise(m*3.1+2.)*.3;
  float halo=exp(-max(md-1.,0.)*1.55)*.34;
  c=mix(c,uMoonCol*(1.-.2*smoothstep(.3,.8,sea)),disc*.86)+uMoonCol*halo*(1.-disc)*.62;
  c+=(hash(p)-.5)/160.;
  o=vec4(c,1.);
}`;
