// Screentone: gambar dicetak dulu sebagai titik raster manga, baru "matang" jadi warna.
// Satu shader dipakai di hero beranda, halaman detail, dan layar sambutan.
const VS = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;
varying vec2 v;
uniform sampler2D A,B;
uniform vec2 R,sA,sB,O;      // resolusi, ukuran gambar A/B, titik asal gelombang (0..1)
uniform float mixAB,ink,time,cell,shift,dim,focus,mist;
vec2 cover(vec2 uv,vec2 s,float px){
  float ra=R.x/R.y, ia=s.x/s.y;
  vec2 k = ra>ia ? vec2(1.,ia/ra) : vec2(ra/ia,1.);
  k*=.955;
  return vec2((uv.x-.5)*k.x+.5+px*.02, 1.-((uv.y-focus)*k.y+focus));
}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 pick(vec2 uv,float k){
  return mix(texture2D(A,cover(uv,sA,shift)).rgb,texture2D(B,cover(uv,sB,shift-1.)).rgb,k);
}
void main(){
  vec2 px=v*R;
  float s=.2588,c=.9659;                       // raster 15 derajat, sama seperti cetakan manga
  vec2 q=mat2(c,-s,s,c)*px/cell;
  vec2 id=floor(q)+.5, f=q-id;
  vec2 cuv=(mat2(c,s,-s,c)*(id*cell))/R;
  vec2 asp=vec2(R.x/R.y,1.);
  float far=length(max(O,1.-O)*asp);
  float d=length((cuv-O)*asp)/far;             // jarak sel dari titik asal
  float aa=1.6/cell;

  // ganti gambar: titik B tumbuh di atas A
  float kAB=clamp(mixAB*1.7-d*.7,0.,1.);
  float grow=smoothstep(kAB*.78+aa,kAB*.78-aa,length(f))*step(.001,kAB);
  float ab=max(grow,smoothstep(.92,1.,kAB));
  vec3 col=pick(v,ab);

  // fase cetak: 0 hitam, 0.5 raster penuh, 1 warna
  float w=clamp(ink*2.2-d*.6,0.,1.6);
  float L=lum(pick(clamp(cuv,0.,1.),mixAB));
  float rad=sqrt(clamp(L*1.25,0.,1.))*.74*smoothstep(0.,.75,w);
  float dot_=smoothstep(rad+aa,rad-aa,length(f));
  vec3 tone=mix(vec3(.027,.024,.043),vec3(.85,.81,.98),dot_*step(.001,rad));
  float ripe=smoothstep(.8,1.55,w);
  float hole=smoothstep(ripe*.8+aa,ripe*.8-aa,length(f))*step(.001,ripe);
  col=mix(tone,col,max(hole,smoothstep(.95,1.,ripe)));

  // kabut raster ungu naik dari bawah
  float n=noise(cuv*vec2(3.2,4.)+vec2(time*.05,-time*.11))*.65+noise(cuv*vec2(8.,9.)+vec2(-time*.07,-time*.2))*.35;
  float m=mist*smoothstep(.40,.0,cuv.y+(.5-n)*.55);
  float mr=m*.66;
  float md=smoothstep(mr+aa,mr-aa,length(f))*step(.02,mr);
  col=mix(col,mix(vec3(.24,.15,.46),vec3(.027,.024,.043),smoothstep(.34,.06,v.y)),md*.72);

  col*=dim;
  gl_FragColor=vec4(col,1.);
}`;

export function loadImg(url) {
  return new Promise((ok, no) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.decoding = 'async';
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('gambar gagal'));
    i.src = url;
  });
}

export function makeGL(canvas, fs, opts = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', ...opts });
  if (!gl) return null;
  const sh = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; }
    return o;
  };
  const vs = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, fs);
  if (!vs || !f) return null;
  const pr = gl.createProgram();
  gl.attachShader(pr, vs); gl.attachShader(pr, f);
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(pr, i); U[a.name] = gl.getUniformLocation(pr, a.name); }
  const tex = src => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([7, 6, 11, 255]));
    return t;
  };
  return { gl, U, tex };
}

const ease = t => 1 - Math.pow(1 - t, 3);

export class Tone {
  constructor(canvas, { cell = 7, mist = 1, focus = .8, dim = 1, live = true } = {}) {
    this.c = canvas; this.live = live;
    this.p = { ink: 0, mixAB: 0, shift: 0, dim, mist, focus, O: [.5, .35] };
    this.cell = cell; this.on = false; this.vis = true; this.an = [];
    const g = makeGL(canvas, FS);
    this.g = g;
    if (!g) return;
    this.A = this.B = { t: g.tex(null), w: 1, h: 1 };
    g.gl.uniform1i(g.U.A, 0); g.gl.uniform1i(g.U.B, 1);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true; canvas.classList.add('gone'); });
    this.size();
    this.ro = new ResizeObserver(() => { this.size(); this.kick(); });
    this.ro.observe(canvas);
    this.io = new IntersectionObserver(e => { this.vis = e[0].isIntersecting; this.kick(); });
    this.io.observe(canvas);
  }
  get ok() { return !!this.g && !this.dead; }
  size() {
    const d = Math.min(devicePixelRatio || 1, 1.75), w = this.c.clientWidth, h = this.c.clientHeight;
    if (!w || !h) return;
    this.d = d; this.c.width = w * d | 0; this.c.height = h * d | 0;
    this.g.gl.viewport(0, 0, this.c.width, this.c.height);
  }
  wrap(img) { return { t: this.g.tex(img), w: img.naturalWidth, h: img.naturalHeight }; }
  drop(x) { if (x && x !== this.A && x !== this.B) this.g.gl.deleteTexture(x.t); }
  setA(img) { if (!this.ok) return; const o = this.A; this.A = this.wrap(img); if (this.B === o) this.B = this.A; this.drop(o); this.kick(); }
  setB(img) { if (!this.ok) return; const o = this.B; this.B = this.wrap(img); this.drop(o); }
  swap() { const o = this.A; this.A = this.B; this.p.mixAB = 0; this.p.shift = 0; this.drop(o); }
  to(key, val, ms, fn = ease) {
    this.an = this.an.filter(a => a.key !== key);
    return new Promise(done => { this.an.push({ key, from: this.p[key], val, ms, fn, t0: 0, done }); this.kick(); });
  }
  kick() {
    if (this.on || !this.ok) return;
    this.on = true; requestAnimationFrame(t => this.frame(t));
  }
  frame(now) {
    this.on = false;
    if (!this.ok) { this.an.forEach(a => a.done()); this.an = []; return; }
    for (const a of [...this.an]) {
      a.t0 ||= now;
      const k = Math.min(1, (now - a.t0) / a.ms);
      this.p[a.key] = a.from + (a.val - a.from) * a.fn(k);
      if (k === 1) { this.an.splice(this.an.indexOf(a), 1); a.done(); }
    }
    // kabut cukup 30fps; animasi penuh 60fps
    if (this.vis && (this.an.length || this.dirty || !this.last || now - this.last > 32)) { this.draw(now); this.last = now; this.dirty = false; }
    if (this.an.length || (this.vis && this.live && !document.hidden && !this.paused)) this.kick();
  }
  touch() { this.dirty = true; this.kick(); }
  draw(now) {
    const { gl, U } = this.g, p = this.p;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.A.t);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.B.t);
    gl.uniform2f(U.R, this.c.width, this.c.height);
    gl.uniform2f(U.sA, this.A.w, this.A.h); gl.uniform2f(U.sB, this.B.w, this.B.h);
    gl.uniform2f(U.O, p.O[0], p.O[1]);
    for (const k of ['mixAB', 'ink', 'shift', 'dim', 'focus', 'mist']) gl.uniform1f(U[k], p[k]);
    gl.uniform1f(U.cell, this.cell * this.d);
    gl.uniform1f(U.time, (now / 1000) % 3600);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }
  kill() {
    this.dead = true; this.ro?.disconnect(); this.io?.disconnect();
    this.g?.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
