// 불꽃, 종잇조각, 베기 자국, 그림자: 매 프레임 사각형 한 묶음으로 그린다
import * as THREE from 'three';
const MAX = 1600, R = Math.random;
export const K = { spark: 0, glow: 1, paper: 2, ring: 3, kunai: 4, arc: 5, shade: 6, fan: 7, lamp: 8, wave: 9 };
export function effects(uCam) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = [0, 1, 2].map(i => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('i' + i, a); return a; });
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uCam },
    vertexShader: `in vec4 i0,i1,i2; out vec2 v; flat out vec4 c; flat out vec2 k; void main(){ v=position.xy; c=i2; k=i1.zw; int m=int(i1.z+.5); vec2 p=position.xy*i1.xy; float s=sin(i0.w),q=cos(i0.w); vec3 w; if(m==6||m==3) w=vec3(p.x,0.,p.y); else if(m==2) w=vec3(p.x*q-p.y*s*cos(i1.w),p.x*s+p.y*q*cos(i1.w),p.y*sin(i1.w)); else w=vec3(p.x*q-p.y*s,p.x*s+p.y*q,0.); gl_Position=projectionMatrix*viewMatrix*vec4(i0.xyz+w,1.); if(m==1||m==5) gl_Position.z-=.02*gl_Position.w*.02; }`,
    fragmentShader: `precision highp float; in vec2 v; flat in vec4 c; flat in vec2 k; out vec4 o; void main(){ int m=int(k.x+.5); float r=length(v),a=0.; vec3 e=c.rgb;
      if(m==0){ a=exp(-v.y*v.y*5.)*smoothstep(1.,.2,abs(v.x)); o=vec4(e*a*c.a,0.); }
      else if(m==1){ a=pow(max(0.,1.-r),2.2); o=vec4(e*a*c.a,0.); }
      else if(m==2){ o=vec4(e*(.7+.3*abs(cos(k.y)))*c.a,c.a); }
      else if(m==3){ a=smoothstep(.72,.93,r)*smoothstep(1.,.95,r); o=vec4(e*a*c.a,0.); }
      else if(m==4){ float w=v.x>-.1?.5*(1.-v.x)/1.1:.16; float h=smoothstep(w,w-.12,abs(v.y)); if(h<.02) discard; o=vec4(e*h,h); }
      else if(m==5){ float t=atan(v.y,v.x)/2.35; float p=k.y; float hd=mix(-1.1,.92,min(1.,p*2.6)), tl=mix(-1.1,.85,smoothstep(.15,1.,p)); float al=smoothstep(tl-.05,tl+.5,t)*smoothstep(hd+.02,hd-.06,t); float th=.30*sin(clamp((t+1.)*.5,0.,1.)*3.14159); float q=(.93-r)/max(th,.01); a=al*step(0.,q)*smoothstep(1.,0.,q)*smoothstep(1.,.9,p); float core=smoothstep(.35,0.,q); o=vec4((e*a*1.3+vec3(1.)*core*a*1.5)*c.a,a*.25*c.a); }
      else if(m==6){ a=smoothstep(1.,.15,r)*c.a; o=vec4(0.,0.,0.,a); }
      else if(m==7){ float t=atan(v.y,v.x+.75), l=length(v+vec2(.75,0.)); a=smoothstep(.62,.58,abs(t))*step(.3,l)*smoothstep(1.62,1.58,l); if(a<.05) discard; float rb=.75+.25*cos(t*42.); o=vec4(e*rb*(l>1.42?1.7:.8)*a,a); }
      else if(m==8){ float w=v.x*v.x*1.5+v.y*v.y; a=smoothstep(1.,.86,w); vec3 h=mix(e,vec3(1.,.93,.7)*1.6,smoothstep(.9,.0,w)); h*=.8+.2*cos(v.y*22.); o=vec4(h*a*2.6,a); }
      else { float f=1.-abs(v.x), h=(v.y+1.)*.5; a=f*f*smoothstep(1.,0.,h/(.25+.75*f)); o=vec4(e*a*c.a,a*.2); } }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 8; let n = 0; const P = [];
  const put = (x, y, z, sx, sy, rot, kind, ex, r, gg, b, a) => { if (n >= MAX) return; const o = n++ * 4, [p, q, s] = [A[0].array, A[1].array, A[2].array]; p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = rot; q[o] = sx; q[o + 1] = sy; q[o + 2] = kind; q[o + 3] = ex; s[o] = r; s[o + 1] = gg; s[o + 2] = b; s[o + 3] = a; };
  const add = o => { if (P.length < 1100) P.push({ vx: 0, vy: 0, vz: 0, g: 0, dr: 0, rot: 0, vr: 0, s: .05, life: 1, age: 0, c: [1, 1, 1], k: 'spark', ...o }); };
  return {
    mesh, put, add, clear() { P.length = 0; },
    sparks(x, y, z, k, col, sp = 9, dir = 0) { for (let i = 0; i < k; i++) { const a = dir ? (R() - .5) * 1.7 + (dir < 0 ? Math.PI : 0) : R() * 6.283, v = sp * (.3 + R()); add({ x, y, z: z + (R() - .5) * .4, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, vz: (R() - .5) * sp * .5, g: 14, dr: 2.2, life: .22 + R() * .35, s: .018 + .02 * R(), c: col }); } },
    scraps(x, y, z, k, col = [.80, .70, .54], sp = 5, dir = 0) { for (let i = 0; i < k; i++) { const a = R() * 6.283, v = sp * (.2 + R()); add({ k: 'paper', x: x + (R() - .5) * .5, y: y + (R() - .5) * 1.3, z: z + (R() - .5) * .5, vx: Math.cos(a) * v + dir * sp * .8, vy: Math.sin(a) * v + 1.5, vz: (R() - .5) * sp, g: 3.2, dr: 2.6, rot: R() * 6, vr: (R() - .5) * 12, life: .9 + R() * 1.1, s: .05 + .10 * R(), c: col.map(q => q * (.7 + .5 * R())) }); } },
    dust(x, y, z, k, up, w = 1) { for (let i = 0; i < k; i++) { const d = R() < .5 ? -1 : 1; add({ k: 'glow', x: x + (R() - .5) * w, y: y + up * .1, z: z + (R() - .5) * 1.6, vx: d * (1 + 4 * R()) * w, vy: up * (.4 + 1.2 * R()), vz: R() - .5, dr: 4, life: .4 + .4 * R(), s: .22 + .3 * R(), gr: 1.2, c: [.20, .13, .08] }); } },
    arc(x, y, z, size, rot, flipY, col, life = .22, zr = 0) { add({ k: 'arc', x, y, z, s: size, sy: size * (flipY ? -1 : 1) * (.62 + zr), rot, life, c: col }); },
    ring(x, y, z, size, col) { add({ k: 'ring', x, y, z, s: .3, gr: size * 3, life: .38, c: col, dr: 0 }); },
    line(x0, y0, x1, y1, z, col, w = .09, life = .3) { add({ k: 'line', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z, s: Math.hypot(x1 - x0, y1 - y0) / 2 + .8, sy: w, rot: Math.atan2(y1 - y0, x1 - x0), life, c: col }); },
    begin() { n = 0; },
    end(dt, up) { let j = 0; for (const p of P) { p.age += dt; if (p.age >= p.life) continue; P[j++] = p; const f = Math.exp(-p.dr * dt), q = p.age / p.life; p.vx *= f; p.vy = p.vy * f - p.g * up * dt; p.vz *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; if (p.gr) p.s += p.gr * dt; const fd = 1 - q, c = p.c;
        if (p.k === 'spark') { const v = Math.hypot(p.vx, p.vy); put(p.x, p.y, p.z, p.s + v * .022, p.s, Math.atan2(p.vy, p.vx), 0, 0, c[0], c[1], c[2], fd * 3); }
        else if (p.k === 'paper') put(p.x, p.y, p.z, p.s, p.s * .7, p.rot, 2, p.rot * 1.7, c[0], c[1], c[2], Math.min(1, fd * 4)); else if (p.k === 'glow') put(p.x, p.y, p.z, p.s, p.s, 0, 1, 0, c[0], c[1], c[2], fd * (p.a || 1)); else if (p.k === 'arc') put(p.x, p.y, p.z, p.s, p.sy, p.rot, 5, q, c[0], c[1], c[2], 1); else if (p.k === 'ring') put(p.x, p.y, p.z, p.s, p.s, 0, 3, 0, c[0], c[1], c[2], fd * 2); else put(p.x, p.y, p.z, p.s, p.sy * fd, p.rot, 0, 0, c[0], c[1], c[2], 2.5); } P.length = j;
      g.instanceCount = n; for (const a of A) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } },
  };
}
