// EFFECTS.JS
// The realistic smoke, fire, rain and light. These are "shaders": tiny programs
// (the code inside the backticks) that the graphics card runs for every pixel.
// script.js only uses two functions from here: setBackground and playTransition.

const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// random numbers and cloudy noise, used by both shaders below
const noiseCode = `
precision highp float;
uniform vec2 size; uniform float time; uniform float scroll; uniform float speed; uniform float progress; uniform int kind;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float cloud(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return v; }
float smoke(vec2 p,float t){ vec2 q=vec2(cloud(p+t*.10),cloud(p+vec2(5.2,1.3)-t*.08)); return cloud(p+2.2*q+t*.05); }
`;

const backgroundCode = noiseCode + `
// round glowing specks. fall is how they drift, blur makes them look out of focus
float specks(vec2 p,float scale,float amount,float r,float soft){ vec2 g=p*scale,i=floor(g),f=fract(g)-.5; float h=hash(i);
  if(h>amount) return 0.; vec2 o=(vec2(hash(i+3.1),hash(i+7.7))-.5)*.6;
  return smoothstep(r,r*soft,length(f-o))*(.55+.45*sin(time*(.5+h*20.)+h*90.)); }
float rain(vec2 p,float scale,float s){ p.x+=p.y*.08; vec2 g=vec2(p.x*scale,p.y*scale*.05+time*s); g.y+=hash(vec2(floor(g.x),1.))*20.; float h=hash(floor(g));
  return step(.72,h)*smoothstep(.09,0.,abs(fract(g.x)-.5))*smoothstep(0.,.7,fract(g.y))*smoothstep(1.,.8,fract(g.y)); }
void main(){
  vec2 uv=gl_FragCoord.xy/size; vec2 p=uv*vec2(size.x/size.y,1.); vec3 c=vec3(0.); float s=scroll;
  vec2 far=p-vec2(0.,s*.12), mid=p-vec2(0.,s*.3), near=p-vec2(0.,s*.6);
  if(kind==0){ // Marvel: red and blue smoke with sparks floating up
    float a=smoke(far*1.6,time), b=smoke(mid*2.+9.,time*1.2);
    c=vec3(.42,.035,.03)*pow(a,2.)*2.1*smoothstep(1.3,.1,uv.x)+vec3(.03,.09,.3)*pow(b,2.)*2.*smoothstep(-.1,1.,uv.x);
    for(int i=0;i<3;i++){ float k=float(i); c+=vec3(1.,.42,.12)*specks(near*(1.+k*.2)-vec2(sin(time*.3+k)*.05,time*(.05+k*.03)),9.+k*5.,.13,.07,.1)*.8; }
  } else if(kind==1){ // Star Wars: deep space
    float n=smoke(far*1.3+3.,time*.25); c=vec3(.05,.10,.21)*pow(n,2.)*2.4+vec3(.22,.08,.05)*pow(cloud(far*2.+20.),4.)*2.5;
    float stretch=1./(1.+speed*.5);
    for(int i=0;i<4;i++){ float k=float(i); vec2 q=p-vec2(time*.002*k,s*(.06+.14*k)); q.y*=stretch; c+=mix(vec3(.75,.85,1.),vec3(1.,.85,.65),hash(vec2(k,2.)))*specks(q+k*3.7,30.-k*5.,.22,.05+.012*k,.0)*(.45+.2*k); }
  } else if(kind==2){ // Batman: rain at night with blurry city lights and distant lightning
    float n=smoke(far*1.4+vec2(time*.03,0.),time); c=mix(vec3(.012,.018,.026),vec3(.12,.15,.18),pow(n,1.6));
    float low=smoothstep(.75,.0,uv.y-s*.12); c+=vec3(.9,.5,.2)*specks(far+2.,5.,.3,.24,.75)*.13*low+vec3(.45,.6,.85)*specks(far*1.3+7.,6.,.22,.2,.75)*.12*low;
    float beat=floor(time/7.), f=fract(time/7.)*7.; c+=vec3(.35,.42,.55)*exp(-f*2.6)*step(.45,hash(vec2(beat,4.)))*pow(cloud(far*2.+beat),2.)*uv.y;
    c+=vec3(.55,.62,.72)*(rain(near,42.,1.7)*.2+rain(mid+3.,70.,1.3)*.11);
  } else if(kind==3){ // Harry Potter: candle light and dust in a dark hall
    float n=smoke(far*1.5+4.,time*.6); c=vec3(.03,.035,.07)+vec3(.24,.13,.04)*pow(n,2.)*1.6*(1.1-uv.y);
    c+=vec3(1.,.62,.24)*(specks(far+vec2(0.,sin(time*.4)*.01),4.,.36,.2,.35)*.22+specks(mid*1.1+5.,6.,.3,.10,.2)*.42);
    c+=vec3(1.,.8,.5)*specks(near-vec2(time*.01,-time*.012),16.,.2,.05,.1)*.5;
  } else if(kind==4){ // Jurassic: wet jungle mist with light through the trees
    float n=smoke(far*vec2(1.2,2.2)+vec2(time*.03,0.),time); c=mix(vec3(.01,.026,.018),vec3(.15,.23,.17),pow(n,1.8)*1.3);
    float a=atan(p.x-size.x/size.y*.75,1.35-uv.y); float rays=pow(cloud(vec2(a*9.,time*.05)),2.)*smoothstep(-.1,1.1,uv.y); c+=vec3(.35,.42,.26)*rays*.6;
    float leaves=smoothstep(.5,.62,cloud(near*vec2(3.,3.)+30.)+ .42*abs(uv.x-.5)*1.4-.12); c*=1.-.8*leaves;
    c+=vec3(.6,.7,.62)*rain(near,55.,1.5)*.13;
  } else { // Halloween: orange fog and embers
    float n=smoke(far*vec2(1.2,2.)+vec2(time*.04,0.),time); c=vec3(.42,.15,.025)*pow(n,2.)*1.9*smoothstep(1.15,-.1,uv.y)+vec3(.02,.016,.02);
    vec2 m=p-vec2(size.x/size.y*.78,.8-s*.05); c+=vec3(.5,.28,.12)*(.05/(length(m)+.12))*(.5+n*.6);
    for(int i=0;i<2;i++){ float k=float(i); c+=vec3(1.,.4,.08)*specks(near-vec2(sin(time*.4+k)*.06,time*(.05+k*.04)),10.+k*7.,.12,.06,.1); }
  }
  c*=1.35*(1.-.45*pow(length(uv-.5)*1.25,2.)); // darker corners, like a camera
  c+=(hash(gl_FragCoord.xy+fract(time))-.5)*.022; // film grain
  gl_FragColor=vec4(c,1.);
}`;

const transitionCode = noiseCode + `
// ---- where the lightsaber is at a moment in time ----
float ease(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
vec2 saberAim(float t){ float up=1.72+.05*sin(t*40.), back=1.28, swing=2.95; float g=mix(up,back,ease(.17,.255,t)); g=mix(g,swing,ease(.262,.37,t)); return vec2(cos(g),sin(g)); }
void saber(float t,float w,out vec2 T,out vec2 H){ float L=.70; vec2 aim=saberAim(t); vec2 rest=vec2(w*.74,.235),ready=vec2(w*1.02,.735)-vec2(cos(1.28),sin(1.28))*L; H=mix(rest,ready,ease(.17,.255,t));
  float q=clamp((t-.27)/.085,-.1,1.6); if(t>.262){ float X=1.-q; vec2 tip=vec2(X*w,.28+.44*X); H=mix(H,tip-aim*L,ease(.262,.274,t)); }
  T=H+aim*L*ease(.075,.125,t); }
// ---- the shape of the axe: a distance to its surface from any point ----
float box(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
float axe(vec3 p){ float wrap=.004*sin(p.y*95.+atan(p.x,p.z)); vec3 h=p; h.y-=clamp(h.y,-1.15,.80); h.x+=.02*sin(p.y*2.2); float d=length(h)-.050-wrap*step(p.y,.2); d=min(d,length((p-vec3(0.,-1.17,0.))*vec3(1.,1.4,1.))-.075);
  float blade=length(p.xy-vec2(.12,.62))-.62; blade=max(blade,-(length(p.xy-vec2(.30,1.27))-.44)); blade=max(blade,-(length(p.xy-vec2(.27,-.02))-.43)); blade=max(blade,.04-p.x); float thick=.075*pow(clamp(1.-p.x/.75,0.,1.),.8)+.003; thick-=.010*smoothstep(.02,.0,abs(blade+.10)); blade=max(blade,abs(p.z)-thick);
  d=min(d,blade*.8); d=min(d,box(p-vec3(-.02,.62,0.),vec3(.095,.17,.085))-.012); vec3 k=p-vec3(-.235,.62,0.); float taper=.12-.05*clamp(-k.x*4.+.4,0.,1.); d=min(d,box(k,vec3(.15,taper,taper*.72))-.010); return d; }
mat3 axeTurn(float u){ float s=(1.-u)*-21.+.95, y=mix(.55,1.12,u); float cs=cos(s),sn=sin(s),cy=cos(y),sy=sin(y); return mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy)*mat3(cs,sn,0., -sn,cs,0., 0.,0.,1.); }
float toLine(vec2 p,vec2 a,vec2 b){ vec2 pa=p-a,ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }
void main(){
  vec2 uv=gl_FragCoord.xy/size; float w=size.x/size.y; vec2 p=uv*vec2(w,1.); vec3 c=vec3(0.); float a=0.;
  if(kind==1){ // lightsaber: the room goes dark, it ignites, then it cuts
    float D=.80*smoothstep(0.,.07,progress)*(1.-smoothstep(.46,.72,progress)); float light=0.; vec3 glow=vec3(0.); float near=9.;
    float jit=hash(gl_FragCoord.xy+fract(time)); for(int i=0;i<24;i++){ // 24 moments in time added together make real motion blur
      vec2 T,H; saber(progress-.011*(float(i)+jit)/24.,w,T,H); float d=toLine(p,H,T); near=min(near,d); float hum=1.+.07*sin(time*83.)+.05*noise(vec2(time*31.,2.));
      vec3 g=vec3(.93,.97,1.)*smoothstep(.0135,.0085,d)*1.5+vec3(.10,.34,1.)*(exp(-d*62.)*1.5+exp(-d*19.)*.55+exp(-d*6.)*.17)*hum; float lit=step(.004,length(T-H)); glow+=g*lit/24.; light+=exp(-d*2.6)*lit/24.; }
    c=glow; vec2 T,H; saber(progress,w,T,H);
    vec2 ax=normalize(saberAim(progress)); vec2 hq=p-H; float al=-dot(hq,ax),ac=dot(hq,vec2(-ax.y,ax.x)); // the metal handle
    float body=step(-.012,al)*step(al,.235); float rad=.0185+.004*step(al,.018)+.0025*step(.205,al); float inside=body*smoothstep(rad,rad-.0016,abs(ac)); float show=1.-smoothstep(.36,.40,progress);
    float u=ac/rad; vec3 metal=vec3(.045)+vec3(.55,.58,.62)*pow(max(0.,1.-abs(u+.38)*1.9),2.)+vec3(.12,.2,.42)*pow(max(0.,u),2.)*1.2; float grip=step(.085,al)*step(al,.2); metal=mix(metal,metal*.16*(.35+step(.42,fract(al*62.))),grip); metal*=1.-.65*step(abs(al-.075),.0025); metal+=vec3(.9,.12,.05)*smoothstep(.0055,.004,length(vec2(al-.052,ac-.004)));
    float x=p.x/w, line=(p.y-(.28+.44*x))*.92+(noise(vec2(p.x*42.,3.))-.5)*.0045; float tcut=.27+.085*(1.-x); float age=progress-tcut; // melted cut
    if(age>0.){ float heat=exp(-age*7.); float k=(1.-smoothstep(.43,.47,progress)); float core=exp(-pow(line/(.0022+.0016*heat),2.)); c+=k*(mix(vec3(1.,.28,.04),vec3(1.,.93,.75),heat)*core*1.4+vec3(1.,.33,.06)*exp(-abs(line)*70.)*.5*heat); }
    for(int i=0;i<60;i++){ float g=float(i),t0=.27+.085*g/60.,ag=(progress-t0)*2.7; if(ag>0.&&ag<.8){ float h1=hash(vec2(g,1.)),h2=hash(vec2(g,2.)); vec2 v=vec2(.25-1.1*h1,-.1+1.2*h2)*(.4+.8*hash(vec2(g,5.))); float X=1.-g/60.; vec2 o=vec2(X*w,.28+.44*X); vec2 s=o+v*ag-vec2(0.,1.5)*ag*ag, s2=s-(v-vec2(0.,3.)*ag)*.02; float ds=toLine(p,s,s2); c+=mix(vec3(1.,.35,.06),vec3(1.,.9,.7),exp(-ag*5.))*(smoothstep(.0021,.0008,ds)+.12*exp(-ds*190.))*(1.-ag/.8); } }
    c*=1.-smoothstep(.9,1.,progress); a=max(D*(1.-min(light*.95,1.)),clamp(max(c.r,max(c.g,c.b)),0.,1.)); c=mix(c,metal+glow*.25,inside*show*smoothstep(0.,.05,progress)); a=max(a,inside*show*smoothstep(0.,.05,progress));
  } else if(kind==2){ // thick black smoke with lightning inside
    float f=mix(-.65,1.65,progress),n=smoke(p*1.9-vec2(progress*2.,0.),time*2.); float d=abs(uv.x-f)+(n-.5)*.75; a=clamp(smoothstep(.55,.12,d)*1.35,0.,1.);
    float light=exp(-pow((progress-.42)*14.,2.)); float m=cloud(p*3.-vec2(progress*3.,time*.2));
    c=(mix(vec3(.012,.015,.02),vec3(.17,.19,.22),pow(m,1.6)*n*2.)+vec3(.55,.66,.9)*light*pow(m,2.)*1.6)*a;
  } else if(kind==3){ // a ring of golden light opening up
    vec2 q=p-vec2(w*.5,.5); float R=pow(progress,1.7)*length(vec2(w,1.))*.62, ang=atan(q.y,q.x), d=length(q)-R;
    float n=cloud(vec2(cos(ang),sin(ang))*5.+time*.8)+.5*noise(vec2(ang*30.,time*3.)); float e=d+(n-.7)*.10;
    c+=vec3(1.,.72,.32)*(.011/(abs(e)+.006))*n+vec3(1.,.5,.15)*exp(-abs(d)*11.)*.45+vec3(1.,.9,.7)*exp(-length(q)*14.)*(1.-smoothstep(.1,.35,progress))*1.6;
    for(int i=0;i<56;i++){ float k=float(i),h=hash(vec2(k,3.)),an=k*2.399+time*(h-.5)*.5,r=R*(.75+.5*hash(vec2(k,8.)))+.03; vec2 s=vec2(cos(an),sin(an))*r-vec2(0.,progress*progress*.25*h); c+=vec3(1.,.75,.4)*.00006/(dot(q-s,q-s)+.00002)*(.3+.7*h); }
    c*=1.-smoothstep(.85,1.,progress); a=clamp(max(c.r,c.g),0.,1.);
  } else if(kind==4){ // dust shaken loose
    float n=smoke(p*2.2-vec2(0.,progress*1.4),time*2.); a=clamp(pow(n,1.8)*1.7,0.,.85)*smoothstep(.0,.3,progress)*(1.-smoothstep(.5,1.,progress)); c=vec3(.30,.27,.21)*(.45+n*.7)*a;
  } else if(kind==6){ // an axe spins out of a storm, straight at you
    float dark=smoothstep(0.,.30,progress); float n=smoke(p*1.7-vec2(progress*.5,0.),time*1.6); float blink=exp(-pow((progress-.34)*16.,2.))*.8;
    c=(mix(vec3(.004,.006,.010),vec3(.085,.105,.14),pow(n,1.7)*1.5)+vec3(.35,.48,.75)*blink*pow(n,2.5))*dark; a=dark;
    float u=smoothstep(.12,1.,progress); vec3 pos=mix(vec3(-3.4,1.9,16.),vec3(-.12,-.60,.98),1.-pow(1.-pow(u,1.25),1.55)); vec2 q=p-vec2(w*.5,.5); vec2 seen=pos.xy/pos.z*1.25; float near=1./pos.z;
    float dq=length(q-seen); c+=vec3(.22,.42,.9)*exp(-dq/(near*1.1+.01))*.55*dark;
    for(int i=0;i<4;i++){ float k=float(i); vec2 v=q-seen; float r=length(v),an=k*1.7+floor(time*11.)*2.4+k; float bend=(cloud(vec2(r*6./(near+.2),k*7.+floor(time*16.)))-.48)*1.7; float off=abs(sin((atan(v.y,v.x)-an-bend)*.5))*2.*r; float on=step(0.,cos(atan(v.y,v.x)-an-bend)); c+=on*vec3(.5,.72,1.)*(.0016/(off+.0012))*exp(-r/(near*.9+.02))*dark*step(.25,hash(vec2(k,floor(time*16.)))); }
    vec3 rd=normalize(vec3(q,1.25)); float bq=dot(rd,pos),far=length(pos-rd*bq); 
    if(far<1.45){ mat3 m=axeTurn(u); float t=max(bq-1.5,.05),d=1.; vec3 x; for(int i=0;i<70;i++){ x=(rd*t-pos)*m; d=axe(x); if(d<.0012*t||t>bq+1.5) break; t+=d*.72; }
      if(d<.004*t){ vec2 h=vec2(.0015,-.0015); vec3 nn=normalize(h.xyy*axe(x+h.xyy)+h.yyx*axe(x+h.yyx)+h.yxy*axe(x+h.yxy)+h.xxx*axe(x+h.xxx)); bool head=x.y>.30&&x.y<.98&&(abs(x.x)>.055||abs(x.y-.62)<.2);
        float worn=cloud(x.xy*vec2(7.,22.)+3.)*.7+cloud(x.xy*40.)*.3; nn=normalize(nn+(head?.10:.25)*(vec3(noise(x.xy*30.),noise(x.yx*34.),noise(x.xy*26.+9.))-.5)); vec3 N=m*nn, R=reflect(rd,N); 
        vec3 sky=mix(vec3(.012,.016,.024),vec3(.42,.52,.68),pow(smoothstep(-.35,.95,R.y+.35*cloud(R.xy*3.+R.z)),2.2)); vec3 key=normalize(vec3(-.55,.75,-.5)),rim=normalize(vec3(.8,.1,.45));
        float dif=max(dot(N,key),0.),sp=pow(max(dot(R,key),0.),head?38.:10.),rm=pow(max(dot(R,rim),0.),14.)+pow(1.-max(dot(N,-rd),0.),4.)*.7;
        vec3 col=head?(sky*(.5+.7*worn)+vec3(.20,.22,.25)*dif*worn+vec3(1.,.96,.9)*sp*1.3+vec3(.25,.5,1.)*rm):(vec3(.075,.045,.028)*(.25+dif*1.6)*(.5+worn)+vec3(.35,.3,.25)*sp*.25+vec3(.15,.3,.7)*rm*.5);
        float edge=smoothstep(.055,.0,abs(length(x.xy-vec2(.12,.62))-.62))*step(.3,x.x); col+=vec3(.55,.62,.7)*edge*(.35+.65*dif)*(head?1.:0.); // the sharpened edge
        c=mix(col,c,clamp((pos.z-7.)/11.,0.,.8)); a=1.; } }
    c+=vec3(.8,.9,1.)*smoothstep(.965,1.,progress);
  } else if(kind==7){ // lightning bursting out of the spot the axe hits
    vec2 q=p-vec2(w*.5,.5); float r=length(q),ang=atan(q.y,q.x),fade=exp(-progress*5.);
    for(int i=0;i<7;i++){ float k=float(i),aim=k*.898+hash(vec2(k,6.))*.6; float bend=(cloud(vec2(r*5.,k*9.+floor(time*14.)))-.48)*1.1*smoothstep(0.,.3,r);
      float off=abs(sin((ang-aim-bend)*.5))*2.*r; float on=step(cos(ang-aim-bend),1.)*step(0.,cos(ang-aim-bend)); c+=on*vec3(.45,.7,1.)*(.0035/(off+.002))*exp(-r*1.1)*fade; }
    c+=vec3(.5,.72,1.)*exp(-r*3.)*fade*.9+vec3(.80,.90,1.)*exp(-progress*22.)*1.3; c*=1.-smoothstep(.6,1.,progress); a=clamp(max(c.b,c.g),0.,1.);
  } else { // Halloween: the lights die, cold light flashes through fog, then the dark drifts apart
    float n=smoke(p*vec2(1.3,2.)+vec2(time*.05,0.),time*1.2); float off=.8*smoothstep(.0,.015,progress)-.6*smoothstep(.03,.04,progress)+.8*smoothstep(.065,.08,progress);
    float light=step(.17,progress)*exp(-(progress-.17)*20.)+step(.36,progress)*exp(-(progress-.36)*20.); a=clamp(off,0.,1.); c=vec3(.5,.62,.74)*light*pow(n,2.)*.28;
    float open=smoothstep(.79,1.,progress)*1.45; float k=1.-smoothstep(n+.02,n+.34,open); vec3 red=vec3(.62,.11,.02)*smoothstep(.0,.5,k)*smoothstep(1.,.45,k)*pow(n,1.2)*1.3; a*=k; c=c*k+red*a;
  }
  gl_FragColor=vec4(min(c,vec3(1.)),a);
}`;

// ---------- turning the shader code into something we can draw ----------

function makeShader(canvas, code, quality) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  const parts = [[gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }"], [gl.FRAGMENT_SHADER, code]];
  for (const [type, source] of parts) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  const place = (name) => gl.getUniformLocation(program, name);

  return function draw(kind, values) {
    const width = Math.round(window.innerWidth * quality);
    const height = Math.round(window.innerHeight * quality);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform2f(place("size"), width, height);
    gl.uniform1i(place("kind"), kind);
    for (const name in values) gl.uniform1f(place(name), values[name]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// ---------- background ----------

const kinds = { marvel: 0, starwars: 1, batman: 2, potter: 3, jurassic: 4, halloween: 5 };
const backgroundCanvas = document.getElementById("background");
const drawBackground = makeShader(backgroundCanvas, backgroundCode, 0.6);
let backgroundKind = 0;
let scrollSpeed = 0;
let lastScroll = 0;

function paintBackground() {
  if (!drawBackground) return;
  const moved = Math.abs(window.scrollY - lastScroll);
  lastScroll = window.scrollY;
  scrollSpeed += (Math.min(moved, 80) - scrollSpeed) * 0.15; // smooth it out
  drawBackground(backgroundKind, {
    time: lessMotion ? 20 : performance.now() / 1000 + 20,
    scroll: lessMotion ? 0 : window.scrollY / window.innerHeight,
    speed: scrollSpeed,
  });
}

function setBackground(category) {
  backgroundKind = kinds[category];
  paintBackground();
}

function backgroundLoop() {
  paintBackground();
  requestAnimationFrame(backgroundLoop);
}
if (lessMotion) window.addEventListener("resize", paintBackground);
else backgroundLoop();

// ---------- transitions ----------

const overlay = document.getElementById("overlay");
const effectCanvas = document.createElement("canvas");
const drawEffect = makeShader(effectCanvas, transitionCode, 0.75);

// makes a copy of the page as it looks right now
function copyPage() {
  const copy = document.createElement("div");
  copy.className = "old-page";
  const picture = document.createElement("canvas");
  picture.width = backgroundCanvas.width;
  picture.height = backgroundCanvas.height;
  paintBackground();
  picture.getContext("2d").drawImage(backgroundCanvas, 0, 0);
  const scroller = document.createElement("div");
  const page = document.getElementById("page").cloneNode(true);
  page.removeAttribute("id");
  page.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
  scroller.append(page);
  copy.append(picture, scroller);
  copy.style.setProperty("--color", getComputedStyle(document.body).getPropertyValue("--color"));
  overlay.append(copy);
  scroller.scrollTop = window.scrollY;
  return copy;
}

// calls onFrame with a number that goes from 0 to 1
function animate(duration, onFrame) {
  return new Promise((resolve) => {
    const start = performance.now();
    function frame(now) {
      const progress = Math.min(Math.max((now - start) / duration, 0), 1);
      onFrame(progress);
      if (progress < 1) requestAnimationFrame(frame);
      else resolve();
    }
    onFrame(0);
    requestAnimationFrame(frame);
  });
}

const effect = (kind, progress) => drawEffect && drawEffect(kind, { time: performance.now() / 1000, progress });
const part = (progress, from, to) => Math.min(Math.max((progress - from) / (to - from), 0), 1);

// cuts the screen into pieces of glass that spread out from where the axe hit
function makeGlass() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const hitX = width * 0.5;
  const hitY = height * 0.5;
  const reach = Math.hypot(width, height);
  const slices = 15;
  const rings = [0, 0.07, 0.18, 0.36, 0.65, 1.2];
  const corners = rings.map((ring, r) =>
    Array.from({ length: slices }, (_, s) => {
      const angle = ((s + (r ? (Math.random() - 0.5) * 0.7 : 0)) / slices) * Math.PI * 2;
      const distance = ring * reach * (r === 5 ? 1 : 0.8 + Math.random() * 0.4);
      return [hitX + Math.cos(angle) * distance, hitY + Math.sin(angle) * distance];
    })
  );
  const pieces = [];
  for (let r = 0; r < 5; r++) {
    for (let s = 0; s < slices; s++) {
      const next = (s + 1) % slices;
      const shape = [corners[r][s], corners[r][next], corners[r + 1][next], corners[r + 1][s]];
      const x = shape.reduce((sum, point) => sum + point[0], 0) / 4;
      const y = shape.reduce((sum, point) => sum + point[1], 0) / 4;
      const light = 8 + Math.random() * 16;
      const element = document.createElement("div");
      element.style.clipPath = `polygon(${shape.map((point) => `${point[0]}px ${point[1]}px`).join(",")})`;
      element.style.transformOrigin = `${x}px ${y}px`;
      element.style.background = `linear-gradient(${Math.random() * 360}deg, hsl(212 45% ${light * 0.4}%), hsl(210 40% ${light}%) 48%, hsl(205 60% ${light + 16}%) 50%, hsl(212 45% ${light * 0.6}%) 53%)`;
      overlay.append(element);
      pieces.push({ element, x: x - hitX, y: y - hitY, ring: r, spin: Math.random() - 0.5, turn: Math.random() - 0.5 });
    }
  }
  return pieces;
}

// draws one claw mark as a list of points. grow goes from 0 to 1 as the claw drags down
function clawMark(mark, grow, extra) {
  const left = [];
  const right = [];
  const steps = 90;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * grow;
    const middle = mark.x - mark.slant * (t - 0.5) + Math.sin(t * Math.PI) * mark.curve;
    const y = mark.top + (mark.bottom - mark.top) * t;
    const half = mark.width * Math.sin(Math.PI * (0.03 + 0.97 * (i / steps))) ** 0.8 * (0.55 + 0.45 * grow);
    const curl = extra * (half / mark.width);
    left.push([middle - half * (0.8 + mark.rough[i] * 0.45) - curl * (0.25 + mark.rough[i + 100] * 0.9), y]);
    right.push([middle + half * (0.8 + mark.rough[i + 200] * 0.45) + curl * (0.12 + mark.rough[i + 300] * 0.5), y]);
  }
  return [...left, ...right.reverse()];
}

const transitions = {
  // an axe flies out of a storm, hits the screen and smashes it
  async marvel(swap) {
    const old = copyPage();
    overlay.append(effectCanvas);
    await animate(1700, (progress) => effect(6, progress));
    old.remove();
    const glass = makeGlass();
    overlay.append(effectCanvas); // back on top of the glass
    swap();
    await animate(1700, (progress) => {
      effect(7, progress);
      glass.forEach(({ element, x, y, ring, spin, turn }) => {
        const fly = part(progress, 0.1 + ring * 0.05, 0.75 + ring * 0.06) ** 1.6;
        element.style.transform = `translate3d(${x * fly * 1.6}px, ${y * fly * 1.6 + fly * fly * 260}px, ${fly * 1300}px) rotateX(${spin * fly * 260}deg) rotateY(${turn * fly * 260}deg)`;
        element.style.opacity = 1 - part(fly, 0.6, 1);
      });
    });
  },

  // the lights dim, a lightsaber ignites and cuts the page in half
  async starwars(swap) {
    // a slightly uneven line, because melted edges are never perfectly straight
    const cut = Array.from({ length: 41 }, (_, i) => [i * 2.5, 72 - i * 1.1 + (Math.random() - 0.5) * 0.45]);
    const points = (list) => list.map(([x, y]) => `${x}% ${y}%`).join(",");
    const strip = (size) => `polygon(${points(cut.map(([x, y]) => [x, y - size * (0.6 + Math.random() * 0.6)]))},${points(cut.map(([x, y]) => [x, y + size * (0.6 + Math.random() * 0.9)]).reverse())})`;

    const bottom = copyPage();
    const top = copyPage();
    top.style.clipPath = `polygon(0 0,100% 0,${points([...cut].reverse())})`;
    bottom.style.clipPath = `polygon(${points(cut)},100% 100%,0 100%)`;
    const hot = [];
    for (const half of [top, bottom]) {
      for (const [name, size] of [["hot-glow", 0.8], ["hot-edge", 0.17]]) {
        const edge = document.createElement("div");
        edge.className = name;
        edge.style.clipPath = strip(size);
        half.append(edge);
        hot.push(edge);
      }
    }
    overlay.append(effectCanvas);
    swap();

    await animate(3400, (progress) => {
      effect(1, progress);
      const cooling = part(progress, 0.44, 0.95);
      hot.forEach((edge) => {
        edge.style.opacity = part(progress, 0.41, 0.45) * (1 - cooling * 0.55);
        if (edge.className === "hot-edge") edge.style.filter = `brightness(${1 - cooling * 0.6}) saturate(${1 + cooling * 3})`;
      });
      // the top half slides down along the cut, then both pieces drop
      const slide = part(progress, 0.45, 0.68) ** 2;
      const topFall = part(progress, 0.62, 0.93) ** 2;
      const bottomFall = part(progress, 0.7, 1) ** 2;
      top.style.transform = `translate(${-slide * 5 - topFall * 14}%, ${slide * 2.2 + topFall * 125}%) rotate(${-topFall * 11}deg)`;
      bottom.style.transform = `translate(${bottomFall * 3}%, ${bottomFall * 115}%) rotate(${bottomFall * 6}deg)`;
    });
  },

  // smoke rolls across the screen and lightning flashes inside it
  async batman(swap) {
    const old = copyPage();
    overlay.append(effectCanvas);
    swap();
    await animate(2300, (progress) => {
      effect(2, progress);
      old.style.clipPath = `inset(0 0 0 ${Math.max(0, -65 + 230 * progress)}%)`;
    });
  },

  // a spell opens a ring of golden light
  async potter(swap) {
    const old = copyPage();
    old.classList.add("old-page--hole");
    overlay.append(effectCanvas);
    swap();
    await animate(2100, (progress) => {
      effect(3, progress);
      const radius = progress ** 1.7 * Math.hypot(window.innerWidth, window.innerHeight) * 0.62;
      old.style.setProperty("--hole", `${radius - 30}px`);
    });
  },

  // heavy footsteps shake the page, claws rip through the middle, then it drops
  async jurassic(swap) {
    const old = copyPage();
    const shadow = document.createElement("div");
    shadow.className = "torn-shadow";
    old.replaceWith(shadow);
    shadow.append(old);
    old.style.cssText += "position:absolute;inset:0";
    old.querySelector("div").scrollTop = window.scrollY;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const size = Math.min(width, height * 1.5);
    // uneven but not zigzag: big slow bumps with tiny fibres on top
    const rough = () => {
      const bumps = Array.from({ length: 80 }, () => Math.random());
      return Array.from({ length: 400 }, (_, i) => {
        const spot = Math.floor(i / 6);
        const between = (i % 6) / 6;
        return (bumps[spot] * (1 - between) + bumps[spot + 1] * between) * 0.8 + Math.random() * 0.2;
      });
    };
    const marks = [
      { x: width * 0.5 - size * 0.17, top: height * 0.2, bottom: height * 0.78, width: size * 0.026 },
      { x: width * 0.5, top: height * 0.1, bottom: height * 0.9, width: size * 0.036 },
      { x: width * 0.5 + size * 0.17, top: height * 0.17, bottom: height * 0.82, width: size * 0.028 },
    ].map((mark) => ({ ...mark, slant: size * 0.2, curve: size * 0.035, rough: rough() }));

    // the torn, curled edges are painted on this canvas, on top of the old page
    const edges = document.createElement("canvas");
    edges.width = width;
    edges.height = height;
    old.append(edges);
    const paint = edges.getContext("2d");
    const trace = (points) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
    overlay.append(effectCanvas);
    swap();

    await animate(3300, (progress) => {
      effect(4, Math.min(progress * 1.25, 1));
      // two footsteps
      const step = progress < 0.14 ? progress / 0.14 : part(progress, 0.14, 0.28);
      let shake = progress < 0.28 ? Math.sin(step * 40) * 14 * (1 - step) ** 2 : 0;
      const jolt = part(progress, 0.31, 0.5);
      if (jolt > 0 && jolt < 1) shake = Math.sin(jolt * 45) * 10 * (1 - jolt) ** 2;

      // the claws drag downwards, one just after the other
      paint.clearRect(0, 0, width, height);
      let holes = `M0 0H${width}V${height}H0Z`;
      marks.forEach((mark, i) => {
        const grow = 1 - (1 - part(progress, 0.31 + [0.02, 0, 0.035][i], 0.4 + [0.02, 0, 0.035][i])) ** 2;
        if (grow === 0) return;
        const flap = new Path2D(trace(clawMark(mark, grow, mark.width * 0.75)));
        const shade = paint.createLinearGradient(mark.x - mark.width * 3, 0, mark.x + mark.width * 3, mark.width * 1.5);
        shade.addColorStop(0, "#3b362f");
        shade.addColorStop(0.3, "#b9b0a0");
        shade.addColorStop(0.5, "#6a6256");
        shade.addColorStop(0.72, "#9a9182");
        shade.addColorStop(1, "#211e19");
        paint.save();
        paint.shadowColor = "rgba(0,0,0,0.9)";
        paint.shadowBlur = 22;
        paint.shadowOffsetX = 5;
        paint.shadowOffsetY = 9;
        paint.fillStyle = shade;
        paint.fill(flap);
        paint.restore();
        paint.strokeStyle = "rgba(30,25,18,0.55)";
        paint.lineWidth = 1;
        paint.stroke(new Path2D(trace(clawMark(mark, grow, mark.width * 0.3))));
        holes += trace(clawMark(mark, grow, 0));
      });
      old.style.clipPath = `path(evenodd, "${holes}")`;

      // the ruined page tips forward and falls
      const fall = part(progress, 0.62, 1);
      shadow.style.transformOrigin = "50% 100%";
      shadow.style.transform = `translateY(calc(${shake}px + ${115 * fall ** 2.6}%)) rotateX(${-48 * fall ** 1.7}deg) rotate(${3 * fall ** 2}deg)`;
    });
  },

  // the lights die, he is standing there, and every flash brings him closer
  async halloween(swap) {
    // three real photos of him, cropped out of the posters (the shapes are in style.css)
    const addPhoto = (year, className) => {
      const photo = new Image();
      const poster = movies.find((movie) => movie.Year === year);
      photo.className = `photo ${className}`;
      if (poster) photo.src = bigPoster(poster);
      return photo;
    };
    const standing = addPhoto("2022", "photo--standing"); // Halloween Ends
    const watching = addPhoto("2018", "photo--watching"); // Halloween
    const face = addPhoto("1988", "photo--face"); // Halloween 4

    // get the photos ready before the lights go out, but never wait longer than 2 seconds
    const ready = [standing, watching, face].map((photo) => photo.decode().catch(() => {}));
    await Promise.race([Promise.all(ready), new Promise((resolve) => setTimeout(resolve, 2000))]);

    const old = copyPage();
    overlay.append(effectCanvas, standing, watching, face);

    // the lights go out
    await animate(420, (progress) => effect(5, progress * 0.12));

    // it is completely dark now, so nobody sees the page change. Give the new
    // page a moment to finish loading, or the first flash gets skipped
    old.remove();
    swap();
    await new Promise((resolve) => setTimeout(resolve, 250));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    // a flash snaps on, stutters like a bad bulb, then dies
    const flash = (progress, start, end) => {
      const t = part(progress, start, end);
      if (t === 0 || t === 1) return 0;
      return (t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45) * (0.88 + Math.random() * 0.12);
    };

    await animate(3080, (time) => {
      const progress = 0.12 + time * 0.88;
      effect(5, progress);
      standing.style.opacity = flash(progress, 0.17, 0.29);
      standing.style.transform = `scale(${1 + part(progress, 0.17, 0.29) * 0.03})`;
      watching.style.opacity = flash(progress, 0.36, 0.47);
      watching.style.transform = `scale(${1 + part(progress, 0.36, 0.47) * 0.05})`;

      // the last one lunges at the screen and shakes
      const lunge = 1 - (1 - part(progress, 0.55, 0.6)) ** 3;
      const shake = 16 * (1 - part(progress, 0.55, 0.68));
      face.style.opacity = progress < 0.55 ? 0 : (1 - part(progress, 0.68, 0.79)) ** 1.4;
      face.style.transform = `translate(${(Math.random() - 0.5) * shake}px, ${(Math.random() - 0.5) * shake}px) scale(${0.72 + lunge * 0.34 + part(progress, 0.6, 0.79) * 0.06})`;
    });
  },
};

async function playTransition(category, swap) {
  overlay.classList.add("overlay--on");
  try {
    await transitions[category](swap);
  } finally {
    overlay.classList.remove("overlay--on");
    overlay.innerHTML = "";
  }
}
