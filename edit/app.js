/* The workshop: change the game in the browser, play the result next to the code, hand the changes in. */
const REPO = 'shanxiangxiao99-del/tokyo-747',
  $ = (i) => document.getElementById(i),
  GAME = new URL('../game/', location).href;
/* every file worth opening, with what it is for */
const FILES = [
  ['index.html', '菜单、界面样式'], ['main.js', '模式、镜头、按键、提示'], ['hud.js', '屏幕上的地图和仪表'], ['sim.js', '飞行手感'],
  ['jet.js', '747 外形'], ['pit.js', '驾驶舱'], ['wreck.js', '飞机怎么断、怎么烧'], ['bldg.js', '楼怎么碎、怎么倒'], ['shards.js', '碎片'],
  ['office.js', '楼里的家具'], ['glass.js', '玻璃碎片'], ['room.js', '玻璃后面的房间'], ['blast.js', '爆炸'], ['fluid.js', '火和烟'], ['city.js', '城市和外墙'], ['places.js', '机场和地标'], ['struct.js', '桥和吊车'],
  ['cars.js', '车'], ['street.js', '行人和树'], ['rescue.js', '消防车、救护车'], ['live.js', '船、直升机、客机'], ['rain.js', '雨和闪电'],
  ['snd.js', '声音'], ['atc.js', '塔台说的话'], ['stunt.js', '竞速和特技'], ['test.js', '碰撞测试'], ['trouble.js', '随机故障'], ['loads.js', '乘客和载重'],
  ['signs.js', '店招牌'], ['roof.js', '屋顶'], ['ground.js', '地面坑洞'], ['fx.js', '画面和光'], ['env.js', '反光'], ['base.js', '天空和公共代码'],
];
/* numbers that anyone can change: label, note, file, where the number stands, from, to, step, unit */
const TUNE = [
  ['发动机推力', '越大飞得越猛（GTA 操作）', 'sim.js', /S\.gta \? ([\d.e+]+) \* \(1 \+/, 150000, 1500000, 10000, (v) => (v / 372000).toFixed(1) + ' 倍'],
  ['加力有多猛', '按住 E 的时候', 'sim.js', /\(S\.bo \|\| 0\) \* ([\d.]+)\)/, 0, 8, 0.1, (v) => '+' + Math.round(v * 100) + '%'],
  ['重力（飞机）', '小了像在月球', 'sim.js', /GR = ([\d.]+)/, 1.6, 20, 0.1, (v) => v.toFixed(1)],
  ['重力（碎片）', '小了碎片飘在空中', 'shards.js', /b\.vy -= ([\d.]+) \* dt/, 0.5, 20, 0.1, (v) => v.toFixed(1)],
  ['自由飞行：起始高度', '', 'main.js', /S\.set\(3900, ([\d.]+), 4300, 322/, 120, 3000, 10, (v) => v + ' 米'],
  ['自由飞行：起始速度', '', 'main.js', /S\.set\(3900, [\d.]+, 4300, 322, ([\d.]+)/, 70, 320, 1, (v) => Math.round(v * 3.6) + ' 公里/时'],
  ['最慢的慢动作', '按 T 切换，最后一档', 'main.js', /const SLOW = \[1, 0\.25, 0\.1, ([\d.]+)\]/, 0.005, 0.1, 0.005, (v) => '1/' + Math.round(1 / v)],
  ['街上最多多少人', '人越多越吃显卡', 'street.js', /const FMAX = q0 > 1 \? (\d+)/, 100, 1200, 20, (v) => v + ' 人'],
  ['同时在动的大碎块', '越多越壮观，也越卡', 'bldg.js', /ACT0 = G\.level > 1 \? ([\d.e+]+)/, 1000, 14000, 500, (v) => v + ' 块'],
];
const SCOPE = new URL('./', location).href,
  key = (n) => SCOPE + 'mine/' + n;
let box, cm, cur = null, orig = {}, mine = {}, timer;
const say = (t, c = '') => { $('msg').textContent = t; $('msg').className = c; };
const get = async (n) => orig[n] ?? (orig[n] = await (await fetch(GAME + n, { cache: 'no-cache' })).text());
const text = async (n) => mine[n] ?? (await get(n));
const keep = async (n, t) => {
  if (t === (await get(n))) { delete mine[n]; await box.delete(key(n)); }
  else { mine[n] = t; await box.put(key(n), new Response(t, { headers: { 'Content-Type': n.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' } })); }
  mark();
};
const mark = () => { for (const b of $('files').children) b.classList.toggle('ch', b.dataset.n in mine); };
/* does the file still read as a program? */
const check = (n, t) => { if (!n.endsWith('.js')) return ''; try { new Function(t); return ''; } catch (e) { return e.message; } };
const open = async (n) => {
  if (cur && cm) await keep(cur, cm.getValue());
  cur = n;
  for (const b of $('files').children) b.setAttribute('aria-current', b.dataset.n === (n || ''));
  $('tune').hidden = !!n; $('code').hidden = !n; $('undo').hidden = $('ai').hidden = !n;
  if (!n) { cur = null; await sliders(); return; }
  if (!cm) {
    cm = CodeMirror($('code'), { lineNumbers: true, matchBrackets: true, autoCloseBrackets: true, styleActiveLine: true, tabSize: 2, extraKeys: { 'Ctrl-S': run, 'Cmd-S': run, 'Ctrl-F': 'findPersistent', 'Cmd-F': 'findPersistent' } });
    cm.on('change', (_, c) => { if (c.origin === 'setValue') return; clearTimeout(timer); timer = setTimeout(() => cur && keep(cur, cm.getValue()), 500); });
  }
  const t = await text(n); if (cur !== n) return;
  cm.setOption('mode', n.endsWith('.html') ? 'htmlmixed' : 'javascript'); cm.setValue(t); cm.clearHistory(); cm.refresh();
  say(n + '：' + FILES.find((f) => f[0] === n)[1] + '。Ctrl+F 查找，Ctrl+S 运行。');
};
const sliders = async () => {
  const box2 = document.createDocumentFragment(), h = document.createElement('h2'), p = document.createElement('p');
  h.textContent = '不会写代码？拖这里'; p.textContent = '拖好以后点"运行我的版本"。想改别的，从左边选一个文件。'; box2.append(h, p);
  for (const [name, note, file, re, a, b, step, fmt] of TUNE) {
    const m = (await text(file)).match(re); if (!m) continue;
    const l = document.createElement('label'), o = document.createElement('output'), r = document.createElement('input'), s = document.createElement('span'), t = document.createElement('b');
    l.className = 't'; t.textContent = name; s.textContent = note; r.type = 'range'; Object.assign(r, { min: a, max: b, step }); r.value = +m[1]; o.textContent = fmt(+r.value);
    r.oninput = () => (o.textContent = fmt(+r.value));
    r.onchange = async () => { const q = await text(file); await keep(file, q.replace(re, (z, v) => z.replace(v, () => String(+r.value)))); say(name + '：' + fmt(+r.value) + '。点"运行我的版本"看效果。'); };
    l.append(t, o, r); if (note) l.append(s); box2.append(l);
  }
  $('tune').replaceChildren(box2);
};
const run = async () => {
  if (cur && cm) await keep(cur, cm.getValue());
  for (const n in mine) { const e = check(n, mine[n]); if (e) { say(n + ' 有语法错误，没有运行：' + e, 'bad'); return; } }
  $('cover').hidden = true; say('正在载入你的版本，改了 ' + Object.keys(mine).length + ' 个文件……');
  $('frame').src = 'run/index.html?t=' + Date.now(); if (innerWidth <= 900) document.body.classList.add('game');
};
addEventListener('message', (e) => { if (e.source === $('frame').contentWindow && e.data?.err) say('游戏报错：' + e.data.err + (e.data.file ? '（' + e.data.file + ' 第 ' + e.data.line + ' 行）' : ''), 'bad'); });
$('frame').addEventListener('load', () => { if ($('frame').src.includes('run/')) { say('已经是你的版本了。点一下游戏画面再操作。', 'ok'); $('frame').contentWindow.focus(); } });
$('run').onclick = $('run2').onclick = run;
$('big').onclick = () => { const g = document.body.classList.toggle('game'); $('big').textContent = g ? '回到代码' : '只看游戏'; if (!g && cm) cm.refresh(); };
$('undo').onclick = async () => { if (!cur) return; const n = cur; cm.setValue(await get(n)); await keep(n, await get(n)); say(n + ' 已经还原。'); };
/* ---- handing in ---- */
const dlg = (html) => { const d = $('dlg'); d.innerHTML = html; d.showModal(); return d; };
const pack = () => JSON.stringify({ game: 'tokyo-747', at: new Date().toISOString(), base: $('ver').textContent, files: mine });
const save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pack()], { type: 'application/json' })); a.download = 'tokyo747-changes.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('send').onclick = async () => {
  if (cur && cm) await keep(cur, cm.getValue());
  const L = Object.keys(mine); if (!L.length) { say('还没有改动。'); return; }
  const d = dlg(`<h2>提交我的改动</h2><p>改了 ${L.length} 个文件：${L.join('、')}</p>
   <div class="way"><b>没有 GitHub 账号</b><p>下载改动包，用微信或邮件发给 Kevin，他会合并进正式版。</p><div class="row"><button class="go" id="d1">下载改动包</button></div></div>
   <div class="way"><b>有 GitHub 账号</b><p>点一个文件：你的新代码会自动复制好，并打开 GitHub 的编辑页。在那里全选（Ctrl+A），粘贴（Ctrl+V），再点绿色的 Commit changes。有权限的人提交后大约一分钟游戏就更新了，没权限的会变成一个申请，等 Kevin 同意。</p><div class="row" id="d2"></div></div>
   <div class="row" style="justify-content:flex-end"><button id="d3">关闭</button></div>`);
  $('d1').onclick = save; $('d3').onclick = () => d.close();
  for (const n of L) { const b = document.createElement('button'); b.textContent = n; b.onclick = async () => { try { await navigator.clipboard.writeText(mine[n]); b.textContent = n + ' 已复制'; } catch { b.textContent = n + ' 复制失败，请下载改动包'; return; } window.open('https://github.com/' + REPO + '/edit/main/game/' + n, '_blank', 'noopener'); }; $('d2').append(b); }
};
$('ai').onclick = async () => {
  if (!cur) return; const n = cur, t = cm.getValue();
  const d = dlg(`<h2>让 AI 帮我改 ${n}</h2><p>点"复制"，粘贴给任何一个 AI，在最后写上你想要什么。它给你新代码以后，回到这里全选粘贴，再点运行。</p><div class="row"><button class="go" id="a1">复制</button><button id="a2">关闭</button></div>`);
  $('a2').onclick = () => d.close();
  $('a1').onclick = async () => { const q = `这是网页游戏《东京 747》（three.js 0.159，没有编译步骤）里的文件 ${n}。先读规则：https://raw.githubusercontent.com/${REPO}/main/AI-GUIDE.md\n请按我最后写的要求修改，只改需要改的地方，把完整的新文件给我。\n\n\`\`\`\n${t}\n\`\`\`\n\n我想要：`; try { await navigator.clipboard.writeText(q); $('a1').textContent = '已复制'; } catch { $('a1').textContent = '复制失败'; } };
};
/* somebody else's changes */
$('load').onclick = () => $('pick').click();
$('pick').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const j = JSON.parse(await f.text()); if (j.game !== 'tokyo-747') throw 0; const ok = Object.entries(j.files).filter(([n, t]) => FILES.some((q) => q[0] === n) && typeof t === 'string'); cur = null; for (const [n, t] of ok) await keep(n, t); await open(null); say('已载入 ' + ok.length + ' 个文件的改动，点"运行我的版本"。', 'ok'); } catch { say('这个文件不是改动包。', 'bad'); }
};
(async () => {
  if (!('serviceWorker' in navigator) || !window.caches) { say('这个浏览器不支持在线改装，请用新版 Chrome 或 Edge。', 'bad'); return; }
  await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) await new Promise((r) => { navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }); setTimeout(r, 3000); });
  box = await caches.open('tokyo747-mine');
  for (const r of await box.keys()) { const n = r.url.split('/mine/')[1]; mine[n] = await (await box.match(r)).text(); }
  const v = (await get('main.js')).match(/版本 ([\d.]+)/); $('ver').textContent = v ? '第 ' + v[1] + ' 版' : '';
  const T = document.createElement('button'); T.dataset.n = ''; T.innerHTML = '<b>快速改</b><span>拖滑块，不用写代码</span>'; T.onclick = () => open(null); $('files').append(T);
  for (const [n, d] of FILES) { const r = await fetch(GAME + n, { method: 'HEAD' }).catch(() => null); if (!r?.ok) continue; const b = document.createElement('button'); b.dataset.n = n; b.innerHTML = `<b>${n}</b><span>${d}</span>`; b.onclick = () => open(n); $('files').append(b); }
  mark(); await open(null);
})();
