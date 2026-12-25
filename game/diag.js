/* Z (or F2): one key. Everything stops, the game looks itself over for all known kinds of mistakes, and a picture with every fact is on the clipboard at once.
   Clicking a spot marks it and copies again. */
const Dg = { on: !1, m: [], log: [], er: [], fr: [] };
{
  const $ = (i) => document.getElementById(i),
    n1 = (v) => (Math.round(v * 10) / 10).toString(),
    n3 = (v) => (Math.round(v * 1000) / 1000).toString(),
    xyz = (p) => [p.x, p.y, p.z].map(n1).join(','),
    clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  /* what happened lately, and what went wrong */
  Dg.ev = (s) => {
    Dg.log.push([G.t || 0, s]);
    if (Dg.log.length > 24) Dg.log.shift();
  };
  const bad = (s) => {
    s = clip(String(s).replace(/\s+/g, ' '), 210);
    const o = Dg.er.find((q) => q[1] === s);
    if (o) o[2]++;
    else {
      Dg.er.push([G.t || 0, s, 1]);
      if (Dg.er.length > 6) Dg.er.shift();
    }
  };
  addEventListener('error', (e) =>
    bad((e.message || 'error') + ' ' + String(e.filename || '').split('/').pop() + ':' + e.lineno + ' ' + (e.error?.stack || '').split('\n').slice(1, 3).join(' ')),
  );
  addEventListener('unhandledrejection', (e) => bad('promise ' + (e.reason?.message || e.reason)));
  for (const k of ['error', 'warn']) {
    const f = console[k].bind(console);
    console[k] = (...a) => {
      let s = a.map(String).join(' ');
      if (/computeBoundingSphere.*NaN/.test(s)) {
        /* The library passes the bad geometry as a second argument. A short
           caller and vertex index are useful; String(object) alone is not. */
        const geo = a.find((v) => v?.isBufferGeometry),
          pos = geo?.attributes?.position;
        let vertex = -1;
        if (pos) for (let i = 0; i < pos.count; i++)
          if (!Number.isFinite(pos.getX(i)) || !Number.isFinite(pos.getY(i)) || !Number.isFinite(pos.getZ(i))) {
            vertex = i;
            break;
          }
        const caller = (new Error().stack || '').split('\n').map((l) => l.match(/[^/\s(]+\.js:\d+:\d+/)?.[0])
          .find((l) => l && !/three\.min\.js|diag\.js/.test(l));
        const owner = geo && typeof G !== 'undefined' ? G.scene?.getObjectByProperty?.('geometry', geo) : null,
          mat = Array.isArray(owner?.material) ? owner.material[0] : owner?.material,
          label = owner ? clip((owner.name || owner.type) + '/' + (owner.parent?.name || owner.parent?.type || '-'), 32) : '?',
          material = clip(mat?.name || mat?.type || '?', 22),
          attrs = clip(Object.keys(geo?.attributes || {}).join(','), 42);
        s = 'geometry NaN ' + (caller || 'unknown caller') + ' ' + (geo?.type || 'unknown') +
          ' vertices ' + (pos?.count ?? '?') + ' first invalid ' + vertex +
          ' owner ' + label + ' mat ' + material + ' idx ' + (geo?.index?.count ?? 0) + ' attrs ' + attrs + ' | ' + s;
      }
      if (!/deprecated|updateRange|GPU stall|preload/i.test(s)) bad(k[0] + ': ' + s);
      f(...a);
    };
  }
  Dg.frame = (dt) => {
    Dg.fr.push(dt * 1000);
    if (Dg.fr.length > 900) Dg.fr.splice(0, 300);
  };
  const st = ['空', '站着', '飞着', '落下了', '跟着上层掉'];
  /* everything about one spot */
  const spot = (m, i) => {
    const p = m.h?.p,
      L = [`#${i + 1} 屏幕 ${m.x | 0},${m.y | 0}`];
    if (!p) return L[0] + ' 天空';
    L[0] += ` 世界 ${xyz(p)} 距离 ${n1(m.h.t)}`;
    if (m.h.b && m.h.b !== 'w') L.push('机体块 ' + (m.h.b.name || m.h.b.id || Wr.B.indexOf(m.h.b)));
    if (m.h.b === 'w') L.push('飞机');
    const d = G.cam.getWorldDirection(V3()),
      q = p.clone().addScaledVector(d, 0.6),
      w = Bd.L.length ? Bd.where(q.x, q.y, q.z) || Bd.where(p.x, p.y, p.z) : null,
      c = City.hit(q.x, q.y, q.z) || City.hit(p.x, p.y, p.z);
    if (w) {
      const B = w.B;
      L.push(
        `破楼 x${n1(B.x)} z${n1(B.z)} w${n1(B.w)} d${n1(B.d)} h${n1(B.h)} y0 ${n1(B.y0)} 风格${B.st} 种子${n3(B.sd)} 格${B.nx}×${B.nz}×${B.ny} 剩${B.left}/${B.n0} 倒${B.falls.length} 此格${B.cs[w.c]}`,
      );
    } else if (c?.b) {
      const b = c.b;
      L.push(`楼 x${n1(b[0])} z${n1(b[1])} w${n1(b[2])} d${n1(b[3])} 顶${n1(b[4])} 底${n1(b[6] || 0)} 编号${b[8]}`);
    } else L.push('地类 ' + City.cls(p.x, p.z));
    let near = [];
    for (const k in Sh.k)
      for (const b of Sh.k[k].L)
        if (b.s > 0) {
          const e = (b.x - p.x) ** 2 + (b.y - p.y) ** 2 + (b.z - p.z) ** 2;
          if (e < 9) near.push([e, `${k}/${b.z0}${b.el ? 'e' : ''}`]);
        }
    near.sort((a, b) => a[0] - b[0]);
    if (near.length) L.push('旁边碎片 ' + near.slice(0, 5).map((e) => e[1]).join(' ') + ` 共${near.length}`);
    const X = Bd.X;
    near = [];
    for (let n = 0; n < Bd.ST.length; n++)
      if (Bd.ST[n]) {
        const e = (X[n * 3] - p.x) ** 2 + (X[n * 3 + 1] - p.y) ** 2 + (X[n * 3 + 2] - p.z) ** 2;
        if (e < 16) near.push([e, n]);
      }
    near.sort((a, b) => a[0] - b[0]);
    if (near.length) L.push('楼块 ' + near.slice(0, 4).map((e) => st[Bd.ST[e[1]]]).join(' ') + ` 共${near.length}`);
    return L.join(' | ');
  };
  /* the game checks itself: every kind of mistake that has ever been reported */
  const look = () => {
    const O = [],
      say = (t, L) => L.length && O.push(`${t} ${L.length}处 ` + L.slice(0, 3).map(xyz).join(' ')),
      on = (x, y, z) => !!(Bd.where(x, y, z) || City.hit(x, y, z)) || Math.max(City.ground(x, z), Bd.pile(x, z)) > y - 1.4;
    let L = [];
    for (const k in Sh.k) for (const b of Sh.k[k].L) if (b.s > 0 && b.z0 === 2 && b.y > GY + 3 && !on(b.x, b.y - 0.7, b.z)) L.push(b);
    say('碎片悬空', L);
    L = [];
    const X = Bd.X,
      H = Bd.H;
    for (let n = 0; n < Bd.ST.length; n++)
      if (Bd.ST[n] === 3) {
        const o = n * 3,
          y = X[o + 1] - Math.min(H[o], H[o + 1], H[o + 2]) - 0.6;
        if (y > GY + 3 && !on(X[o], y, X[o + 2])) L.push(V3(X[o], X[o + 1], X[o + 2]));
      }
    say('楼块悬空', L);
    L = [];
    if (S.wreck)
      for (const b of Wr.B)
        if (b.on && b.rest > 1.4 && b.p.y > GY + 6) {
          const r = Math.max(b.x[0], b.x[1]) + 1.5;
          if (!on(b.p.x, b.p.y - r, b.p.z)) L.push(b.p);
        }
    say('机体悬空', L);
    L = [];
    for (const B of Bd.L)
      if (B.left > 6 && !B.falls.some((f) => !f.done) && B.y0 < GY + 2) {
        const N = B.nx * B.nz;
        for (let j = 0; j < Math.min(B.ny - 1, 60); j++) {
          let a = 0,
            u = 0;
          for (let i = 0; i < N; i++) {
            if (B.cs[j * N + i]) a++;
            if (B.cs[(j + 1) * N + i]) u++;
          }
          if (u > 2 && a < u * 0.2) {
            L.push(V3(B.x, B.y0 + B.ys[j], B.z));
            break;
          }
        }
      }
    say('楼没支撑还站着', L);
    const q = G.diag().extra?.() || [];
    for (const [t, l] of q) say(t, l);
    const a = [...Dg.fr].sort((x, y) => x - y);
    if (a.length > 60 && a[(a.length * 0.99) | 0] > 34) O.push(`卡顿：最慢1%的画面要 ${n1(a[(a.length * 0.99) | 0])}ms`);
    if (![S.pos.x, S.pos.y, S.pos.z, S.vel.x, G.cam.position.x].every(Number.isFinite)) O.push('数值坏了（NaN）');
    return O;
  };
  const lines = (Dg.lines = (all = !0) => {
    const d = G.diag(),
      a = [...Dg.fr].sort((x, y) => x - y),
      n = a.length || 1,
      av = a.reduce((x, y) => x + y, 0) / n,
      t = new Date(),
      c = G.cam,
      L = [];
    L.push(`东京 747 诊断  ${d.ver}  ${t.toLocaleDateString('zh-CN')} ${t.toLocaleTimeString('en-US')}  ${d.gpu}`);
    L.push(`画面 ${d.q} ${Fx.W}×${Fx.H} 缩放${n3(d.scl)}  帧率 ${(1000 / av) | 0} 最慢1% ${(1000 / (a[Math.floor(n * 0.99)] || av)) | 0} 最卡 ${n1(a[n - 1] || 0)}ms  ${d.pf || ''}`);
    if (Fx.gpuText()) L.push(`${Fx.gpuText()}  处理器 计算 ${(G.cpuT || 0).toFixed(1)} 画 ${(G.cpuR || 0).toFixed(1)}ms  绘制 ${Fx.calls} 次 ${((Fx.tris || 0) / 1e6).toFixed(1)}百万面`);
    if (G.loaded) L.push('加载秒数 ' + G.loaded);
    if (Fx.dearText()) L.push(Fx.dearText());
    L.push(`玩法 ${d.game}${S.gta ? ' GTA' : ''} 状态 ${d.mode} 天气 ${G.skyP?.k} 时间 ${n1(G.t)} 慢放 ${n3(d.ts)} 镜头 ${d.view}`);
    L.push(`飞机 ${S.wreck ? '已撞' : S.alive ? '在飞' : '停'} 位置 ${xyz(S.pos)} 速度 ${xyz(S.vel)} (${n1(S.V * 3.6)}公里/时) 朝向 ${n1(S.hdg())} 俯仰 ${n1(S.pitch())} 倾斜 ${n1(S.bank())} 油门 ${n3(S.thr)} 襟翼 ${n3(S.flap)} 轮 ${n3(S.gear)}`);
    if (d.snap) L.push(`重演起点 ${d.snap}`);
    if (S.impact) L.push(`撞点 ${xyz(S.impact.pt)} 撞速 ${xyz(S.impact.vel)} 撞后 ${n1(Wr.t || 0)}秒 ${d.crash || ''}`);
    L.push(`镜头 ${xyz(c.position)} 方向 ${[...c.getWorldDirection(V3()).toArray()].map(n3).join(',')} 视角 ${n1(c.fov)} 烟 ${G.smkI}`);
    let el = 0,
      ly = 0;
    for (const k in Sh.k)
      for (const b of Sh.k[k].L)
        if (b.z0 === 2) {
          ly++;
          if (b.el) el++;
        }
    L.push(
      `数量 破楼 ${Bd.L.length} 正在倒 ${Bd.L.reduce((q, B) => q + B.falls.filter((f) => !f.done).length, 0)} 飞块 ${Bd.busy} 站块 ${Bd.stand} 碎片飞 ${Sh.live} 碎片躺 ${ly}(高处${el}) 细屑 ${Gt.n} 火 ${Bl.fires.length} 伤 ${Dm.J?.length || 0}`,
    );
    const bb = G.load('tk-bb', '');
    if (bb) L.push('上次崩溃 ' + bb);
    if (Fx.bad().length) L.push('跳过的画面程序 ' + Fx.bad().join(' '));
    if (Fx.late.length)
      L.push(`后来才准备的画面程序 ${Fx.late.length} 个：${Fx.late.slice(-6).map((e) => n1(e[0]) + " " + (e[3] || e[2]) + (e[1] ? '' : '（临时编译）')).join('、')}`);
    const au = all ? look() : [];
    L.push('自动检查 ' + (au.length ? au.join(' ｜ ') : '没发现已知的问题'));
    Dg.m.forEach((m, i) => L.push(spot(m, i)));
    if (Dg.er.length) for (const e of Dg.er.slice(-4)) L.push(`报错${e[2] > 1 ? '×' + e[2] : ''} [${n1(e[0])}] ${e[1]}`);
    else L.push('报错 没有');
    L.push('经过 ' + Dg.log.slice(-16).map((e) => n1(e[0]) + ' ' + e[1]).join(' · '));
    return L;
  });
  const ring = (g, x, y, i, k) => {
    g.lineWidth = 7 * k;
    g.strokeStyle = '#000a';
    g.beginPath();
    g.arc(x, y, 30 * k, 0, 7);
    g.stroke();
    g.lineWidth = 4 * k;
    g.strokeStyle = '#ff2d4a';
    g.stroke();
    g.fillStyle = '#ff2d4a';
    g.beginPath();
    g.arc(x + 26 * k, y - 26 * k, 14 * k, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.font = `700 ${18 * k}px Arial`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(i + 1, x + 26 * k, y - 25 * k);
  };
  /* picture above, facts below */
  Dg.make = () => {
    G.diag().shoot();
    const v = G.diag().canvas,
      W = 1280,
      k = W / innerWidth,
      H = Math.round(innerHeight * k),
      c = document.createElement('canvas');
    let g = c.getContext('2d');
    const F = '15px "Microsoft YaHei","PingFang SC",Consolas,sans-serif';
    g.font = F;
    const T = [];
    for (const s of lines()) {
      let q = '';
      for (const ch of s) {
        if (g.measureText(q + ch).width > W - 28) {
          T.push(q);
          q = '    ';
        }
        q += ch;
      }
      T.push(q);
    }
    c.width = W;
    c.height = H + T.length * 21 + 22;
    g = c.getContext('2d');
    g.fillStyle = '#0a1016';
    g.fillRect(0, 0, W, c.height);
    g.drawImage(v, 0, 0, W, H);
    for (const id of ['map', 'dial', 'inst']) {
      const e = $(id),
        r = e?.getBoundingClientRect();
      if (r?.width && getComputedStyle(e).display !== 'none' && !$('hud').hidden) g.drawImage(e, r.left * k, r.top * k, r.width * k, r.height * k);
    }
    Dg.m.forEach((m, i) => ring(g, m.x * k, m.y * k, i, 1));
    g.font = F;
    g.textAlign = 'left';
    g.textBaseline = 'top';
    T.forEach((s, i) => {
      g.fillStyle = (s.startsWith('报错') && !s.includes('没有')) || (s.startsWith('自动检查') && !s.includes('没发现')) ? '#ff8a8a' : s.startsWith('#') ? '#ffd76a' : '#dfe8ee';
      g.fillText(s, 14, H + 12 + i * 21);
    });
    return c;
  };
  const show = () => {
    const z = document.documentElement.lang[0] === 'z';
    $('dgT').textContent = z ? '正在打包…' : 'Packing…';
    $('dgX').textContent = z ? '继续玩' : 'Go on';
    $('dgP').hidden = !0;
    $('dgR').replaceChildren(
      ...Dg.m.map((m, i) => {
        const e = document.createElement('i');
        e.style.left = m.x + 'px';
        e.style.top = m.y + 'px';
        e.textContent = i + 1;
        return e;
      }),
    );
  };
  Dg.open = (v) => {
    if (v === Dg.on || (v && !G.diag?.().ok)) return;
    Dg.on = v;
    $('dg').hidden = !v;
    if (v) {
      Dg.m = [];
      Dg.was = G.diag().hold(!0);
      show();
      requestAnimationFrame(() => setTimeout(copy, 0));
    } else if (Dg.was) G.diag().hold(!1);
  };
  $('dg').addEventListener('pointerdown', (e) => {
    if (e.target.closest('div#dgB')) return;
    if (Dg.m.length > 5) Dg.m.shift();
    Dg.m.push({ x: e.clientX, y: e.clientY, h: G.diag().under(e.clientX, e.clientY) });
    show();
    copy();
  });
  $('dgX').onclick = () => Dg.open(!1);
  const copy = () => {
    const z = document.documentElement.lang[0] === 'z',
      c = Dg.make(),
      b = new Promise((r) => c.toBlob(r, 'image/png'));
    const done = (ok) => {
      if (ok) $('dgT').textContent = z ? '已经复制好了，回聊天框按 Ctrl+V。想标出位置就点一下画面' : 'Copied: press Ctrl+V in the chat. Click the picture to mark a spot';
      else {
        $('dgT').textContent = z ? '浏览器不让自动复制：在下面的图上点右键，选“复制图片”' : 'Right click the picture below and choose "Copy image"';
        const im = $('dgP');
        im.src = c.toDataURL('image/png');
        im.hidden = !1;
      }
    };
    try {
      navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(
        () => done(1),
        () => done(0),
      );
    } catch {
      done(0);
    }
  };
  addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'F2' || (e.code === 'KeyZ' && !e.ctrlKey && !e.metaKey && !e.altKey)) {
        if (e.repeat) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        Dg.open(!Dg.on);
      } else if (Dg.on) {
        e.stopImmediatePropagation();
        if (e.key === 'Escape') Dg.open(!1);
        else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          Dg.open(!1);
        }
      } else if (!e.repeat && e.key.length < 12) Dg.ev('键' + (e.key === ' ' ? '空格' : e.key));
    },
    !0,
  );
}
