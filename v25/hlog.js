/* The report of the superhuman mode (key Z). It writes down what he did, what became of every house he touched, what hit him and how often he fell, and above all every picture
   that took too long: when, what was going on, and which part of the game the time went into. At the end it says itself what looks wrong.
   It stays on this device; Z makes a picture of it, the button beside it copies the words. */
const Hl = { on: 0 };
{
  const NM = { 1: '擒拿', 2: '无下限', 3: '陨落', 4: '奇点', q: '苍', e: '抓车', r: '赫', f: 'Murasaki', g: '反转', x: '时间停止', v: '零域', jab: '左键拳', fist: '重拳', laser: '热视线', dash: '闪避', sprint: '冲刺', both: '苍赫合体', nuke: '紫色核爆', walk: '普通飞行' },
    BN = { rush: '冲撞', beam: '光束', orbs: '光球', slam: '砸地', fall: '陨落', cut: '斩', rain: '领域', spear: '火矛', web: '斩网', line: '地裂', dance: '瞬移连斩', fan: '火箭雨', rev: '看穿反击', whirl: '回旋斩', grip: '掐住摔出去', hurl: '掷石', mesh: '小网', crown: '斩环', moon: '月刃', drop: '天降', halt: '时停', purple: '紫', sphere: '大球', world: '断（大招）' },
    n1 = (v) => (Math.round(v * 10) / 10).toString(),
    clock = (t) => ((t / 60) | 0) + ':' + String((t % 60) | 0).padStart(2, '0');
  let D = null;
  const fresh = () => ({
    t: 0,
    ev: [],
    sk: {},
    hs: new Map(),
    dmg: {},
    took: {},
    die: [],
    slow: [],
    ctx: {},
    n: 0,
    sum: 0,
    gc: 0,
    gcMs: 0,
    gcMB: 0,
    mem: 0,
    memMax: 0,
    part: {},
    top: 0,
    spr: 0,
    km: 0,
    far: 0,
    wall: 0,
    boss: null,
    fights: [],
  });
  /* the parts of the game whose time is taken. Only a clock before and after: a few thousandths of a millisecond */
  const PT = {},
    wrap = (o, k, n) => {
      const f = o?.[k];
      if (typeof f !== 'function' || f.hl) return;
      const w = function (...a) {
        const t = performance.now();
        const r = f.apply(this, a);
        PT[n] = (PT[n] || 0) + performance.now() - t;
        return r;
      };
      w.hl = 1;
      o[k] = w;
    };
  let wr = 0;
  Hl.begin = () => {
    D = fresh();
    Hl.on = 1;
    Hl.D = D;
    if (!wr) {
      wr = 1;
      for (const [o, k, n] of [[Fj, 'step', '超人和敌人'], [Bo, 'step', 'boss'], [Bd, 'step', '楼的碎块'], [Fw, 'step', '倒楼骨架'], [Cars, 'step', '车'], [Str, 'step', '街上的人'], [Du, 'step', '假人'], [Du, 'draw', '假人画'], [Sh, 'step', '家具碎片'], [Gt, 'step', '小碎屑'], [St, 'step', '桥和塔'], [Bl, 'step', '爆炸'], [Fl, 'step', '火'], [Rx, 'step', '导弹'], [Rx, 'draw', '导弹画'], [Fx, 'frame', '画面'], [Bd, 'draw', '楼画'], [Wd, 'step', '天气']]) wrap(o, k, n);
    }
    for (const k in PT) PT[k] = 0;
    ev('进入超人模式');
  };
  Hl.end = () => {
    Hl.on = 0;
  };
  const ev = (Hl.ev = (s) => {
    if (!D) return;
    const l = D.ev[D.ev.length - 1];
    if (l && l[1] === s && D.t - l[0] < 3) return void (l[2] = (l[2] || 1) + 1);
    D.ev.push([D.t, s]);
    if (D.ev.length > 260) D.ev.splice(8, 40);
  });
  let doing = 'walk',
    dt0 = -9;
  /* what he is doing: the last thing, for as long as its effects are on the screen */
  const act = (k, l = 3) => ((doing = k), (dt0 = D.t + l));
  Hl.skill = (k) => {
    if (!D) return;
    const s = (D.sk[k] ??= { n: 0, d: 0, h: 0 });
    s.n++;
    if (k !== 'jab') ev('放 ' + (NM[k] || k));
    act(k, { 4: 5, v: 9, 3: 7, x: 7, f: 6, 2: 1, jab: 1 }[k] || 4);
  };
  Hl.mark = (k, l) => D && (ev(NM[k] || k), act(k, l), (D.sk[k] ??= { n: 0, d: 0, h: 0 }).n++);
  Hl.house = (B, y) => {
    if (!D || D.hs.has(B) || D.hs.size > 1500) return;
    D.hs.set(B, { t: D.t, y, k: now(), l: B.left, x: Math.round(B.x), z: Math.round(B.z), st: B.st, w: Math.round(B.w), d: Math.round(B.d), h: Math.round(B.h), n0: B.n0, can: Fw.can(B) ? 1 : 0, hou: B.hou ? 1 : 0 });
    const s = D.sk[now()];
    if (s) s.h++;
  };
  const now = () => (D.t < dt0 ? doing : Hr.fast && Hr.v.length() > 120 ? 'sprint' : Hr.lz ? 'laser' : 'walk');
  /* what he deals out, and to whom */
  Hl.dealt = (who, n, k) => {
    if (!D) return;
    const o = (D.dmg[who] ??= {});
    k = k || now();
    o[k] = (o[k] || 0) + n;
    if (D.sk[k]) D.sk[k].d += n;
  };
  Hl.took = (n, k) => {
    if (!D) return;
    k = k || (Bo.live && Bo.a ? BN[Bo.a.k] || Bo.a.k : Bo.live ? (Bo.giant?.on ? '修罗' : 'boss 飞出来的东西') : '导弹、坦克、机炮');
    D.took[k] = (D.took[k] || 0) + n;
    D.lastHit = k;
  };
  Hl.died = () => {
    if (!D) return;
    D.die.push([D.t, D.lastHit || '不明']);
    ev('倒下，被「' + (D.lastHit || '不明') + '」打倒');
  };
  Hl.stage = (s) => {
    if (!D) return;
    ev('boss：' + s);
    if (!D.boss) D.boss = { t: D.t, s: [], d: D.die.length };
    D.boss.s.push([D.t, s]);
  };
  Hl.won = (w) => {
    if (!D?.boss) return;
    D.fights.push({ w, T: D.t - D.boss.t, s: D.boss.s, die: D.die.length - D.boss.d });
    D.boss = null;
  };
  /* every picture */
  Hl.frame = (ms) => {
    if (!Hl.on || !D || !Fj.hero) return;
    const v = Hr.v?.length() || 0,
      k = now();
    D.t += Math.min(ms, 250) / 1000;
    D.n++;
    D.sum += ms;
    D.top = Math.max(D.top, v * 3.6);
    D.km += (v * Math.min(ms, 100)) / 1e6;
    if (k === 'sprint') D.spr += ms / 1000;
    const c = (D.ctx[k] ??= { n: 0, s: 0, m: 0, L: new Uint16Array(64) });
    c.n++;
    c.s += ms;
    c.m = Math.max(c.m, ms);
    c.L[Math.min(63, ms | 0)]++;
    let g = 0;
    const M = performance.memory;
    if (M) {
      const u = M.usedJSHeapSize / 1048576;
      if (D.mem && u < D.mem - 4) (D.gc++, (D.gcMB += D.mem - u), (g = 1), ms > 20 && (D.gcMs = Math.max(D.gcMs, ms)));
      D.mem = u;
      D.memMax = Math.max(D.memMax, u);
    }
    for (const q in PT) (D.part[q] = (D.part[q] || 0) + PT[q]);
    if (ms > 24 && D.n > 20) {
      const top = Object.entries(PT).sort((x, y) => y[1] - x[1]).slice(0, 3).filter((q) => q[1] > 0.5).map((q) => q[0] + ' ' + n1(q[1])).join('，');
      const e = { ms, t: D.t, k, top, cpu: G.cpuT || 0, dr: G.cpuR || 0, g, b: Bd.busy || 0, f: Fw.L.filter((q) => q.live || q.fall).length, d: Du.live || 0, late: Fx.late?.length || 0, x: Math.round(S.pos.x), z: Math.round(S.pos.z) };
      e.nw = D.late !== undefined && e.late > D.late ? 1 : 0;
      D.slow.push(e);
      if (D.slow.length > 80) {
        /* the worst are kept, and the newest */
        const w = D.slow.slice(0, -20).sort((x, y) => x.ms - y.ms)[0];
        D.slow.splice(D.slow.indexOf(w), 1);
      }
      D.slowN = (D.slowN || 0) + 1;
      if (ms > 50) D.slow50 = (D.slow50 || 0) + 1;
    }
    D.late = Fx.late?.length || 0;
    for (const q in PT) PT[q] = 0;
  };
  const p99 = (c, q = 0.99) => {
    let a = 0;
    for (let i = 0; i < 64; i++) if ((a += c.L[i]) >= c.n * q) return i + 1;
    return 64;
  };
  const houses = () => {
    const R = { all: 0, down: 0, half: 0, up: [], by: {} };
    for (const [B, o] of D.hs) {
      if (D.t - o.t < 6) continue;
      R.all++;
      const q = B.n0 ? B.left / B.n0 : 0,
        b = (R.by[o.k] ??= [0, 0]);
      b[0]++;
      if (q < 0.35) R.down++, b[1]++;
      else if (q < 0.8) R.half++;
      else R.up.push({ ...o, q });
    }
    return R;
  };
  /* what he should look at first */
  const verdict = (H) => {
    const O = [];
    const cs = Object.entries(D.ctx).filter((q) => q[1].n > 40);
    cs.sort((x, y) => p99(y[1]) - p99(x[1]));
    if (cs[0] && p99(cs[0][1]) > 20) O.push(`最容易卡的时候是「${NM[cs[0][0]] || cs[0][0]}」：最慢 1% 要 ${p99(cs[0][1])} 毫秒，最卡一下 ${cs[0][1].m.toFixed(0)} 毫秒`);
    const w = [...D.slow].sort((x, y) => y.ms - x.ms)[0];
    if (w && w.ms > 33) O.push(`最卡的一下 ${w.ms.toFixed(0)} 毫秒（${clock(w.t)}，${NM[w.k] || w.k}）：${w.nw ? '正在临时准备画面程序' : w.g ? '浏览器在清内存' : w.cpu + w.dr < w.ms * 0.5 ? '处理器不忙，多半是显卡或者别的程序' : '时间花在 ' + (w.top || '不明')}`);
    if (H.up.length) O.push(`有 ${H.up.length} 栋楼撞了却几乎没坏（下面有位置）`);
    if (D.die.length) {
      const c = {};
      for (const q of D.die) c[q[1]] = (c[q[1]] || 0) + 1;
      O.push('倒下 ' + D.die.length + ' 次：' + Object.entries(c).sort((x, y) => y[1] - x[1]).map((q) => `${q[0]} ${q[1]} 次`).join('，'));
    }
    const nu = ['1', '2', '3', '4', 'q', 'e', 'r', 'f', 'g', 'x', 'v'].filter((k) => !D.sk[k]);
    if (D.t > 120 && nu.length) O.push('一次都没用过的技能：' + nu.map((k) => NM[k]).join('、'));
    const ds = Object.entries(D.dmg).flatMap((q) => Object.entries(q[1])).reduce((m, [k, v]) => ((m[k] = (m[k] || 0) + v), m), {}),
      T = Object.values(ds).reduce((x, y) => x + y, 0);
    const bg = Object.entries(ds).sort((x, y) => y[1] - x[1])[0];
    if (bg && T > 100 && bg[1] > T * 0.6) O.push(`打 boss 六成以上的伤害来自「${NM[bg[0]] || bg[0]}」，这一招可能太强，或者别的太弱`);
    if (D.gc && D.gc / Math.max(1, D.t / 60) > 12) O.push(`浏览器清内存太勤：每分钟 ${n1(D.gc / (D.t / 60))} 次`);
    return O.length ? O : ['没有发现明显的问题'];
  };
  Hl.lines = () => {
    if (!D || !D.n) return [];
    const L = [],
      av = D.sum / D.n,
      H = houses(),
      all = { n: 0, L: new Uint32Array(64) };
    for (const k in D.ctx) (all.n += D.ctx[k].n), D.ctx[k].L.forEach((v, i) => (all.L[i] += v));
    L.push('════ 超人报告 ════');
    L.push(`玩了 ${clock(D.t)}，飞了 ${n1(D.km)} 公里，最快 ${D.top.toFixed(0)} 公里/时，冲刺 ${D.spr.toFixed(0)} 秒，破坏 $${Math.round((Bd.past || 0) + (Fj.harm || 0)).toLocaleString('en-US')}（计分）`);
    L.push('【先看这几条】');
    verdict(H).forEach((s, i) => L.push(`${i + 1}. ${s}`));
    L.push(`【流畅】平均 ${(1000 / av).toFixed(0)} 帧，最慢 1% ${(1000 / p99(all)).toFixed(0)} 帧，超过 24 毫秒 ${D.slowN || 0} 次，超过 50 毫秒 ${D.slow50 || 0} 次`);
    L.push(
      '各种情况（平均 / 最慢1% / 最卡，毫秒）：' +
        Object.entries(D.ctx)
          .filter((q) => q[1].n > 15)
          .sort((x, y) => p99(y[1]) - p99(x[1]))
          .map(([k, c]) => `${NM[k] || k} ${n1(c.s / c.n)}/${p99(c)}/${c.m.toFixed(0)}`)
          .join(' ｜ '),
    );
    L.push('每帧时间花在：' + Object.entries(D.part).map((q) => [q[0], q[1] / D.n]).sort((x, y) => y[1] - x[1]).slice(0, 10).map((q) => `${q[0]} ${q[1].toFixed(2)}`).join('，') + '（毫秒，大的包含小的）');
    [...D.slow].sort((x, y) => y.ms - x.ms).slice(0, 10).forEach((e) =>
      L.push(`  卡 ${e.ms.toFixed(0)} 毫秒 ${clock(e.t)} ${NM[e.k] || e.k} ｜ 计算 ${n1(e.cpu)} 画 ${n1(e.dr)} ｜ ${e.top || '—'} ｜ 飞块 ${e.b} 倒楼 ${e.f} 假人 ${e.d}${e.g ? ' ｜ 清内存' : ''}${e.nw ? ' ｜ 临时准备画面程序' : ''} ｜ x${e.x} z${e.z}`),
    );
    if (D.memMax) L.push(`内存 最多 ${D.memMax.toFixed(0)} MB，清了 ${D.gc} 次，共 ${D.gcMB.toFixed(0)} MB，清的时候最卡 ${D.gcMs.toFixed(0)} 毫秒`);
    L.push(`【楼】碰过 ${H.all} 栋（刚碰的不算）：塌了 ${H.down}，坏了一半 ${H.half}，几乎没坏 ${H.up.length}`);
    if (H.all) L.push('  各种方式：' + Object.entries(H.by).sort((x, y) => y[1][0] - x[1][0]).map(([k, v]) => `${NM[k] || k} ${v[1]}/${v[0]}`).join('，') + '（塌了/碰过）');
    H.up.slice(0, 10).forEach((o) => L.push(`  没坏：x${o.x} z${o.z} 风格${o.st} ${o.w}×${o.d}×${o.h}米 剩 ${(o.q * 100).toFixed(0)}%${o.can ? '' : ' 不走骨架'}${o.hou ? ' 小房子' : ''} 撞在 ${Math.round(o.y)} 米，用 ${NM[o.k] || o.k}`));
    L.push('【技能】' + Object.entries(D.sk).sort((x, y) => y[1].n - x[1].n).map(([k, s]) => `${NM[k] || k}×${s.n}${s.d ? ' 伤' + s.d.toFixed(0) : ''}${s.h ? ' 楼' + s.h : ''}`).join('，'));
    if (Object.keys(D.took).length) L.push('【挨打】' + Object.entries(D.took).sort((x, y) => y[1] - x[1]).map((q) => `${q[0]} ${(q[1] * 15).toFixed(0)}`).join('，') + '（血量）');
    for (const f of D.fights) L.push(`【打赢「${f.w}」】用了 ${clock(f.T)}，倒下 ${f.die} 次。` + f.s.map((q, i) => `${q[1]} ${clock(q[0] - f.s[0][0])}`).join(' → '));
    if (D.boss) L.push(`【正在打】${clock(D.t - D.boss.t)}，血 ${n1(Bo.hp || 0)}%，${D.boss.s.map((q) => q[1]).join(' → ')}${Bo.giant?.on ? '，修罗 ' + n1(Bo.giant.hp) + '%，已适应 ' + Bo.giant.no.map((k) => NM[k] || k).join('、') : ''}`);
    for (const w of ['boss', '修罗']) if (D.dmg[w]) L.push(`  打${w}的伤害：` + Object.entries(D.dmg[w]).sort((x, y) => y[1] - x[1]).map((q) => `${NM[q[0]] || q[0]} ${q[1].toFixed(0)}`).join('，'));
    L.push(`【现在】血 ${n1(Hr.hp)} 位置 x${S.pos.x.toFixed(0)} y${S.pos.y.toFixed(0)} z${S.pos.z.toFixed(0)} 速度 ${((Hr.v?.length() || 0) * 3.6).toFixed(0)} 动作 ${Hr.act?.k || '无'} 领域 ${Hr.dom ? '自己' : Bo.dm ? 'boss' : '无'} 破楼 ${Bd.L.length} 街上 ${Str.nf || 0} 人 假人 ${Du.live || 0}`);
    L.push('【经过】' + D.ev.slice(-70).map((e) => `${clock(e[0])} ${e[1]}${e[2] ? '×' + e[2] : ''}`).join(' · '));
    return L;
  };
}
