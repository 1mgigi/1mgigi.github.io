// 拉鍊：整個畫面是一件絲絨外套，往下滑就把拉鍊拉開。布邊外翻、水鑽字、拉鍊齒和拉頭都是真的立體，摸絨布會留下痕跡
import { GLSL, clamp, mix, ss, sss, drawLogo, strokes, DOTS } from './kit.js';
export async function make({ T, renderer, mkCanvas, toTex, phone }) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 60), V = (x, y, z) => new T.Vector3(x, y, z);
  const U = 7, NU = 160, NO = 64, OM = 2.6;
  // ---- 布邊翻開的剖面：長度不變，開越大翻越多 ----
  const lut = new Float32Array(NU * NO * 4), N = 640, du = U / N;
  for (let j = 0; j < NO; j++) {
    const o = OM * (j / (NO - 1)) ** 2, L = .3 + o * .62; let a = 0, b = 4;
    const th = (t, u) => { const q = clamp(u / (2.1 * L)); return t * (1 - q * q * (3 - 2 * q)); };
    const sum = t => { let s = 0; for (let i = 0; i < N; i++) s += (1 - Math.cos(th(t, (i + .5) * du))) * du; return s; };
    for (let i = 0; i < 26; i++) { const m = (a + b) / 2; sum(m) < o ? a = m : b = m; }
    let x = U, z = 0; const X = new Float32Array(N + 1), Z = new Float32Array(N + 1), A = new Float32Array(N + 1); X[N] = U; A[N] = 0;
    for (let i = N - 1; i >= 0; i--) { const t = th(a, (i + .5) * du); x -= Math.cos(t) * du; z += Math.sin(t) * du; X[i] = x; Z[i] = z; A[i] = th(a, i * du); }
    for (let i = 0; i < NU; i++) { const u = U * (i / (NU - 1)) ** 2, f = u / du, k = Math.min(N - 1, f | 0), q = f - k, n = (j * NU + i) * 4; lut[n] = mix(X[k], X[k + 1], q); lut[n + 1] = mix(Z[k], Z[k + 1], q); lut[n + 2] = mix(A[k], A[k + 1], q); }
  }
  const lt = new T.DataTexture(lut, NU, NO, T.RGBAFormat, T.FloatType); lt.needsUpdate = true;
  // 摸過的痕跡
  const GW = 112, GH = 176, BW = 5.6, BH = 8.8, brush = new Float32Array(GW * GH * 2), bd = new Uint8Array(GW * GH * 4).fill(128), bt = new T.DataTexture(bd, GW, GH); bt.magFilter = bt.minFilter = T.LinearFilter; bt.needsUpdate = true;
  const un = { lut: { value: lt }, ys: { value: 1 }, k: { value: 1 }, time: { value: 0 }, brush: { value: bt }, lx: { value: V(-.35, .6, .72).normalize() }, sl: { value: V(0, 0, 0) }, cC: { value: new T.Color() }, sway: { value: 0 }, px: { value: 0 }, glow: { value: 0 } };
  const SURF = `
  uniform sampler2D lut;uniform float ys,k,time;
  vec3 pf(float u,float o){float fi=sqrt(clamp(u/${U.toFixed(1)},0.,1.))*${(NU - 1).toFixed(1)},fj=sqrt(clamp(o/${OM},0.,1.))*${(NO - 1).toFixed(1)};ivec2 a=ivec2(fi,fj),b=min(a+1,ivec2(${NU - 1},${NO - 1}));vec2 f=vec2(fi,fj)-vec2(a);
    return mix(mix(texelFetch(lut,a,0).xyz,texelFetch(lut,ivec2(b.x,a.y),0).xyz,f.x),mix(texelFetch(lut,ivec2(a.x,b.y),0).xyz,texelFetch(lut,b,0).xyz,f.x),f.y);}
  float op(float v){float d=max(v-ys,0.);float q=d*d/(d+.16);return ${OM}*tanh(q*k/${OM});}
  float hf(float s,float u,float v){ // 布面起伏：大皺褶從拉頭散出去
    float d=v-ys;vec2 p=vec2(s*u,v);float far=smoothstep(.12,1.3,u);
    float w=(vn(p*vec2(.95,.6)+vec2(3.+s,time*.03))-.5)*.62*far;w+=(vn(p*mat2(1.5,.7,-.7,1.1)+vec2(11.,s*5.-time*.02))-.5)*.2*far;
    float an=atan(u,abs(d)+.25);w+=sin(an*9.+s*1.3+vn(p*.9)*5.)*.05*smoothstep(.15,.9,u)*exp(-abs(d)*.55)*smoothstep(4.,1.,u);
    w+=sin(v*7.5+vn(vec2(u*2.,v*1.3)+s*7.)*5.)*.008*smoothstep(.13,.24,u)*exp(-u*2.2); // 車線旁邊的小皺
    return w;}
  vec3 pos(float s,float u,float v){float o=op(v);vec3 q=pf(u,o);float h=hf(s,u,v);vec2 n=vec2(sin(q.z),cos(q.z));return vec3(s*(q.x+n.x*h),v,q.y+n.y*h);}
  vec3 nor(float s,float u,float v){float e=.012;vec3 a=pos(s,u+e,v)-pos(s,max(u-e,0.),v),b=pos(s,u,v+e)-pos(s,u,v-e);return normalize(cross(a,b)*s);}`;
  const sm = (vs, fs, o = {}) => new T.ShaderMaterial({ uniforms: { ...un, ...(o.uniforms || {}) }, vertexShader: GLSL + SURF + vs, fragmentShader: GLSL + fs, side: o.side ?? T.FrontSide, transparent: !!o.transparent, depthWrite: o.depthWrite ?? true });
  { const n = 1024, c = 96, z = n / c, d = new Uint8Array(n * n * 4); let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let j = 0; j < c; j++) for (let i = 0; i < c; i++) { const id = R(), tx = R() * 255, ty = R() * 255, X = (i + .5 + (R() - .5) * .5) * z, Y = (j + .5 + (R() - .5) * .5) * z, rr = .82 + R() * .3; for (let y = Math.floor(j * z); y < (j + 1) * z; y++) for (let x = Math.floor(i * z); x < (i + 1) * z; x++) { const r = Math.hypot(x + .5 - X, y + .5 - Y) / z / rr, k = Math.min(n - 1, y) * n * 4 + Math.min(n - 1, x) * 4, a = clamp((.46 - r) / .24, 0, 1); d[k] = tx; d[k + 1] = ty; d[k + 2] = a * a * (3 - 2 * a) * 255; d[k + 3] = id * 255; } }
    const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; un.fkT = { value: t }; }
  // ---- 絲絨 ----
  const gu = 96, gv = phone ? 200 : 240, g = new T.BufferGeometry(), P = [], I = [], VH = 11;
  for (const s of [-1, 1]) { const b0 = P.length / 3; for (let j = 0; j <= gv; j++) for (let i = 0; i <= gu; i++) P.push(s, U * (i / gu) ** 1.7, j / gv * VH - VH / 2); for (let j = 0; j < gv; j++) for (let i = 0; i < gu; i++) { const a = b0 + j * (gu + 1) + i, b = a + 1, c = a + gu + 1, d = c + 1; s > 0 ? I.push(a, b, d, a, d, c) : I.push(a, d, b, a, c, d); } }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const cloth = new T.Mesh(g, sm(`
    varying vec3 vp,vn_;varying vec2 uv_;varying float vs,vo,vz;
    void main(){float s=position.x,u=position.y,v=position.z;vp=pos(s,u,v);vn_=nor(s,u,v);uv_=vec2(u,v);vs=s;vo=op(v);vz=pf(0.,vo).y;gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.);}`, `
    varying vec3 vp,vn_;varying vec2 uv_;varying float vs,vo,vz;uniform sampler2D brush;uniform vec3 lx,sl,cC;uniform float time,ys,px;
    // 亮粉：每一片有自己的角度，轉到對的方向才閃
    uniform sampler2D fkT;vec4 flake(vec2 p,float sz,vec3 N,vec3 H,float dens,float sharp,float seed){float an=seed*.37+.3,ca=cos(an),sa=sin(an);vec4 k=texture2D(fkT,mat2(ca,sa,-sa,ca)*p/(sz*96.)+seed*.013,-.8);float a=k.z*step(k.w,dens);vec3 M=normalize(N+vec3((k.xy-.5)*1.5,0.));float w=a*pow(max(dot(M,H),0.),sharp);return vec4(mix(vec3(1.),.62+.38*cos(6.28*(fract(k.w*57.)+vec3(0.,.33,.67))),.38)*w,a);}
    void main(){
      vec3 N=normalize(vn_),E=normalize(cameraPosition-vp);bool back=!gl_FrontFacing;float u=uv_.x,v=uv_.y;vec2 q=vec2(vs*u,v);
      vec3 col;float d=v-ys;
      if(back){ // 內裡：淺粉緞面
        N=-N;float r=pow(1.-max(dot(N,E),0.),3.);vec3 H=normalize(lx+E);float an=pow(max(1.-abs(dot(H,vec3(0,1,0))+.12*(vn(q*vec2(3.,.7))-.5)),0.),26.);
        col=lin(vec3(.60,.86,.79))*(.62+.42*max(dot(N,lx),0.))+vec3(.93,1.,.97)*an*.5+r*.3;col*=mix(.62,1.,smoothstep(0.,.5,u));
      }else{
        // 絨毛方向：雜訊＋手摸過的地方
        vec2 g=vec2(vn(q*1.7+4.)-.5,vn(q*1.5+31.)-.5)*.55+(vec2(vn(q*5.+9.),vn(q*5.+17.))-.5)*.22;
        vec4 b=texture2D(brush,vec2(vs*u/${BW.toFixed(2)}+.5,v/${BH.toFixed(2)}+.5));vec2 bb=(b.xy-.502)*2.;g+=bb*1.5;
        float f1=vn(q*vec2(210.,150.)),f2=vn(q*vec2(90.,70.)+7.);
        vec3 M=normalize(N+vec3(g*.55,0.)+vec3(f1-.5,f2-.5,0.)*.26);
        float nv=max(dot(M,E),0.),nl=dot(M,lx);
        float rim=pow(1.-nv,2.4),bk=pow(clamp(1.-abs(nl*.75+nv*.45),0.,1.),1.5);
        float up=clamp(dot(normalize(vec3(g,.0)+vec3(0,-.35,0)),normalize(vec2(-.3,1.)).xyx*vec3(1,1,0)),-1.,1.);
        vec3 base=cC;float dif=.5+.5*nl;
        base=lin(vec3(.800,.888,.862));vec3 Hh=normalize(lx+E+vec3(px*.5,0.,0.));float pt=vn(q*7.)*.5+vn(q*17.+3.)*.5;
        base*=mix(vec3(.90,.98,1.0),vec3(1.05,1.0,.985),smoothstep(.35,.65,pt));
        float sd=.46+.64*dif*dif;col=base*mix(vec3(sd*.80,sd*.97,sd*.97),vec3(sd),smoothstep(.45,.95,sd))*(1.-.08*up);
        float gr=h21(floor(q/.0052));float gr2=h21(floor(q/.0092)+40.);col*=.80+.22*gr+.20*gr2;
        vec3 N2=normalize(N+vec3(bb*.35,0.));
        vec4 a1=flake(q,.0125,N2,Hh,.62,14.,0.),a2=flake(q,.030,N2,Hh,.42,34.,91.),a3=flake(q,.052,N2,Hh,.20,120.,17.);vec4 a4=flake(q,.0075,N2,Hh,.8,9.,55.);col+=a4.rgb*.26;
        col+=a1.rgb*.55+a2.rgb*1.15;col+=a3.rgb*2.4;
        col+=vec3(.9,1.,.98)*pow(1.-max(dot(N,E),0.),3.)*.35;
        // 布邊車線和織帶
        col*=1.-.16*exp(-pow((u-.158)/.030,2.));col+=base*.16*exp(-pow((u-.200)/.022,2.));float tp=smoothstep(.135,.128,u);float tw=.5+.5*sin((vs*u*1.+v)*170.);float ed=smoothstep(.128,.145,u);
        col=mix(col,base*(.72+.22*tw)*(.6+.5*dif),tp);col*=1.-.5*exp(-pow((u-.142)/.018,2.));
        // 拉頭的影子、外翻布邊的影子
        vec2 sp=(vp.xy-sl.xy-vec2(.09,-.12));float sh=smoothstep(.34,.0,length(max(abs(sp-vec2(0.,-.02))-vec2(.09,.16),0.)));
        vec2 tpv=sp-vec2(sl.z*.35,-.62);float sh2=smoothstep(.16,.0,length(max(abs(tpv)-vec2(.05,.3),0.)));col*=1.-.62*max(sh,sh2*.8);
        float lap=(abs(vp.x)-vo);if(d>0.){float w=max(vz,.02);float under=smoothstep(w*1.5+.12,.0,abs(lap-.0))*smoothstep(.55,.0,vp.z)*smoothstep(.0,.35,d);col*=1.-.5*under;}
      }
      gl_FragColor=vec4(tone(col),1.);}`, { side: T.DoubleSide })); cloth.frustumCulled = false; scene.add(cloth);
  // ---- 金屬：自己算的攝影棚反光 ----
  const ENV = `
    uniform vec3 cC;uniform float time,px;
    vec3 env(vec3 r){r=normalize(r+vec3(px*.25,0.,0.));float y=r.y;vec3 sky=mix(vec3(.72,.74,.78),vec3(1.5,1.5,1.52),smoothstep(-.1,.75,y));
      vec3 gr=mix(cC*1.05,cC*.18,smoothstep(0.,-.7,y));vec3 c=mix(gr,sky,smoothstep(-.06,.02,y));
      c=mix(c,vec3(.03,.02,.03),smoothstep(.17,.0,abs(y-.05-.06*sin(r.x*5.)))*.92);
      c+=vec3(2.6)*box(vec2(r.x+.42,y-.62),vec2(.16,.2),.03)*step(0.,r.z);c=mix(c,vec3(.05),box(vec2(r.x-.35,y-.5),vec2(.05,.4),.03)*.85);
      c+=vec3(1.7,1.4,1.45)*box(vec2(r.x-.72,y-.25),vec2(.08,.5),.05);
      c=mix(c,cC*1.5+.12,smoothstep(.2,-.5,r.z)*.75);return c;}`;
  const metal = (vsPre, o = {}) => sm(vsPre, `varying vec3 vp,vN;varying float ao;varying vec2 uv2;${o.pre || ''}` + ENV + `
    void main(){vec3 N=normalize(vN),E=normalize(cameraPosition-vp);${o.fn || ''}vec3 r=reflect(-E,N);float f=pow(1.-max(dot(N,E),0.),4.);vec3 c=env(r)*mix(vec3(.9,.91,.93),vec3(1.),f)*ao;${o.fc || ''}gl_FragColor=vec4(tone(c),1.);}`, o);
  // 圓角小方塊當齒
  function rbox(w, h, d, r, n = 3) { const q = new T.BoxGeometry(w, h, d, n * 2, n * 2, n * 2), p = q.attributes.position, no = q.attributes.normal, v = V(), c = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = a => Math.sign(a) * Math.pow(Math.abs(a), .45); v.set(f(v.x / w * 2) * w / 2, f(v.y / h * 2) * h / 2, f(v.z / d * 2) * d / 2); c.set(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r)); v.sub(c); if (v.lengthSq() < 1e-9) v.fromBufferAttribute(no, i); v.normalize(); no.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); } return q; }
  const PT = .074, nt = Math.ceil(VH / PT), tb = rbox(.135, .046, .092, .017), tp = tb.attributes.position; for (let i = 0; i < tp.count; i++) { const x = tp.getX(i); tp.setY(i, tp.getY(i) * (1 + .20 * Math.cos(x * 40))); } // 中間束腰
  const tg = new T.InstancedBufferGeometry(); tg.index = tb.index; tg.attributes.position = tb.attributes.position; tg.attributes.normal = tb.attributes.normal; tg.attributes.uv = tb.attributes.uv;
  { const a = []; for (let i = 0; i < nt; i++) for (const s of [-1, 1]) a.push(s, (i + (s > 0 ? .5 : 0)) * PT - VH / 2); tg.setAttribute('ins', new T.InstancedBufferAttribute(new Float32Array(a), 2)); tg.instanceCount = nt * 2; }
  const FR = `mat3 fr(float s,float v,out vec3 o){vec3 a=pos(s,.06,v),b=pos(s,.0,v),c=pos(s,.0,v+.01);vec3 X=normalize(b-a)*-s,Y=normalize(c-b);vec3 Z=normalize(cross(X,Y));Y=cross(Z,X);o=b;return mat3(X,Y,Z);}`;
  const teeth = new T.Mesh(tg, metal(`attribute vec2 ins;varying vec3 vp,vN;varying float ao;varying vec2 uv2;${FR}
    void main(){vec3 o;mat3 m=fr(ins.x,ins.y,o);vec3 l=position;l.x+=ins.x*.012;l.z+=.028;vp=o+m*l;vN=m*normal;uv2=uv;float cl=smoothstep(.1,.35,ins.y-ys);ao=mix(.62,1.,smoothstep(-.02,.075,l.z))*mix(.9,1.,cl);gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.);}`)); teeth.frustumCulled = false; scene.add(teeth);
  // ---- 拉頭 ----
  const slider = new T.Group(); scene.add(slider);
  const loc = `varying vec3 vp,vN;varying float ao;varying vec2 uv2;void main(){vec4 w=modelMatrix*vec4(position,1.);vp=w.xyz;vN=normalize(mat3(modelMatrix)*normal);uv2=position.xy;ao=mix(.55,1.,smoothstep(.02,.2,w.z));gl_Position=projectionMatrix*viewMatrix*w;}`;
  const chrome = metal(loc), ext = (sh, d, b, seg = 5, cs = 18) => { const q = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: cs }); q.computeVertexNormals(); return smooth(q); };
  function smooth(q) { const p = q.attributes.position, n = q.attributes.normal, m = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(a => Math.round(a * 2e4)).join(); (m.get(k) || m.set(k, []).get(k)).push(i); } const o = new Float32Array(n.count * 3); for (const l of m.values()) for (const i of l) { let x = 0, y = 0, z = 0; const a = n.getX(i), b = n.getY(i), c = n.getZ(i); for (const j of l) { const A = n.getX(j), B = n.getY(j), C = n.getZ(j); if (a * A + b * B + c * C > .72) { x += A; y += B; z += C; } } const h = Math.hypot(x, y, z) || 1; o.set([x / h, y / h, z / h], i * 3); } q.setAttribute('normal', new T.BufferAttribute(o, 3)); return q; }
  const body = new T.Shape(); body.moveTo(-.1, -.27); body.bezierCurveTo(-.1, -.31, .1, -.31, .1, -.27); body.bezierCurveTo(.12, -.12, .13, -.05, .2, .06); body.bezierCurveTo(.25, .14, .25, .22, .19, .25); body.bezierCurveTo(.1, .29, .05, .2, 0, .17); body.bezierCurveTo(-.05, .2, -.1, .29, -.19, .25); body.bezierCurveTo(-.25, .22, -.25, .14, -.2, .06); body.bezierCurveTo(-.13, -.05, -.12, -.12, -.1, -.27);
  const bm = new T.Mesh(ext(body, .05, .034, 7), chrome); bm.position.z = .1; slider.add(bm); const bm2 = new T.Mesh(ext(body, .02, .02, 3), chrome); bm2.position.z = -.12; slider.add(bm2);
  { const c = new T.CatmullRomCurve3([V(0, .16, .15), V(0, .13, .24), V(0, .02, .285), V(0, -.11, .26), V(0, -.17, .15)]); const q = new T.TubeGeometry(c, 30, .036, 12); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * 1.5); slider.add(new T.Mesh(smooth(q), chrome)); }
  const pull = new T.Group(); pull.position.set(0, -.02, .235); slider.add(pull);
  const ring = new T.Mesh(smooth(new T.TorusGeometry(.088, .022, 14, 48)), chrome); ring.scale.set(.92, 1.25, 1); ring.position.y = -.088; pull.add(ring);
  // 拉片：長水滴，刻草寫 1mgigi
  const ps = new T.Shape(); ps.moveTo(-.055, -.17); ps.bezierCurveTo(-.06, -.12, .06, -.12, .055, -.17); ps.bezierCurveTo(.06, -.35, .135, -.6, .135, -.78); ps.bezierCurveTo(.135, -.98, -.135, -.98, -.135, -.78); ps.bezierCurveTo(-.135, -.6, -.06, -.35, -.055, -.17);
  { const h = new T.Path(); h.absellipse(0, -.215, .024, .032, 0, 7, false); ps.holes.push(h); }
  const lc = mkCanvas(512, 256); { const x = lc.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 256); drawLogo(x, 256, 128, .62, 17, '#fff'); } const ltx = toTex(lc);
  const plateM = metal(loc, { uniforms: { lg: { value: ltx } }, pre: 'uniform sampler2D lg;', fn: 'vec2 lq=vec2(.5-(uv2.y+.66)/.5,(uv2.x)/.25+.5);vec2 e=vec2(.006,0.);float a=texture2D(lg,lq).x;if(N.z>.4&&lq.x>0.&&lq.x<1.&&lq.y>0.&&lq.y<1.){vec2 gr=vec2(texture2D(lg,lq+e.yx).x-texture2D(lg,lq-e.yx).x,-(texture2D(lg,lq+e).x-texture2D(lg,lq-e).x));N=normalize(N+vec3(gr*.9,0.));}else a=0.;', fc: 'c*=1.-a*.62;' });
  const plo = ps.getPoints(24), plate = new T.Mesh(ext(ps, .022, .018, 5, 24), plateM); plate.position.z = -.015; pull.add(plate);
  // ---- 水鑽：VAR A 左胸小小一排、B 橫過胸口被拉鍊切開、C 拉片鑲滿＋拉鍊兩邊、D＝A＋拉片 ----
  const VAR = globalThis.VARI || 'A', S = .0355, stones = [], pav = [];
  const line = (sc, cx, cy, d, gap) => { const pts = [], put = (x, y) => { for (const q of pts) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < (d * .9) ** 2) return; pts.push([x, y]); }; for (const st of strokes()) { let L = 1e9, p = null; for (const b of st) for (let i = 0; i <= 40; i++) { const t = i / 40, a = (1 - t) ** 3, c = 3 * t * (1 - t) ** 2, e = 3 * t * t * (1 - t), f = t ** 3, x = (b[0][0] * a + b[1][0] * c + b[2][0] * e + b[3][0] * f - 370) * sc, y = (190 - (b[0][1] * a + b[1][1] * c + b[2][1] * e + b[3][1] * f)) * sc; if (p) L += Math.hypot(x - p[0], y - p[1]); p = [x, y]; if (L >= d) { if (!(gap && st[0][0][0] > 600 && x + cx < 0)) put(x, y); L = 0; } } } for (const [a, b] of DOTS) put((a - 370) * sc, (190 - b) * sc); for (const [x, y] of pts) { let X = x + cx; if (gap) { X += Math.sign(X) * gap; } stones.push([Math.sign(X) || 1, Math.abs(X), y + cy, d * 1.08]); } };
  const gem = new T.BufferGeometry(); { const p = [], n = 8, r0 = .5, r1 = .28, z1 = .3, q = (i, r, z, o = 0) => { const a = (i + o) / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, z]; }, tri = (...a) => a.forEach(v => p.push(...v)); for (let i = 0; i < n; i++) { tri([0, 0, z1], q(i, r1, z1), q(i + 1, r1, z1)); tri(q(i, r1, z1), q(i, r0, .06, .5), q(i + 1, r1, z1)); tri(q(i, r1, z1), q(i - 1, r0, .06, .5), q(i, r0, .06, .5)); tri(q(i - 1, r0, .06, .5), q(i - 1, r0, -.05, .5), q(i, r0, -.05, .5)); tri(q(i - 1, r0, .06, .5), q(i, r0, -.05, .5), q(i, r0, .06, .5)); } gem.setAttribute('position', new T.Float32BufferAttribute(p, 3)); gem.computeVertexNormals(); }
  const gi = new T.InstancedBufferGeometry(); gi.attributes.position = gem.attributes.position; gi.attributes.normal = gem.attributes.normal; const ia = new T.InstancedBufferAttribute(new Float32Array(1600 * 4), 4), iz = new T.InstancedBufferAttribute(new Float32Array(1600), 1); gi.setAttribute('ins', ia); gi.setAttribute('sz', iz); gi.instanceCount = 0;
  const gems = new T.Mesh(gi, sm(`attribute vec4 ins;attribute float sz;varying vec3 vp,vN,vL;varying float rnd;uniform float gs;
    void main(){float s=ins.x,u=ins.y,v=ins.z;vec3 o=pos(s,u,v),n=nor(s,u,v),X=normalize(vec3(1.,0.,0.)-n*n.x),Y=cross(n,X);rnd=ins.w;float a=rnd*6.3;vec3 l=position;l.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*l.xy;vec3 nl=normal;nl.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*nl.xy;
      float gz=sz;X=normalize(X+n*(h11(rnd*91.)-.5)*.16);Y=normalize(Y+n*(h11(rnd*47.)-.5)*.16);mat3 m=mat3(X,Y,n);vL=position;vp=o+m*(l*gz+vec3(0.,0.,.008));vN=m*nl;gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.);}`, `
    varying vec3 vp,vN,vL;varying float rnd;` + ENV + `
    void main(){vec3 N=normalize(vN),E=normalize(cameraPosition-vp);vec3 R=reflect(-E,N);
      float an=atan(vL.y,vL.x),rr=length(vL.xy)*2.;float seg=floor(an/6.2832*16.+16.);float ring=floor(rr*2.6);float h=h11(seg*1.7+ring*13.+rnd*97.);
      vec3 M=normalize(N+vec3(cos(h*40.),sin(h*61.),0.)*.55);vec3 T=refract(-E,M,.66);T.z=-T.z;
      vec3 in_=env(normalize(T+vec3(h-.5,.35,.2)));float gl=pow(max(dot(normalize(reflect(-E,M)),normalize(vec3(-.35+px*.8,.55,.75))),0.),22.);
      vec3 disp=vec3(pow(max(dot(normalize(reflect(-E,M+.03)),normalize(vec3(-.3+px*.8,.5,.8))),0.),30.),gl,pow(max(dot(normalize(reflect(-E,M-.03)),normalize(vec3(-.4+px*.8,.6,.7))),0.),30.));
      float fl=pow(1.-max(dot(N,E),0.),3.);vec3 c=mix(vec3(.86,.95,.99)*(.10+pow(h,1.3)*2.1),in_*.8,.30)+env(R)*(.16+.5*fl)+disp*2.6;c*=mix(.42,1.,smoothstep(1.02,.55,rr)+.0);
      float tw=pow(.5+.5*sin(time*1.6+rnd*400.),40.);c+=tw*2.2;gl_FragColor=vec4(tone(c),1.);}`, { uniforms: { gs: { value: S * 1.04 } } })); gems.frustumCulled = false; scene.add(gems);
  // 每顆鑽底下的影子和爪台，放在亮粉上才跳得出來
  const dg = new T.InstancedBufferGeometry(); { const q = new T.PlaneGeometry(1, 1); dg.index = q.index; dg.attributes.position = q.attributes.position; } dg.setAttribute('ins', ia); dg.setAttribute('sz', iz); dg.instanceCount = 0;
  const seat = new T.Mesh(dg, sm(`attribute vec4 ins;attribute float sz;varying vec2 q;void main(){vec3 o=pos(ins.x,ins.y,ins.z),n=nor(ins.x,ins.y,ins.z),X=normalize(vec3(1.,0.,0.)-n*n.x),Y=cross(n,X);q=position.xy*2.;gl_Position=projectionMatrix*viewMatrix*vec4(o+(X*(position.x*2.3+.12)+Y*(position.y*2.3-.20))*sz+n*.004,1.);}`, `varying vec2 q;void main(){float r=length(q+vec2(.10,-.17));float a=smoothstep(1.,.30,length(q))*.50;gl_FragColor=vec4(.08,.24,.23,a);}`, { transparent: true, depthWrite: false })); seat.frustumCulled = false; scene.add(seat);
  if (VAR === 'C' || VAR === 'D') { // 拉片鑲滿水鑽
    const d = .040, inn = (x, y) => { let c = false; const P = plo, k0 = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > y) !== (P[j].y > y) && x < (P[j].x - P[i].x) * (y - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c; let m = 9; for (const q of P) m = Math.min(m, Math.hypot(q.x - x, q.y - y)); return c; };
    for (let y = -.255, j = 0; y > -.945; y -= d * .88, j++) { let w = 0; while (inn(w, y) && w < .3) w += .002; if (w < .02) continue; const f = w * 2 / d, n = Math.max(1, Math.round(f - (j % 2) * .0)); for (let i = 0; i < n; i++) pav.push([((i + .5) / n - .5) * w * 2, y]); }
    const pg = new T.InstancedBufferGeometry(); pg.attributes.position = gem.attributes.position; pg.attributes.normal = gem.attributes.normal; pg.setAttribute('ins', new T.InstancedBufferAttribute(new Float32Array(pav.flatMap(([x, y], i) => [x, y, .042, (i * .618) % 1])), 4)); pg.instanceCount = pav.length;
    const pm = new T.Mesh(pg, new T.ShaderMaterial({ uniforms: gems.material.uniforms, fragmentShader: gems.material.fragmentShader, vertexShader: GLSL + `attribute vec4 ins;varying vec3 vp,vN,vL;varying float rnd;void main(){rnd=ins.w;float a=rnd*6.3;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 l=position*${(d * 1.1).toFixed(4)},n=normal;l.xy=R*l.xy;n.xy=R*n.xy;n=normalize(n+vec3(h11(rnd*91.)-.5,h11(rnd*47.)-.5,0.)*.16);vL=position;vec4 w=modelMatrix*vec4(l+ins.xyz,1.);vp=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}` })); pm.frustumCulled = false; pull.add(pm); plate.scale.set(1.12, 1.03, 1); }
  // 幾顆會閃的星芒
  const NS = 26, sg = new T.InstancedBufferGeometry(); { const q = new T.PlaneGeometry(1, 1); sg.index = q.index; sg.attributes.position = q.attributes.position; } const sa = new T.InstancedBufferAttribute(new Float32Array(NS * 4), 4); sg.setAttribute('ins', sa); sg.instanceCount = NS;
  const stars = new T.Mesh(sg, sm(`attribute vec4 ins;varying vec2 q;varying float a;void main(){vec3 o=pos(ins.x,ins.y,ins.z);vec4 m=viewMatrix*vec4(o,1.);float t=time*.55+ins.w*17.;a=pow(max(sin(t*2.),0.),14.);q=position.xy*2.;m.xy+=position.xy*(.16+.3*fract(ins.w*7.))*(.4+a);m.z+=.1;gl_Position=projectionMatrix*m;}`, `varying vec2 q;varying float a;void main(){vec2 d=abs(q);float s=max(0.,1.-length(q));float g=.012/(d.x*d.y*14.+.012+.05*length(q))*s*s;g=s*s*s*(exp(-d.x*26.)+exp(-d.y*26.))+exp(-dot(q,q)*70.);gl_FragColor=vec4(vec3(1.),clamp(g*a,0.,1.));}`, { transparent: true, depthWrite: false })); stars.frustumCulled = false; stars.renderOrder = 5; scene.add(stars);
  // ---- 外套裡面：緞面和織標 ----
  const Z0 = -1.5, inU = { off: { value: new T.Vector2() }, lab: { value: V(0, 0, 1) }, dark: { value: 1 } };
  const inner = new T.Mesh(new T.PlaneGeometry(14, 14), sm('varying vec3 vp;void main(){vp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.);}', `varying vec3 vp;uniform float time,ys,k,px,dark;uniform vec3 lab;uniform vec2 off;
    float H(vec2 p){float w=vn(p*vec2(.5,.16)+2.)*2.6;return sin(p.x*1.5+w*2.+p.y*.22+time*.05)*.5+.32*sin(p.x*3.4-w*3.1+p.y*.4)+.12*vn(p*vec2(3.,.8));}
    void main(){vec2 p=vp.xy+off+vec2(.00371,.00193);float e=.02;float h=H(p);vec3 N=normalize(vec3(-(H(p+vec2(e,0.))-h)/e*.42,-(H(p+vec2(0.,e))-h)/e*.42,1.));
      vec3 E=normalize(cameraPosition-vp),L=normalize(vec3(-.5+px*.5,.55,.8)),Hh=normalize(L+E);float dif=dot(N,L)*.5+.5;float sp=pow(max(dot(N,Hh),0.),9.);
      vec3 a=lin(vec3(.33,.66,.58)),b=lin(vec3(.68,.90,.84));vec3 c=mix(a,b,smoothstep(.3,.98,dif))+vec3(.93,1.,.97)*(sp*.3+pow(sp,4.)*.35);
      vec2 q=abs(vp.xy-lab.xy-vec2(.05,-.08))-lab.z*vec2(.74,.27);float sh=smoothstep(.20,-.03,max(q.x,q.y));c*=1.-.07*sh;
      gl_FragColor=vec4(tone(c*dark),1.);}`, { uniforms: inU })); inner.position.z = Z0; scene.add(inner);
  // ---- 標籤：一整塊不透明的象牙白緞織標，同色織出蕾絲花，上下一圈細花邊，四角縫在內裡上 ----
  const LW = 2048, LH = 896, PX = 1180, BX = .74, BY = .27, cA = mkCanvas(LW, LH), cR = mkCanvas(LW, LH), cI = mkCanvas(LW, LH);
  { let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, X0 = LW / 2 - BX * PX, X1 = LW / 2 + BX * PX, Y0 = LH / 2 - BY * PX, Y1 = LH / 2 + BY * PX;
    const g3 = v => { const q = Math.round(v * 255); return `rgb(${q},${q},${q})`; };
    const thread = (x, f, w, v = 1) => { for (const [k, u] of [[1, .5], [.62, .8], [.3, 1]]) { x.strokeStyle = g3(u * v); x.lineWidth = w * k; x.beginPath(); f(x); x.stroke(); } };
    // 花邊（透的只有這一小圈）
    { const x = cA.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, LW, LH); x.lineCap = x.lineJoin = 'round';
      const N = 46, dx = (X1 - X0) / N; for (const sy of [-1, 1]) { const y = sy < 0 ? Y0 : Y1, o = v => y + sy * v;
        for (let i = 0; i < N; i++) { const a = X0 + i * dx, m = a + dx / 2, e = () => (rnd() - .5) * 1.6;
          for (let k = 1; k < 5; k++) thread(x, c => { c.moveTo(a + dx * k / 5, o(-4)); c.lineTo(m + (k - 2.5) * dx * .24, o(21)); }, 2.6, .72);
          thread(x, c => { c.moveTo(a, o(1)); c.bezierCurveTo(a + 2, o(15), a + dx * .2, o(20), m, o(20)); c.bezierCurveTo(a + dx * .8, o(20), a + dx - 2, o(15), a + dx, o(1)); }, 4.2, .85);
          thread(x, c => { c.moveTo(a, o(6)); c.bezierCurveTo(a - 1 + e(), o(25), a + dx * .16, o(31), m, o(31 + e())); c.bezierCurveTo(a + dx * .84, o(31), a + dx + 1, o(25), a + dx, o(6)); }, 6.4);
          for (let k = 0; k < 5; k++) { const t = (k + .5) / 5, px = a + dx * t, py = 35.5 - Math.pow(Math.abs(t - .5) * 2, 2.6) * 15 + e() * .5; thread(x, c => { c.moveTo(px + 2.6, o(py)); c.arc(px, o(py), 2.6, 0, 7); }, 2.6, .95); } }
        thread(x, c => { c.moveTo(X0, o(3)); c.lineTo(X1, o(3)); }, 5); }
      x.fillStyle = '#fff'; x.fillRect(X0, Y0, X1 - X0, Y1 - Y0); }
    // 同色浮織的蕾絲花：細線一圈一圈勾，不填滿
    { const x = cR.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, LW, LH); x.lineCap = x.lineJoin = 'round'; const T = (f, w, v) => thread(x, f, w, v);
      const leaf = (X, Y, a, l, w) => { const c = Math.cos(a), s_ = Math.sin(a), P = (u, v) => [X + c * u - s_ * v, Y + s_ * u + c * v]; x.save(); x.beginPath(); x.moveTo(X, Y); x.bezierCurveTo(...P(l * .3, -w), ...P(l * .8, -w * .8), ...P(l, 0)); x.bezierCurveTo(...P(l * .8, w * .8), ...P(l * .3, w), X, Y); x.fillStyle = g3(.22); x.fill(); x.clip(); for (let k = 0; k < l / 5; k++) { x.strokeStyle = g3(.42 + rnd() * .16); x.lineWidth = 2.3; x.beginPath(); x.moveTo(...P(k * 5 - w * .5, -w)); x.lineTo(...P(k * 5 + w * .1, 0)); x.lineTo(...P(k * 5 - w * .5, w)); x.stroke(); } x.restore();
        T(g => { g.moveTo(X, Y); g.bezierCurveTo(...P(l * .3, -w), ...P(l * .8, -w * .8), ...P(l, 0)); g.bezierCurveTo(...P(l * .8, w * .8), ...P(l * .3, w), X, Y); }, 4.6); T(g => { g.moveTo(X, Y); g.lineTo(...P(l * .8, 0)); }, 2.4, .8); };
      const rose = (X, Y, R, a0) => { for (let i = 0; i < 5; i++) leaf(X + Math.cos(a0 + i * 1.2566) * R * .2, Y + Math.sin(a0 + i * 1.2566) * R * .2, a0 + i * 1.2566 + (rnd() - .5) * .16, R * (.84 + rnd() * .16), R * .36); for (let k = 0; k < 6; k++) { const a = k * 1.047; T(g => { g.moveTo(X + Math.cos(a) * R * .13 + 2.4, Y + Math.sin(a) * R * .13); g.arc(X + Math.cos(a) * R * .13, Y + Math.sin(a) * R * .13, 2.4, 0, 7); }, 3.4); } };
      const vine = (P, n, l) => { const B = t => { const q = 1 - t; return [0, 1].map(k => q ** 3 * P[0][k] + 3 * q * q * t * P[1][k] + 3 * q * t * t * P[2][k] + t ** 3 * P[3][k]); }; T(g => { g.moveTo(...P[0]); g.bezierCurveTo(...P[1], ...P[2], ...P[3]); }, 4.2); for (let i = 1; i <= n; i++) { const t = i / (n + .3), p = B(t), q = B(t + .01), a = Math.atan2(q[1] - p[1], q[0] - p[0]), L = l * (1 - t * .45) * (.85 + rnd() * .3); leaf(...p, a + (i % 2 ? .75 : -.75) + (rnd() - .5) * .3, L, L * .24); } const e = B(1); for (let k = 0; k < 3; k++) T(g => { g.arc(e[0] + k * 9 - 4, e[1] - k * 5, 2.2, 0, 7); }, 3); };
      for (const f of [0, 1]) { x.save(); if (f) { x.translate(LW, LH); x.rotate(Math.PI); } // 對角兩側，不是四角都一樣
        const X = X0 + 112, Y = Y1 - 116; rose(X, Y, 78, .35); rose(X + 106, Y + 54, 40, 1.1); rose(X - 40, Y - 118, 34, .2);
        vine([[X + 146, Y + 58], [X + 260, Y + 74], [X + 330, Y + 20], [X + 470, Y + 66]], 9, 46); vine([[X - 44, Y - 156], [X - 70, Y - 230], [X - 20, Y - 290], [X - 50, Y - 372]], 7, 42); vine([[X + 60, Y - 40], [X + 104, Y - 74], [X + 124, Y - 112], [X + 112, Y - 158]], 4, 32); x.restore(); }
      // 上下織邊
      for (const y of [Y0 + 15, Y1 - 15]) { x.strokeStyle = g3(.5); x.lineWidth = 3; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(X0, y); x.lineTo(X1, y); x.stroke(); x.setLineDash([]); } }
    // 字：細線、像簽名
    { const x = cI.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, LW, LH); const k = 1.02, ox = LW / 2 + 62, oy = LH / 2 - 6; drawLogo(x, ox, oy, k, 8.5, '#fff'); x.strokeStyle = '#fff'; x.lineWidth = 8.2; x.lineCap = x.lineJoin = 'round'; const A = LW / 2 - 418, B = oy + 6, P = (a, b) => [A + a * .74, B + b * .74]; x.beginPath(); x.moveTo(...P(34, -34)); x.bezierCurveTo(...P(4, -62), ...P(-46, -30), ...P(-48, 12)); x.bezierCurveTo(...P(-50, 52), ...P(2, 50), ...P(24, 6)); x.lineTo(...P(40, -38)); x.bezierCurveTo(...P(22, 10), ...P(14, 44), ...P(44, 42)); x.bezierCurveTo(...P(92, 36), ...P(112, -32), ...P(84, -78)); x.bezierCurveTo(...P(44, -138), ...P(-66, -118), ...P(-104, -34)); x.bezierCurveTo(...P(-138, 46), ...P(-88, 112), ...P(-8, 112)); x.bezierCurveTo(...P(26, 112), ...P(58, 100), ...P(80, 84)); x.stroke(); } }
  const label = new T.Group(), LA = LW / PX, LB = LH / PX, lU = { A: { value: toTex(cA) }, R: { value: toTex(cR) }, I: { value: toTex(cI) }, dark: inU.dark };
  // 四角貼住、中間微微鼓起，邊緣有一點不平
  const LV = `varying vec2 q;varying vec3 vp,nn;uniform vec3 off;float bend(vec2 p){float e=smoothstep(.80,.40,abs(p.x));return .030*e*(.6+.4*cos(p.x*3.1+.5))+.011*sin(p.x*9.+p.y*3.)*e+.006*sin(p.x*17.-p.y*5.+1.)*e;}void main(){vec3 l=position;float e=.008;float z=bend(l.xy);nn=normalize(vec3(-(bend(l.xy+vec2(e,0.))-z)/e,-(bend(l.xy+vec2(0.,e))-z)/e,1.));l.z=z;q=uv;vec4 w=modelMatrix*vec4(l+off,1.);vp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const lm = (w, h, z, off, fs, order) => { const m = new T.Mesh(new T.PlaneGeometry(w, h, 64, 16), sm(LV, `varying vec2 q;varying vec3 vp,nn;uniform sampler2D A,R,I;uniform float dark,px;uniform vec3 cC;const vec2 SZ=vec2(${LA.toFixed(5)},${LB.toFixed(5)}),HB=vec2(${BX},${BY});` + fs, { uniforms: { ...lU, off: { value: off } }, transparent: true, depthWrite: false })); m.position.z = z; m.renderOrder = order; label.add(m); return m; };
  // 影子：貼著的地方很窄，鼓起的地方寬一點
  lm(LA + .2, LB + .2, 0, V(0, 0, 0), `void main(){vec2 p=(q-.5)*(SZ+.2);float lift=smoothstep(.74,.35,abs(p.x));vec2 d=abs(p-vec2(.010,-.014)*(.4+lift))-HB-vec2(-.004,.018);float f=length(max(d,0.))+min(max(d.x,d.y),0.);float s=.52*smoothstep(.014+.022*lift,-.006,f)+.10*smoothstep(.07,0.,f);gl_FragColor=vec4(.02,.13,.105,s);}`, 1);
  lm(LA, LB, .012, V(0, 0, 0), `void main(){vec2 p=(q-.5)*SZ,e=vec2(1./2048.,1./896.)*1.2;float al=texture2D(A,q).x;vec2 bd=HB-abs(p);bool body=min(bd.x,bd.y)>0.;float a=body?1.:smoothstep(.12,.42,al);
    // 兩端用同色線車在內裡上
    float sx=bd.x-.020,sy=fract(p.y/.0195+.5)-.5+sx*3.;float st=body?smoothstep(.0036,.0022,abs(sx+sy*.0012))*smoothstep(.36,.29,abs(sy))*sqrt(max(0.,1.-pow(sx/.0040,2.))):0.,sh=smoothstep(.0085,.002,abs(sx))*(.55+.45*smoothstep(.30,.46,abs(sy)));
    if(max(a,st)<.02)discard;
    float h=texture2D(R,q).x;vec2 g=vec2(texture2D(R,q+vec2(e.x,0.)).x-texture2D(R,q-vec2(e.x,0.)).x,texture2D(R,q+vec2(0.,e.y)).x-texture2D(R,q-vec2(0.,e.y)).x);if(!body){h=al;g=vec2(texture2D(A,q+vec2(e.x,0.)).x-texture2D(A,q-vec2(e.x,0.)).x,texture2D(A,q+vec2(0.,e.y)).x-texture2D(A,q-vec2(0.,e.y)).x)*.6;}
    float ink=smoothstep(.30,.62,texture2D(I,q+vec2(0.,(vn(p*vec2(420.,60.))-.5)*.0016)).x);
    // 緞面：很細的緯線，長短不一
    float ya=vn(vec2(p.x*46.,p.y*620.))-.5,yb=vn(vec2(p.x*190.,p.y*310.))-.5,tw=sin((p.x*.55+p.y)*1500.);float flat_=1.-smoothstep(.15,.5,h);
    vec3 N=normalize(nn+vec3(-g*1.35,0.)+vec3(yb*.05,(ya*.085+tw*.02)*flat_,0.)+vec3(0.,sin(p.x*4.+.8)*.05,0.)),E=normalize(cameraPosition-vp),L=normalize(vec3(-.5+px*.5,.62,.62)),Hf=normalize(L+E);
    float d=max(dot(N,L),0.);vec3 T=normalize(vec3(1.,0.,-nn.x/max(nn.z,.2)));float th=dot(T,Hf)+ya*.03+.06;float an=pow(sqrt(max(0.,1.-th*th)),46.);
    float ao=mix(1.,.74,smoothstep(.0,.35,textureLod(R,q,3.).x-h*.55));
    vec3 al0=lin(vec3(.968,.940,.888));vec3 c=al0*(.27+.76*d)*ao*(1.+ya*.035*flat_)*mix(.95,1.10,smoothstep(.3,.9,h));c+=vec3(1.,.97,.92)*an*.34*mix(1.,.35,smoothstep(.2,.6,h));c+=pow(max(dot(N,Hf),0.),28.)*.05*smoothstep(.3,.8,h);
    if(body){float ed=min(bd.x,bd.y);c*=mix(.80,1.,smoothstep(0.,.012,bd.x));c+=al0*.06*exp(-pow((bd.x-.034)/.008,2.));c*=mix(.93,1.,smoothstep(0.,.006,bd.y));}else c*=mix(.80,1.02,smoothstep(.4,.9,al));
    c*=1.-.10*smoothstep(.02,.3,textureLod(I,q+vec2(-.0012,.0026),1.5).x)*(1.-ink);
    vec3 th3=lin(vec3(.085,.105,.10))*(.5+.8*d)*(1.+.5*sin((p.x+p.y*.4)*1900.)*.5)+pow(max(dot(N,Hf),0.),12.)*.05;c=mix(c,th3,ink*.96);
    c*=1.-.30*sh*(1.-step(.05,st))*(body?1.:.0);if(st>.05){float y=st;c=al0*(.45+.62*y)*(.93+.10*sin(p.x*1700.+p.y*900.));a=max(a,smoothstep(.05,.3,st));}
    gl_FragColor=vec4(tone(c*dark),a);}`, 2);
  scene.add(label);

  let W = 1, H = 1, asp = 1, wide = false, half = 2, D = 7; const st = { a: 0, v: 0, l: .12, lv: 0, y: 3, vy: 0, px: 0, py: 0, tx: 0, ty: 0 };
  function size(w, h) { W = w; H = h; asp = w / h; wide = asp > .95; cam.aspect = asp; cam.updateProjectionMatrix(); half = wide ? 1.62 : 2.62; D = half / Math.tan(15 * Math.PI / 180);
    const X = half * asp; stones.length = 0;
    if (VAR === 'A' || VAR === 'D') wide ? line(.00112, 1.22, .66, .0225) : line(.00083, X * .5 + .165, 1.04, .0182);
    if (VAR === 'B') wide ? line(.0036, -.0036 * 78, -.05, .045, .17) : line((X - .28) / 424, -(X - .28) / 424 * 78, -.35, .033, .20);
    if (VAR === 'C') for (const s of [-1, 1]) for (const [u, d] of [[.27, .040]]) for (let v = -VH / 2; v < VH / 2; v += d * 1.12) stones.push([s, u, v, d]);
    stones.length = Math.min(stones.length, 1600); stones.forEach(([a, b, c, d], i) => { ia.setXYZW(i, a, b, c, (i * .6180339) % 1); iz.setX(i, d); }); ia.needsUpdate = iz.needsUpdate = true; gi.instanceCount = dg.instanceCount = stones.length;
    for (let i = 0; i < NS; i++) { const k = (i * 7919 + 13) % Math.max(1, stones.length); sa.setXYZW(i, ia.getX(k), ia.getY(k), ia.getZ(k), (i * .377) % 1); } sa.needsUpdate = true; stars.visible = stones.length > 0; }
  function rub(x, y, dx, dy) { // 螢幕座標 -1~1
    const X = half * asp * x / BW + .5, Y = half * y / BH + .5, R = phone ? .3 : .24, l = Math.hypot(dx, dy) || 1, r = R / BW * GW, cx = X * GW, cy = Y * GH; let any = 0;
    for (let j = Math.max(0, cy - r | 0); j < Math.min(GH, cy + r); j++) for (let i = Math.max(0, cx - r | 0); i < Math.min(GW, cx + r); i++) { const d = Math.hypot(i - cx, j - cy) / r; if (d < 1) { const f = (1 - d * d) * .55, o = (j * GW + i) * 2; brush[o] = mix(brush[o], dx / l, f); brush[o + 1] = mix(brush[o + 1], dy / l, f); any = 1; } } if (any) st.dirty = 1; }
  const v3 = V();
  function frame(p, t, dt, dry, dy = 0) {
    st.px += (st.tx - st.px) * Math.min(1, dt * 4); st.py += (st.ty - st.py) * Math.min(1, dt * 4);
    const top = wide ? 1.0 : 1.62, tgt = mix(top, -half - 1.6, mix(sss(0, .82, p), ss(0, .8, p), .5)), intro = ss(.1, 1.5, t); const y = mix(half + .9, tgt, intro), vy = dt ? (y - st.y) / dt : 0; st.y = y;
    const acc = clamp((vy - st.vy) * 1.4, -9, 9); st.vy = vy; st.v += (-st.a * 46 - st.v * 2.6 + acc * .8 + Math.sin(t * .9) * .5 + (st.kick || 0)) * dt; st.a = clamp(st.a + st.v * dt, -1.1, 1.1); st.lv += ((.12 - st.l) * 60 - st.lv * 5 + Math.abs(vy) * 1.2) * dt; st.l = clamp(st.l + st.lv * dt, .06, 1.1); st.kick = 0;
    if (dry) return;
    un.ys.value = y; un.time.value = t; un.px.value = st.px * .6 + p * .8; un.k.value = mix(.42, wide ? .95 : .42, ss(.12, .8, p));
    un.cC.value.setRGB(.36, .50, .47); slider.position.set(0, y, .0); slider.scale.setScalar(wide ? 1 : 1.22); pull.rotation.set(-st.l, 0, st.a); un.sl.value.set(0, y, st.a);
    const z = sss(.36, .98, p), ly = wide ? .32 : .62; v3.set(0, ly, Z0 + .06); label.position.copy(v3); const ls = wide ? .95 : .92; label.scale.setScalar(ls); inU.lab.value.set(0, ly, ls);
    inU.dark.value = mix(.74, 1, ss(.1, .7, p));
    const d2 = wide ? 4.6 : 6.9; cam.position.set(st.px * .22 * (1 - z), mix(0, wide ? .12 : .22, z) + st.py * .16 * (1 - z), mix(D, Z0 + d2, z)); cam.lookAt(st.px * .05 * (1 - z), mix(0, wide ? .12 : .22, z), mix(0, Z0, z)); cam.rotateZ(Math.sin(p * Math.PI) * -.035); cam.position.y -= dy; inner.position.y = -dy;
    if (st.dirty || (st.f = (st.f || 0) + 1) % 6 === 0) { const fade = st.dirty ? 1 : .985; for (let i = 0, n = GW * GH; i < n; i++) { brush[i * 2] *= fade; brush[i * 2 + 1] *= fade; bd[i * 4] = 128 + brush[i * 2] * 126; bd[i * 4 + 1] = 128 + brush[i * 2 + 1] * 126; } bt.needsUpdate = true; st.dirty = 0; }
    gems.visible = stars.visible = z < .98; cloth.visible = teeth.visible = slider.visible = p < .995;
    renderer.setClearColor('#a9dccf'); renderer.render(scene, cam);
  }
  return { size, frame, un, off: inU.off, cam, get Z() { return wide ? 4.6 : 6.9; }, warm: 60, get late() { return wide ? .56 : .36; }, pointer(x, y, dx, dy, down) { st.tx = x; st.ty = y; if (Math.hypot(dx, dy) > .002) rub(x, y, dx, dy); if (Math.abs(x) < .3) st.kick = clamp(dx * 120, -30, 30); }, rub, stats: () => stones.length };
}
