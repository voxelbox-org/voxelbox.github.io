import * as T from '/vendor/three.module.js';
const q=new URLSearchParams(location.search),W=+q.get('w')||1200,H=+q.get('h')||675,mode=q.get('m')||'bottom',view=q.get('v')||'wide',flood=q.get('f')!=='0';
let sd=7;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const Z={surface:{top:'#4fb9cf',mid:'#11647f',low:'#05293d',sun:1,amb:1.5,fog:.035},
twilight:{top:'#1b7393',mid:'#0a3c58',low:'#04182a',sun:.5,amb:.75,fog:.045},
midnight:{top:'#0a2b42',mid:'#051827',low:'#020a13',sun:.0,amb:.3,fog:.055},
hadal:{top:'#041420',mid:'#030c15',low:'#01060b',sun:0,amb:.2,fog:.06},
bottom:{top:'#041724',mid:'#030e18',low:'#01060b',sun:0,amb:.2,fog:.055}}[mode];
const lit=flood&&['midnight','hadal','bottom'].includes(mode),C=c=>new T.Color(c);
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(+q.get('d')||1);r.setSize(W,H);
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;document.body.append(r.domElement);
const s=new T.Scene();s.fog=new T.FogExp2(C(Z.mid),Z.fog);
const cam=new T.PerspectiveCamera(30,W/H,.1,200);
const V={wide:{p:[1.9,.35,8.6],t:[-1.05,-.12,0]},cover:{p:[2.35,.45,6.7],t:[.38,-.12,0]},tall:{p:[3.1,.8,11.6],t:[.2,-1.35,0]}}[view];
cam.position.set(...V.p);cam.lookAt(...V.t);
// backdrop: water gradient, sun and shafts
const noise=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+7.;a*=.5;}return v;}`;
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{a:{value:C(Z.top)},b:{value:C(Z.mid)},c:{value:C(Z.low)},sun:{value:Z.sun},asp:{value:W/H},sp:{value:new T.Vector2(view=='tall'?.62:.7,1.12)}},
vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
fragmentShader:`varying vec2 u;uniform vec3 a,b,c;uniform float sun,asp;uniform vec2 sp;${noise}
void main(){vec3 k=mix(c,b,smoothstep(0.,.55,u.y));k=mix(k,a,smoothstep(.45,1.1,u.y)*.8);
vec2 d=(u-sp)*vec2(asp,1.);float l=length(d),an=atan(d.x,-d.y);
float ray=pow(fb(vec2(an*7.,2.)),2.)*1.5+pow(fb(vec2(an*19.,9.)),3.)*1.4;
k+=a*sun*(ray*exp(-l*1.5)*1.25+exp(-l*3.2)*1.3);
float y=(u.y-.8)/.2;if(y>0.){vec2 p=vec2((u.x-sp.x)*asp/(.16+y*.35),1./(.16+y*.5))*vec2(3.2,3.);float w=abs(fb(p)-.5)*2.;k+=vec3(.6,.95,1.)*sun*pow(1.-w,9.)*smoothstep(0.,.8,y)*exp(-abs(d.x)*1.5)*.9;}
gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
}`}));bg.frustumCulled=false;bg.renderOrder=-10;s.add(bg);
// reflections
{const e=new T.Scene();e.background=C(Z.low);const box=(c,i,p,sc)=>{const m=new T.Mesh(new T.BoxGeometry(...sc),new T.MeshBasicMaterial({color:C(c).multiplyScalar(i)}));m.position.set(...p);e.add(m)};
box('#9fe4f2',mode=='surface'?7:mode=='twilight'?3:1.1,[0,8,0],[9,.2,7]);box('#5fc3da',mode=='surface'?2:1.1,[-7,2,5],[.2,5,5]);box('#ffd9b0',lit?2.4:.5,[8,0,3],[.2,3,3]);
const g=new T.PMREMGenerator(r);s.environment=g.fromScene(e,.03).texture;}
// materials
const tex=(w,h,f,srgb)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t};
const grit=tex(512,512,(g,w,h)=>{const d=g.createImageData(w,h);for(let i=0;i<d.data.length;i+=4){const v=150+R()*70;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);g.globalAlpha=.25;for(let i=0;i<50;i++){g.strokeStyle=R()>.5?'#fff':'#444';g.beginPath();const x=R()*w,y=R()*h;g.moveTo(x,y);g.lineTo(x+R()*90-45,y+R()*24-12);g.stroke()}});grit.wrapS=grit.wrapT=T.RepeatWrapping;
const M=(c,m,ro,x={})=>new T.MeshPhysicalMaterial({color:c,metalness:m,roughness:ro,envMapIntensity:Z.amb,...x});
const foam=M('#ff6a1c',0,.62,{clearcoat:.35,clearcoatRoughness:.45,bumpMap:grit,bumpScale:.35}),ti=M('#c9d0d3',1,.26),fr=M('#222a2e',.75,.42),dk=M('#0b1013',.4,.38),steel=M('#8d989c',1,.35),white=M('#e9ece8',0,.6),glass=M('#05090c',.1,.04,{clearcoat:1,clearcoatRoughness:.02});
const lens=new T.MeshBasicMaterial({color:lit?C('#fff3dc').multiplyScalar(3):C('#24343b')});
const P=new T.Group();s.add(P);
const add=(g,m,p=[0,0,0],ro=[0,0,0],to=P)=>{const o=new T.Mesh(g,m);o.position.set(...p);o.rotation.set(...ro);o.castShadow=o.receiveShadow=true;to.add(o);return o};
const tube=(a,b,rad,m=fr)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B),o=add(new T.CapsuleGeometry(rad,L,6,18),m);o.position.copy(A).lerp(B,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return o};
const slab=(pts,d,b)=>{const S=new T.Shape(pts.map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(S,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:5,curveSegments:8});g.translate(0,0,-(d-2*b)/2);return g};
add(slab([[-1.0,.2],[.86,.2],[1.04,.33],[1.04,.44],[.84,.64],[-.9,.64],[-1.0,.54]],1.04,.045),foam);
add(slab([[-1.02,.115],[.88,.115],[.88,.15],[-1.02,.15]],.98,.012),fr);
// seams, marking, handle on both sides
const mark=tex(1024,256,(g,w,h)=>{g.fillStyle='#17120e';g.font='700 150px "Segoe UI",Arial';g.letterSpacing='14px';g.textBaseline='middle';g.fillText('NADIR',10,h/2);g.fillRect(660,62,8,132);g.font='600 72px Consolas';g.letterSpacing='4px';g.fillText('ONE',700,96);g.font='600 40px Consolas';g.fillText('10,935 M',702,168)},true);
for(const z of [.521,-.521]){add(new T.PlaneGeometry(.86,.215),new T.MeshStandardMaterial({map:mark,transparent:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2}),[-.4,.42,z*1.002],[0,z<0?Math.PI:0,0]).castShadow=false;
for(const x of [.2])add(new T.BoxGeometry(.012,.46,.012),dk,[x,.42,z]);
add(slab([[-.17,-.04],[.17,-.04],[.17,.04],[-.17,.04]],.03,.012),dk,[.52,.45,z]);tube([.4,.45,z*1.07],[.64,.45,z*1.07],.018,steel);
for(const x of [-.94,.12,.28,.78])for(const y of [.24,.6])add(new T.CylinderGeometry(.013,.013,.02,6),steel,[x,y,z],[Math.PI/2,0,0]);}
// deck
for(const [x,z] of [[.45,.25],[.45,-.25],[-.15,.25],[-.15,-.25]])add(new T.CylinderGeometry(.035,.045,.05,16),fr,[x,.7,z]);
add(new T.CylinderGeometry(.16,.17,.05,40),fr,[.15,.7,0]);for(let i=0;i<5;i++)add(new T.BoxGeometry(.27,.012,.018),dk,[.15,.728,-.09+i*.045]);
add(new T.CylinderGeometry(.06,.085,.1,24),fr,[-.62,.72,0]);tube([-.62,.75,0],[-.62,1.2,0],.02);add(new T.SphereGeometry(.052,24,18),dk,[-.62,1.27,0]);const beacon=add(new T.SphereGeometry(.03,16,12),new T.MeshBasicMaterial({color:C('#4dffa0').multiplyScalar(2)}),[-.62,1.34,0]);tube([-.42,.7,.2],[-.42,.98,.2],.009);
// frame and skids
for(const z of [-.47,.47]){tube([-1.02,-.62,z],[1.02,-.62,z],.05);tube([1.02,-.62,z],[1.2,-.53,z],.05);
for(const x of [-.86,.2,.82])tube([x,-.6,z],[x*.98,.13,z*.95],.032);tube([-.86,-.6,z],[-.45,.1,z*.95],.018,steel);tube([-.86,-.25,z],[.82,-.25,z],.02);
for(const x of [-.86,.2,.82])add(new T.CylinderGeometry(.055,.055,.06,20),steel,[x,-.57,z]);}
for(const x of [-.86,.2,.82])tube([x,-.6,-.47],[x,-.6,.47],.032);
// pressure sphere
add(new T.SphereGeometry(.37,64,48),ti,[.46,-.2,0]);add(new T.TorusGeometry(.374,.02,14,72),steel,[.46,-.2,0],[0,.0,0]);
for(let i=0;i<18;i++){const a=i/18*Math.PI*2;add(new T.CylinderGeometry(.012,.012,.055,6),dk,[.46+Math.cos(a)*.385,-.2+Math.sin(a)*.385,0],[Math.PI/2,0,0])}
{const v=new T.Group();v.position.set(.46,-.2,0);v.rotation.y=-.5;P.add(v);add(new T.CylinderGeometry(.19,.21,.1,48),fr,[.33,0,0],[0,0,-Math.PI/2],v);add(new T.TorusGeometry(.165,.018,12,48),steel,[.39,0,0],[0,Math.PI/2,0],v);add(new T.SphereGeometry(.155,40,28,0,Math.PI*2,0,Math.PI/2),glass,[.37,0,0],[0,0,-Math.PI/2],v);for(let i=0;i<10;i++){const a=i/10*6.283;add(new T.CylinderGeometry(.009,.009,.02,6),steel,[.39,Math.cos(a)*.19,Math.sin(a)*.19],[0,0,Math.PI/2],v)}}
// batteries
for(const z of [-.2,.2]){const y=-.42;tube([-.72,y,z],[-.02,y,z],.13,dk);for(const x of [-.66,-.37,-.08])add(new T.TorusGeometry(.135,.012,10,40),steel,[x,y,z],[0,Math.PI/2,0]);}
add(new T.BoxGeometry(.4,.2,.34),fr,[-.42,-.08,0]);
// thrusters
const thr=(p,ro)=>{const g=new T.Group();g.position.set(...p);g.rotation.set(...ro);P.add(g);const duct=new T.LatheGeometry([[.15,-.08],[.175,-.085],[.19,-.04],[.18,.06],[.165,.085],[.15,.06],[.15,-.08]].map(a=>new T.Vector2(...a)),48);add(duct,M('#1c2428',.4,.4,{side:2}),[0,0,0],[0,0,0],g);add(new T.CapsuleGeometry(.036,.1,6,16),steel,[0,0,0],[0,0,0],g);for(let i=0;i<5;i++){const b=add(new T.BoxGeometry(.115,.008,.05),white,[0,0,0],[0,0,0],g);const a=i/5*6.283+.4;b.position.set(Math.cos(a)*.088,0,-Math.sin(a)*.088);b.rotation.set(0,a,0);b.rotateX(.6)}for(let i=0;i<3;i++){const a=i/3*6.283;const b=add(new T.BoxGeometry(.15,.014,.014),fr,[Math.cos(a)*.08,-.06,-Math.sin(a)*.08],[0,a,0],g)}};
thr([-1.17,.0,.38],[0,0,Math.PI/2]);thr([-1.17,.0,-.38],[0,0,Math.PI/2]);for(const z of [.38,-.38])tube([-1.12,.0,z],[-.86,.05,z],.028);
thr([-.1,-.02,.68],[Math.PI/2*0,0,0]);thr([-.1,-.02,-.68],[0,0,0]);for(const z of [.52,-.52])tube([-.1,.0,z],[-.1,.06,z*.9],.026);
// hoses
for(const [a,b,c,d,col] of [[[-.3,.0,.3],[0,-.1,.5],[.2,-.3,.34],[.3,-.2,.3],'#ff6a1c'],[[-.6,-.05,.17],[-.7,-.2,.42],[-.5,-.35,.36],[-.4,-.32,.24],'#11181b']])add(new T.TubeGeometry(new T.CatmullRomCurve3([a,b,c,d].map(p=>new T.Vector3(...p))),50,.014,10),M(col,0,.5));
// floodlights
const glowTex=tex(256,256,(g)=>{const k=g.createRadialGradient(128,128,0,128,128,128);k.addColorStop(0,'rgba(255,255,255,1)');k.addColorStop(.12,'rgba(255,246,226,.75)');k.addColorStop(.35,'rgba(190,232,240,.17)');k.addColorStop(1,'rgba(120,200,220,0)');g.fillStyle=k;g.fillRect(0,0,256,256)});
const beamLen=6.5,tilt=-.42;
for(const z of [-.3,.3]){const g=new T.Group();g.position.set(1.06,.2,z);g.rotation.z=tilt;P.add(g);
add(new T.CylinderGeometry(.085,.062,.15,32),fr,[.02,0,0],[0,0,-Math.PI/2],g);add(new T.TorusGeometry(.082,.012,12,40),steel,[.095,0,0],[0,Math.PI/2,0],g);add(new T.CircleGeometry(.074,32),lens,[.1,0,0],[0,Math.PI/2,0],g).castShadow=false;
tube([.95,.3,z],[1.06,.2,z],.022);
if(lit){const l=new T.SpotLight('#fff0d8',mode=='bottom'?210:70,30,.44,.75,1.25);l.position.set(.14,0,0);l.target.position.set(5,0,z*.7);l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.bias=-.0006;l.shadow.radius=4;g.add(l,l.target);
const cg=new T.CylinderGeometry(.07,1.65,beamLen,96,40,true);cg.translate(0,-beamLen/2,0);const cone=new T.Mesh(cg,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{L:{value:beamLen}},
vertexShader:'varying float t;varying vec3 nn,vv,wp;uniform float L;void main(){t=-position.y/L;vec4 m=modelViewMatrix*vec4(position,1.);nn=normalize(normalMatrix*normal);vv=normalize(-m.xyz);wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*m;}',
fragmentShader:`varying float t;varying vec3 nn,vv,wp;${noise}void main(){float e=pow(abs(dot(normalize(nn),normalize(vv))),1.7);float f=(exp(-t*5.)*.42+pow(1.-t,2.)*.13);gl_FragColor=vec4(vec3(.72,.93,.97)*e*f*(.72+.56*fb(wp.xy*2.4+wp.z)),1.);}`}));
cone.position.set(.1,0,0);cone.rotation.z=Math.PI/2;g.add(cone);
const sp=new T.Sprite(new T.SpriteMaterial({map:glowTex,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}));sp.position.set(.16,0,0);sp.scale.setScalar(1.05);g.add(sp);}}
P.rotation.set(.02,-.5,.035);P.position.set(.55,.12,0);if(view=='cover')P.position.x=.15;if(view=='tall')P.position.set(-.1,.35,0);
// lights
s.add(new T.HemisphereLight(Z.top,Z.low,Z.amb*1.6));
const sun=new T.DirectionalLight('#c9f3ff',mode=='surface'?2.7:mode=='twilight'?2:.5);sun.position.set(3,9,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3});sun.shadow.bias=-.0008;s.add(sun);
const key=new T.PointLight('#cfeef5',mode=='surface'?6:mode=='twilight'?14:lit?17:5.5,14,1.7);key.position.set(1.2,2.8,4.2);s.add(key);const rim=new T.PointLight('#3fc0dc',mode=='surface'?14:lit?30:13,14,1.6);rim.position.set(-3,1.6,-2.6);s.add(rim);const under=new T.PointLight('#58b9cf',mode=='surface'?5:mode=='bottom'?0:lit?6:2.6,9,1.6);under.position.set(-1.2,-1.1,3.4);s.add(under);
if(lit){const b=new T.PointLight('#ffe2bd',3,4,1.6);b.position.set(2.1,-.9,.7);s.add(b)}
// seafloor of blocks
if(mode=='bottom'){const hs=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a)},n=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return (hs(i,j)*(1-f)+hs(i+1,j)*f)*(1-g)+(hs(i,j+1)*(1-f)+hs(i+1,j+1)*f)*g};
const c=.17,N=170,D=150,im=new T.InstancedMesh(new T.BoxGeometry(c*.965,2.6,c*.965),M('#ffffff',0,.93,{envMapIntensity:.25}),N*D),m=new T.Matrix4(),k=new T.Color();let i=0;
for(let a=0;a<N;a++)for(let b=0;b<D;b++){const x=(a-N*.45)*c,z=(view=='tall'?9:5.6)-b*c;let h=n(x*.35+3,z*.35)*1.0+n(x*.9,z*.9+8)*.42+n(x*2.6,z*2.6)*.13;h+=Math.max(0,-z-2.2)*.2*n(x*.23+9,z*.16+2)*1.9+Math.max(0,-x-3.2)*.28*n(x*.4,z*.4);
h-=Math.exp(-((x-2.2)**2+(z-.6)**2)/5)*.45;const y=Math.round(h/c*1.5)*c/1.5-2.05-.35;m.makeTranslation(x,y-1.3,z);im.setMatrixAt(i,m);const u=hs(a*3.1,b*1.7);k.set(u>.99?'#ff7a33':u>.8?'#5d757c':'#3f545c').multiplyScalar(.75+u*.4);im.setColorAt(i++,k)}
im.castShadow=im.receiveShadow=true;s.add(im);}
// marine snow
const dot=tex(64,64,g=>{const k=g.createRadialGradient(32,32,0,32,32,32);k.addColorStop(0,'rgba(255,255,255,1)');k.addColorStop(.4,'rgba(255,255,255,.55)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,64,64)});
for(const [n,sz,o,z0,z1] of [[1500,.022,.55,-7,2.6],[260,.045,.4,-3,4.4],[26,.16,.09,4.4,6.2]]){const a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=(R()-.5)*16;a[i*3+1]=(R()-.5)*9;a[i*3+2]=z0+R()*(z1-z0)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));s.add(new T.Points(g,new T.PointsMaterial({map:dot,color:'#bfe6ee',size:sz,transparent:true,opacity:o*(mode=='surface'?.75:1),depthWrite:false,blending:T.AdditiveBlending})))}
r.render(s,cam);document.title='done';
