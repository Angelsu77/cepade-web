/* Territorio de CEPADE: render propio (escena ficticia) con cinco capas alineadas.
   Cada etapa barre el terreno de cerca a lejos; la profundidad da paralaje. */
(() => {
const caja = document.getElementById('gemelo'), lienzo = document.getElementById('lienzo'); if (!caja || !lienzo) return;
const pasos = [...caja.querySelectorAll('.paso')], riel = [...caja.querySelectorAll('.riel button')], capaEt = caja.querySelector('.etiquetas'), dron = caja.querySelector('.dron'), ver = document.getElementById('comparar');
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
let etapa = 0, local = 0, antes = false;
const leer = () => { const r = caja.getBoundingClientRect(), t = Math.min(.9999, Math.max(0, -r.top / (r.height - innerHeight))) * pasos.length; etapa = Math.floor(t); local = t - etapa; caja.dataset.e = etapa;
  pasos.forEach((p, i) => p.classList.toggle('v', i === etapa)); riel.forEach((b, i) => b.setAttribute('aria-current', i === etapa ? 'step' : 'false')); };
addEventListener('scroll', leer, { passive: true }); addEventListener('resize', leer); leer();
riel.forEach((b, i) => b.onclick = () => scrollTo({ top: caja.getBoundingClientRect().top + scrollY + (caja.offsetHeight - innerHeight) * (i + .6) / pasos.length, behavior: quieto ? 'auto' : 'smooth' }));
if (ver) ver.onclick = () => { antes = !antes; ver.textContent = antes ? 'Ver después' : 'Ver antes'; };

/* Etiquetas: etapa, x %, y % sobre la imagen */
const E = [[2, 59.4, 47.8, 'Viviendas'], [2, 83.3, 37, 'Unidad residencial'], [2, 47.6, 53, 'Fuente hídrica'], [2, 25.9, 68, 'Escuela'], [2, 30, 26.6, 'Bosque'],
  [3, 28, 49.3, 'Ladera inestable'], [3, 50, 63, 'Zona inundable'], [3, 72, 24, 'Relieve y pendientes'],
  [4, 39.6, 69.9, 'Puente peatonal'], [4, 28, 49.3, 'Reforestación'], [4, 54.4, 60, 'Parque de ribera'], [4, 83.3, 37, 'Cubiertas renovadas y energía solar']]
  .map(([s, x, y, t]) => { const e = document.createElement('span'); e.textContent = t; capaEt.append(e); return { s, x, y, e }; });

const gl = lienzo.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }), falla = () => caja.classList.add('sin3d');
if (!gl) return falla();
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D nube,real,ia,datos,desp,prof;uniform vec2 esc,des,par;uniform float r[5];uniform float t;
vec3 barre(vec3 a,vec3 b,float g,float p){float f=p*1.16-.08,m=smoothstep(f+.012,f-.012,g);float l=(1.-smoothstep(0.,.030,abs(g-f)))*step(.002,p)*step(p,.998);return mix(a,b,m)+vec3(.42,1.,.76)*l*.75;}
void main(){vec2 u=v*esc+des;for(int i=0;i<3;i++){u=v*esc+des+par*(texture2D(prof,u).r-.32);}u=clamp(u,.001,.999);float bx=smoothstep(0.,.05,(v*esc+des).x);float g=texture2D(prof,u).g;
vec3 c=barre(vec3(.012,.055,.105),texture2D(nube,u).rgb,g,r[0]);c=barre(c,texture2D(real,u).rgb,g,r[1]);c=barre(c,texture2D(ia,u).rgb,g,r[2]);c=barre(c,texture2D(datos,u).rgb,g,r[3]);c=barre(c,texture2D(desp,u).rgb,g,r[4]);gl_FragColor=vec4(mix(vec3(.012,.102,.2),c,bx),1.);}`;
const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return falla(); gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
const u = n => gl.getUniformLocation(pr, n), U = { esc: u('esc'), des: u('des'), par: u('par'), r: u('r') };
let listas = 0; const T = [['nube', 'v_nube.webp'], ['real', 'v_antes.webp'], ['ia', 'v_ia.webp'], ['datos', 'v_datos.webp'], ['desp', 'v_despues.webp'], ['prof', 'v_prof.png']];
const cargar = () => T.forEach(([n, f], i) => { const im = new Image(); im.onload = () => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); } catch (e) { return falla(); }
  for (const [k, q] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, q); gl.uniform1i(u(n), i); if (++listas === T.length) { caja.classList.add('listo'); leer(); } }; im.onerror = falla; im.src = 'img/' + f; });

let w = 0, h = 0, sx = 1, sy = 1, movil = false; const AR = 16 / 9;
const medir = () => { w = lienzo.clientWidth; h = lienzo.clientHeight; if (!w) return; const d = Math.min(devicePixelRatio || 1, 2); lienzo.width = w * d; lienzo.height = h * d; gl.viewport(0, 0, lienzo.width, lienzo.height); movil = innerWidth < 900; const a = w / h; sx = a > AR ? 1 : a / AR; sy = a > AR ? AR / a : 1; };
new ResizeObserver(medir).observe(lienzo); medir();
const r = [0, 0, 0, 0, 0]; let px = 0, py = 0, mx = 0, my = 0, ant = null, giro = 0, vista = false, tp = 0, z = 1.05;
caja.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } if (ant !== null) { giro = Math.max(-.9, Math.min(.9, giro + (e.clientX - ant) / w * 1.6)); ant = e.clientX; } });
lienzo.addEventListener('pointerdown', e => ant = e.clientX); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => ant = null);
const suave = x => x * x * (3 - 2 * x);
const cuadro = t => { if (!vista) return; requestAnimationFrame(cuadro); if (listas < T.length || !w) return; const dt = Math.min(.05, (t - tp) / 1000 || .016); tp = t;
  for (let i = 0; i < 5; i++) { let m = etapa >= i ? 1 : 0; if (i === 0) m = etapa ? 1 : Math.min(1, .12 + local * 1.15); if (i === 4 && antes) m = 0; if (i === 2 && etapa === 4 && antes) m = 0; if (i === 3 && etapa === 4 && antes) m = 0; const v = quieto ? 9 : i ? .72 : 1.6, q = m - r[i]; r[i] += Math.sign(q) * Math.min(Math.abs(q), v * dt); }
  const os = quieto ? 0 : Math.sin(t * .00023) * .28; px += ((mx * .9 + giro + os) - px) * Math.min(1, dt * 3); py += (my * .7 - py) * Math.min(1, dt * 3); if (ant === null) giro *= 1 - dt * .25;
  const zm = (movil ? 1.05 : 1.01) + (etapa + local) * .012; z += (zm - z) * Math.min(1, dt * 1.5);
  const ex = sx / z, ey = sy / z, cx = movil ? .56 : .5, cy = movil ? .5 : .5, dx = movil ? Math.min(1 - ex, Math.max(0, cx - ex / 2)) : 1 - ex - .085, dy = Math.min(1 - ey, Math.max(0, cy - ey / 2)), Px = px * .034, Py = py * .022;
  gl.uniform2f(U.esc, ex, ey); gl.uniform2f(U.des, dx, dy); gl.uniform2f(U.par, Px, Py); gl.uniform1fv(U.r, r.map(suave)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (dron) { const on = etapa === 0 || etapa === 4, a = etapa ? 62 + Math.sin(t * .00022) * 9 : 90 - local * 34; dron.classList.toggle('v', on); dron.style.transform = `translate(${(a / 100 * w - px * 26).toFixed(1)}px,${(h * (movil ? .25 : .2) + Math.sin(t * .0011) * 6 + (etapa ? 0 : -local * h * .04)).toFixed(1)}px)`; }
  const us = []; for (const e of E) { const si = e.s === etapa && !(e.s === 4 && antes) && r[e.s] > .8; e.e.classList.toggle('v', si); if (!si) continue; const m = (e.a ||= e.e.offsetWidth) / 2, near = e.y / 100 * .55; let x = (e.x / 100 - dx - Px * (near - .32)) / ex * w, y = (e.y / 100 - dy - Py * (near - .32)) / ey * h - 14;
    if (x < (movil ? -40 : w * .37) || x > w + 40) { e.e.classList.remove('v'); continue; } x = Math.min(w - m - 10, Math.max(m + 10, x)); y = Math.max(124, y); for (let n = 0; n < 4; n++) for (const o of us) if (Math.abs(o[0] - x) < o[2] + m + 6 && Math.abs(o[1] - y) < 34) y = o[1] - 36; us.push([x, y, m]); e.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } };
let pedido = false; new IntersectionObserver(q => { const a = q[0].isIntersecting; if (a && !pedido) { pedido = true; cargar(); } if (a && !vista) { vista = true; requestAnimationFrame(cuadro); } vista = a; }, { rootMargin: '900px 0px' }).observe(caja);
})();
