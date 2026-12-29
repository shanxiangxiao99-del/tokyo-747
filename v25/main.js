/* Game: text, modes, coaching, warnings, cameras, controls, loop. */
{
  const $ = (i) => document.getElementById(i);
  const T0 = {
    zh: {
      title: '东京 747',
      sub: '四台发动机，250 吨，真实的东京。飞过去，或者撞上去。',
      load: '正在搭建东京',
      comp: '正在为你的显卡准备画面 {a}%，第一次要久一点，以后很快',
      gpu: '显卡程序被系统重启了，正在恢复',
      gpu3: '显卡程序被系统关掉了，正在自己恢复，不用重启 Chrome（{a} 秒）',
      gpu4: 'Chrome 还没放行。按一下 F5 刷新网页就能继续，不用重启 Chrome',
      tour: '起飞环游',
      tour2: '从登机口出发，起飞，飞过地标再降落',
      land: '城市进近',
      land2: '飞过城市上空，降落你选的机场',
      free: '自由飞行',
      free2: '每次从不同的地标旁边开始，想怎么飞都行',
      jet: '开 F-22',
      hero: '超人：零',
      hero2: '左键出拳，按住蓄力重拳，右键热视线。两个大招：时间停止、零域。破坏太多，「一」会来找你',
      jet2: '机炮、导弹、炸弹，整座城市随便你炸',
      fire: '发动机起火',
      fire2: '2 号发动机着火，灭火并迫降',
      test: '碰撞测试',
      test2: '坐满假人的 747 撞混凝土墙、撞钢柱、平摔',
      q: '画质',
      qs: ['低', '高', '极致'],
      sky: '时间',
      skies: ['黄昏', '正午', '蓝调', '夜晚', '雨天', '雷雨夜', '下雪', '雪夜'],
      apt: '机场',
      gt: '起飞',
      gts: ['从登机口开始', '直接上跑道'],
      ast: '辅助驾驶',
      on: '开',
      off: '关',
      snd: '声音',
      trb: '随机故障',
      ctl: '操作',
      ctls: ['GTA 5', '真实飞行'],
      smk: '烟雾',
      smks: ['极少', '少', '正常'],
      lang: 'English',
      reload: '改画质需要重新载入，约几秒。',
      keys: [
        ['W S', '油门'],
        ['A D', '左右偏航'],
        ['小键盘 8 5', '压机头 / 抬机头（或 ↑ ↓）'],
        ['小键盘 4 6', '左右翻滚（或 ← →）'],
        ['鼠标右键', '按住用鼠标飞'],
        ['鼠标左键 滚轮', '转镜头，拉近拉远'],
        ['V', '第三人称 / 第一人称'],
        ['E', '离开机长座位，走进客舱（WASD 走，Shift 快走）'],
        ['C', '按住向后看'],
        ['1 2 3 4', '其他视角'],
        ['T', '慢动作'],
        ['F', '热焰弹'],
        ['U', '叫战斗机来'],
        ['G J', '起落架、襟翼（平时自动）'],
        ['空格 B', '落地后刹车反推 / 减速板'],
        ['X', '发动机灭火'],
        ['L H', '换时间 / 隐藏界面'],
        ['E', '加力（做特技会充得更快）'],
        ['P 或 空格', '随时暂停，撞到一半也行'],
        ['R M', '重来 / 静音'],
        ['N', '塔台通话开 / 关'],
        ['J', '极端天气（GTA 模式），再按 1 到 7 选'],
        ['- +', '音量'],
        [
          '撞完或暂停时',
          '像幽灵一样飞：W A S D 走，E 上升，Q 下降，← → 转向，按住鼠标转头，滚轮前进，Shift 加速，什么都能穿过去。1 到 9 换机位，K 截图',
        ],
        ['Z', '一键诊断：截图和数据自动复制，贴给 Claude'],
      ],
      t: {
        thr: '按住 [W]，油门推到底',
        roll: '滑跑中，用 [A] [D] 保持在中线上',
        rot: '速度够了，按住 [↓] 抬头',
        gear: '离地了，保持机头朝上',
        flap: '加速爬升，襟翼和起落架会自己收好',
        wp: '飞往 *{n}*',
        final: '对准 *{r} 跑道*：速度 *{v} 节*，跟着紫色菱形飞',
        app: '准备降落：减速到 *{v} 节*，襟翼和起落架会自己放',
        flare: '收光油门，轻轻抬头',
        brake: '落地了，按住 [空格] 刹车和反推',
        free: '',
        fire: '*2 号发动机起火！* 按 [X] 灭火',
        fired: '火灭了。少一台发动机，稳住，降落 *22 跑道*',
      },
      wp: {
        sea: '海湾沙滩',
        twist: '旋转高楼',
        tiananmen: '天安门',
        cntower: 'CN 塔',
        opener: '开瓶器大楼',
        needle: '沙漠针塔',
        bamboo: '竹节塔',
        bullet: '子弹楼',
        sail: '风帆酒店',
        orb: '大圆球',
        ring: '圆环大楼',
        sky: '天空船三塔',
        loop: '折环大楼',
        towerbridge: '伦敦塔桥',
        rb: '彩虹大桥',
        tw: '东京塔',
        sj: '新宿都厅',
        st: '晴空塔',
      },
      rwy: '跑道',
      cams: ['追尾视角', '驾驶舱', '舷窗', '路过'],
      flaps: '襟翼',
      gup: '起落架收起',
      gdn: '起落架放下',
      sb: '减速板',
      exo: '灭火剂已喷射',
      seen: '已飞越 {n}',
      lost: {
        e1: '1 号发动机脱落',
        e2: '2 号发动机脱落',
        e3: '3 号发动机脱落',
        e4: '4 号发动机脱落',
        woL: '左外翼断裂',
        woR: '右外翼断裂',
        wiL: '左翼断裂',
        wiR: '右翼断裂',
        fin: '垂尾脱落',
        stL: '左平尾脱落',
        stR: '右平尾脱落',
        tipL: '左翼尖断掉',
        tipR: '右翼尖断掉',
      },
      pause: '已暂停',
      pauseP: '飞机停在半空等你。',
      hint: 'W A S D 飞　↑ ↓ 升降　← → 转向　按住鼠标转头　滚轮前进后退　Shift 加速',
      noang: '这里没有合适的位置',
      end: ['信号中断'],
      ang: ['机长', '客舱', '全景', '近看', '俯瞰', '前', '后', '左', '右', '街上', '楼里', '转圈'],
      views: ['环绕', '大楼里面', '路人', '楼顶', '自由镜头'],
      shot: '右键图片可以复制或另存',
      shotC: '已经复制，可以直接粘贴',
      nw: '新纪录',
      yen: ' 亿日元',
      vol: '音量',
      hold: '暂停　P',
      go: '继续　P',
      ice: '已暂停，声音也停了。按 P 或空格继续',
      resume: '继续',
      again: '再来一次',
      dgb: '诊断 Z',
      escT: '先停一下',
      escP: '游戏已经暂停。要退出这一局吗？',
      escGo: '继续玩',
      escRe: '重新开始',
      escQ: '退出，回主菜单',
      replay: '慢动作重看',
      slow: '慢动作',
      auto: '自动',
      menu: '主菜单',
      crash: { bld: '撞上建筑', gnd: '坠毁', sea: '坠入海中', hard: '重着陆解体', air: '空中解体' },
      crashP: {
        bld: '高速撞击后机体解体。',
        gnd: '机体触地后解体起火。',
        sea: '水面在这个速度下和混凝土差不多硬。',
        hard: '下沉率超过起落架极限，机体折断。',
        air: '机体在空中散架，碎片落了一路。',
      },
      r: {
        bl: '撞毁建筑',
        cr: '撞毁车辆',
        far: '最远碎片',
        sl: '滑行',
        loss: '总损失',
        v: '撞击速度',
        vs: '垂直速度',
        g: '峰值过载',
        att: '姿态',
        parts: '脱落部件',
        folk: '被撞倒的行人',
        time: '飞行时间',
        sink: '触地下沉率',
        cl: '偏离中线',
        tz: '距瞄准点',
        seen: '飞越地标',
        score: '得分',
        best: '最高分',
        kmh: ' 公里/时',
        fpm: ' 英尺/分',
        m: ' 米',
        s: ' 秒',
        ptc: '俯仰 {a}°，坡度 {b}°',
      },
      grade: '着陆 {g}',
      gp: { S: '教科书级，咖啡都没洒。', A: '很稳。', B: '合格，乘客有点晃。', C: '能走下来的降落就是好降落。' },
      ditch: '水上迫降成功',
      ditchP: '机身完整浮在海面上，这很难。',
      belly: '机腹迫降成功',
      bellyP: '起落架没放，但机身撑住了。',
      offR: '冲出跑道停下',
      offP: '不在跑道上，不过人机都还在。',
      nogl: '这个浏览器打不开 WebGL2。请用新版 Chrome 或 Edge，并打开硬件加速。',
    },
    en: {
      title: 'Tokyo 747',
      sub: 'Four engines, 250 tonnes, the real Tokyo. Fly past it, or into it.',
      load: 'Building Tokyo',
      comp: 'Preparing graphics for your GPU, {a}%. Only slow the first time',
      gpu: 'The graphics process was restarted. Recovering',
      gpu3: 'The graphics process was shut down. Recovering by itself, no need to restart Chrome ({a} s)',
      gpu4: 'Chrome is still holding it back. Press F5 to reload the page; no need to restart Chrome',
      tour: 'Takeoff tour',
      tour2: 'From the gate, up past the landmarks, then land',
      land: 'City approach',
      land2: 'Down over the city to the airport you choose',
      free: 'Free flight',
      free2: 'Starts beside another landmark every time. Go anywhere',
      jet: 'Fly the F-22',
      hero: 'Superhuman: Zero',
      hero2: 'Left button: fists, held: the heavy one. Right button: heat beam. Two great skills: time stop and the zero domain. Break too much and One will come',
      jet2: 'Gun, missiles, bombs, and a whole city',
      fire: 'Engine fire',
      fire2: 'Engine 2 burns. Put it out and land',
      test: 'Crash test',
      test2: 'A 747 full of dummies into concrete, steel, or flat onto the ground',
      q: 'Graphics',
      qs: ['Low', 'High', 'Ultra'],
      sky: 'Time',
      skies: ['Sunset', 'Noon', 'Blue hour', 'Night', 'Rain', 'Night storm', 'Snow', 'Snowy night'],
      apt: 'Airport',
      gt: 'Take-off',
      gts: ['from the gate', 'on the runway'],
      ast: 'Flight assist',
      on: 'on',
      off: 'off',
      snd: 'Sound',
      trb: 'Random failures',
      ctl: 'Controls',
      ctls: ['GTA 5', 'Realistic'],
      smk: 'Smoke',
      smks: ['Minimal', 'Light', 'Full'],
      lang: '中文',
      reload: 'Changing graphics reloads the page.',
      keys: [
        ['W S', 'Throttle'],
        ['A D', 'Yaw'],
        ['Num 8 5', 'Nose down / up (or ↑ ↓)'],
        ['Num 4 6', 'Roll (or ← →)'],
        ['Right mouse', 'Hold to fly with the mouse'],
        ['Left mouse, wheel', 'Look, zoom'],
        ['V', 'Third / first person'],
        ['E', 'Leave the seat and walk the cabin (WASD, Shift)'],
        ['C', 'Hold to look back'],
        ['1 2 3 4', 'Other views'],
        ['T', 'Slow motion'],
        ['G F', 'Gear, flaps (automatic)'],
        ['Space B', 'Brakes / speed brake'],
        ['X', 'Fire extinguisher'],
        ['L H', 'Time of day / hide display'],
        ['E', 'Boost (tricks fill it faster)'],
        ['P or space', 'Pause at any moment'],
        ['R M', 'Restart / mute'],
        ['N', 'Tower radio on / off'],
        ['J', 'Extreme weather (GTA mode), then 1 to 7'],
        ['- +', 'Volume'],
        [
          'Crashed or paused',
          'Fly like a ghost: W A S D, E up, Q down, left and right turn, drag to look, wheel forward, Shift faster. It goes through everything. 1 to 9 other views, K picture',
        ],
        ['Z', 'Report: picture and data on the clipboard'],
      ],
      t: {
        thr: 'Hold [W] for full thrust',
        roll: 'Rolling. Hold the centreline with [A] [D]',
        rot: 'Fast enough. Hold [↓] to rotate',
        gear: 'Airborne, keep the nose up',
        flap: 'Climb and speed up, flaps and gear come in by themselves',
        wp: 'Fly to *{n}*',
        final: 'Line up with *{r}*: *{v} knots*, follow the purple diamonds',
        app: 'Prepare to land: slow to *{v} knots*, flaps and gear deploy by themselves',
        flare: 'Thrust idle, raise the nose gently',
        brake: 'Down. Hold [space] for brakes and reverse',
        free: '',
        fire: '*Engine 2 fire!* Press [X]',
        fired: 'Fire out. One engine down, steady, land on *22*',
      },
      wp: {
        sea: 'the beach',
        twist: 'Twisting Tower',
        tiananmen: 'Tiananmen gate',
        cntower: 'CN Tower',
        opener: 'Opener Tower',
        needle: 'Desert Needle',
        bamboo: 'Bamboo Tower',
        bullet: 'The Bullet',
        sail: 'Sail Hotel',
        orb: 'The Ball',
        ring: 'The Ring House',
        sky: 'The Sky Ship',
        loop: 'The Loop',
        towerbridge: 'Tower Bridge',
        rb: 'Rainbow Bridge',
        tw: 'Tokyo Tower',
        sj: 'Shinjuku',
        st: 'Skytree',
      },
      rwy: 'Runway',
      cams: ['Chase', 'Cockpit', 'Window seat', 'Fly-by'],
      flaps: 'Flaps',
      gup: 'Gear up',
      gdn: 'Gear down',
      sb: 'Speed brake',
      exo: 'Extinguisher fired',
      seen: '{n} passed',
      lost: {
        e1: 'Engine 1 torn off',
        e2: 'Engine 2 torn off',
        e3: 'Engine 3 torn off',
        e4: 'Engine 4 torn off',
        woL: 'Left outer wing gone',
        woR: 'Right outer wing gone',
        wiL: 'Left wing gone',
        wiR: 'Right wing gone',
        fin: 'Tail fin gone',
        stL: 'Left tailplane gone',
        stR: 'Right tailplane gone',
        tipL: 'Left wing tip gone',
        tipR: 'Right wing tip gone',
      },
      pause: 'Paused',
      pauseP: 'The jet is hanging in mid-air for you.',
      hint: 'W A S D fly · ↑ ↓ up and down · ← → turn · drag to look · wheel forward · Shift faster',
      noang: 'No good spot for that here',
      end: ['Signal lost'],
      ang: ['Captain', 'Cabin', 'Wide', 'Close', 'Above', 'Front', 'Back', 'Left', 'Right', 'Street', 'Inside', 'Spin'],
      views: ['Orbit', 'Inside the building', 'Passer-by', 'Rooftop', 'Free camera'],
      shot: 'Right-click the picture to copy or save it',
      shotC: 'Copied, paste it anywhere',
      nw: 'New record',
      yen: '00 million yen',
      vol: 'Volume',
      hold: 'Pause  P',
      go: 'Resume  P',
      ice: 'Paused, sound off. P or space goes on',
      resume: 'Resume',
      again: 'Fly again',
      dgb: 'Report Z',
      escT: 'Hold on',
      escP: 'The game is paused. Leave this flight?',
      escGo: 'Keep playing',
      escRe: 'Start again',
      escQ: 'Leave to the main menu',
      replay: 'Watch again',
      slow: 'Slow motion',
      auto: 'auto',
      menu: 'Main menu',
      crash: {
        bld: 'Hit a building',
        gnd: 'Crashed',
        sea: 'Into the sea',
        hard: 'Broke up on landing',
        air: 'Broke up in the air',
      },
      crashP: {
        bld: 'The airframe broke up on impact.',
        gnd: 'The airframe broke up and burned.',
        sea: 'At this speed water is as hard as concrete.',
        hard: 'The sink rate was beyond the gear limit.',
        air: 'The airframe came apart in the air.',
      },
      r: {
        bl: 'Buildings',
        cr: 'Vehicles',
        far: 'Farthest piece',
        sl: 'Slide',
        loss: 'Damage',
        v: 'Impact speed',
        vs: 'Vertical speed',
        g: 'Peak load',
        att: 'Attitude',
        parts: 'Parts lost',
        folk: 'People knocked down',
        time: 'Flight time',
        sink: 'Touchdown sink',
        cl: 'Off centreline',
        tz: 'From aiming point',
        seen: 'Landmarks passed',
        score: 'Score',
        best: 'Best',
        kmh: ' km/h',
        fpm: ' ft/min',
        m: ' m',
        s: ' s',
        ptc: 'pitch {a}°, bank {b}°',
      },
      grade: 'Landing {g}',
      gp: {
        S: 'Textbook. No coffee spilled.',
        A: 'Smooth.',
        B: 'Acceptable. A few gasps.',
        C: 'Any landing you walk away from.',
      },
      ditch: 'Ditched safely',
      ditchP: 'The hull is floating in one piece. That is hard to do.',
      belly: 'Belly landing',
      bellyP: 'No gear, but the hull held.',
      offR: 'Stopped off the runway',
      offP: 'Not on the runway, but in one piece.',
      nogl: 'This browser cannot run WebGL2. Use a recent Chrome or Edge with hardware acceleration on.',
    },
  };
  let lang = G.load('tk-lang', 'zh');
  if (!T0[lang]) lang = 'zh';
  const L = () => T0[lang],
    fil = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);
  S.assist = !0;
  S.gta = G.load('tk-gta', '1') === '1';
  S.real = !S.gta;
  let skyI = clamp(+G.load('tk-sky', 0) | 0, 0, 7);
  /* the last two are snow, by day and by night: skies of wild.js, and it lies on everything */
  const skyN = (i) => {
    Wd.pick = i > 5;
    return i < 6 ? i : G.sky.presets.findIndex((p) => p.k === (i === 6 ? 'snow' : 'snowN'));
  };
  /* where one starts and lands: 0 Haneda, 1 Los Angeles, 2 Toronto */
  let apI = clamp(+G.load('tk-ap', 0) | 0, 0, Ax.all.filter((q) => !q.plan.mil).length - 1),
    gateOn = G.load('tk-gate', '1') === '1';
  const night = { k: 1, g: 0, m: null };
  {
    const s0 = G.setSky;
    G.setSky = (i) => {
      s0(i);
      Rn.sky();
    };
  }
  const el = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x !== undefined) e.textContent = x;
    return e;
  };
  let pfOn = !1;
  let fkWords = () => {};
  const words = () => {
    const t = L();
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    for (const e of document.querySelectorAll('[data-k]')) e.textContent = t[e.dataset.k];
    $('oQ').textContent = t.q + '：' + t.qs[G.level];
    $('oLook').hidden = !G.level;
    $('oLook').textContent =
      lang === 'zh' ? (G.enhanced ? '画面：增强' : '画面：原版') : G.enhanced ? 'Look: Enhanced' : 'Look: Original';
    $('oLook').title = t.reload;
    $('oSky').textContent = t.sky + '：' + t.skies[skyI];
    $('oAp').textContent =
      t.apt +
      '：' +
      (lang === 'zh'
        ? { HND: '东京羽田', LAX: '洛杉矶 LAX', YYZ: '多伦多' }
        : { HND: 'Tokyo', LAX: 'Los Angeles', YYZ: 'Toronto' })[Ax.all[apI].code];
    $('oGate').textContent = t.gt + '：' + t.gts[gateOn ? 0 : 1];
    $('oAst').textContent = t.ctl + '：' + t.ctls[S.gta ? 0 : 1];
    $('oSmk').textContent = t.smk + '：' + t.smks[G.smkI];
    $('oPf').textContent = (lang === 'zh' ? '性能数据：' : 'Stats: ') + (pfOn ? t.on : t.off);
    fkWords();
    $('oGx').textContent = $('escGx').textContent = lang === 'zh' ? '画质细调' : 'Picture settings';
    if (!$('gx').hidden) Gx.panel($('gx'), lang !== 'zh');
    $('oTrb').textContent = t.trb + '：' + (Tb.on ? t.on : t.off);
    $('oSnd').textContent = t.snd + '：' + (Snd.on ? t.on : t.off);
    $('oAtc').textContent = (lang === 'zh' ? '塔台：' : 'Tower: ') + (Atc.on ? t.on : t.off);
    $('oFtr').textContent = (lang === 'zh' ? '战斗机：' : 'Fighters: ') + (Ic.on ? t.on : t.off);
    $('oLang').textContent = t.lang;
    $('keys').replaceChildren(...t.keys.flatMap(([a, b]) => [el('b', '', a), el('span', '', b)]));
  };
  words();
  const OSD = ['task', 'mark', 'map', 'dial', 'inst', 'gau'];
  let gone = !1,
    okT = 0,
    R,
    scene,
    cam,
    sun,
    hemi,
    mode = 'load',
    game = 'tour',
    ready = !1;
  const D = (G.D = { msg: [], eng: [], hdg: 0, x: 0, z: 0 });
  /* ================= start-up ================= */
  const LG = (G.loadLog = []);
  const bar = (p) => {
    if (LG.length < 60) LG.push(Math.round(p * 100) + ':' + (performance.now() / 1e3).toFixed(1));
    Fx.pen?.('加载 ' + Math.round(p * 100) + '%', 1);
    $('bar').firstChild.style.width = Math.round(p * 100) + '%';
  };
  /* after a crash the browser keeps the graphics card away from a page for a while. Ask again and again, and start by itself as soon as it may */
  const wake = () => {
    let n = 0;
    const may = () => {
        const g = document.createElement('canvas').getContext('webgl2');
        return !!g && !g.isContextLost();
      },
      tell = () => ($('loadT').textContent = n > 45 && (n / 6) & 1 ? L().gpu4 : fil(L().gpu3, { a: n }));
    tell();
    const t = setInterval(() => {
      n++;
      tell();
      bar((n % 12) / 12);
      if (n > 1 && n % (n < 30 ? 2 : 5) === 0 && may()) {
        clearInterval(t);
        location.reload();
      }
    }, 1000);
    $('load').onclick = () => location.reload();
  };
  /* written down all the time, so that it is still there when the whole page dies */
  let penT = 0,
    byeT = -1e9;
  const pen = (s, now) => {
    const t = performance.now();
    if (t - byeT < 8000) return;
    /* writing to the disk takes time: four times a second is enough even in a crash */
    if (t - penT < (now === 2 ? 0 : now ? 250 : 700)) return;
    penT = t;
    const m = performance.memory;
    G.save('tk-cur', `26.1 ${new Date().toLocaleTimeString('en-US')} ${s} ${['快', '高', '极致'][G.level]} 内存${m ? ((m.usedJSHeapSize / 1e6) | 0) + '/' + ((m.jsHeapSizeLimit / 1e6) | 0) : '?'} 页面开了${(t / 1e3) | 0}秒`);
  };
  Fx.pen = pen;
  addEventListener('pagehide', () => {
    G.save('tk-cur', '');
    G.save('tk-try2', '');
  });
  const black = () => {
    let cur = G.load('tk-cur', '');
    /* loaded anew while it was still loading: nothing has died */
    if (/加载 .*开了1?\d秒$/.test(cur)) cur = '';
    /* the note is from an older version: the page was exchanged, nothing has died */
    if (cur.split(' ')[0] !== '26.1') cur = '';
    if (cur) {
      G.save('tk-bb', '网页整个死掉：' + cur);
      Bk.dead('网页整个死掉：' + cur, 0);
      if (!+G.load('tk-lost', 0)) G.save('tk-lost', 1);
      G.save('tk-cur', '');
    }
    const t = G.load('tk-bb', '');
    if (!t || !+G.load('tk-lost', 0)) return;
    const o = $('loadB');
    o.hidden = !1;
    o.textContent = (lang === 'zh' ? '黑匣子（截图发给 Claude）：' : 'Flight recorder: ') + t;
  };
  const boot = async (st) => {
    black();
    try {
      R = new THREE.WebGLRenderer({ antialias: !1, powerPreference: 'high-performance', stencil: !1 });
      if (!R.capabilities.isWebGL2) throw 0;
    } catch {
      const k = +G.load('tk-lost', 0);
      if (k) wake();
      else $('loadT').textContent = L().nogl;
      return;
    }
    R.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      gone = !0;
      const k = +G.load('tk-lost', 0) + 1;
      G.save('tk-lost', k);
      try {
        const mb = performance.memory ? (performance.memory.usedJSHeapSize / 1e6) | 0 : 0;
        G.save(
          'tk-bb',
          `显卡程序死掉：26.1 ${new Date().toLocaleTimeString('en-US')} 第${k}次 ${mode}${S.wreck ? ' 撞后' + (G.t - (S.hitT || 0)).toFixed(2) + '秒' : ''} ${S.why || ''} ${G.skyP?.k} ${['快', '高', '极致'][G.level]} ${Fx.W}×${Fx.H} 内存${mb}｜${Fx.box.at}｜${Fx.boxText(e.statusMessage)}`,
        );
        Bk.dead(G.load('tk-bb', ''), 1);
        /* it died of one certain thing while loading: leave that out next time */
        if (Fx.box.id) G.save('tk-bad2', [...new Set([...Fx.bad(), Fx.box.id])].slice(-12).join(','));
      } catch {}
      Snd.mute();
      $('hud').hidden = $('menu').hidden = $('card').hidden = !0;
      $('load').hidden = !1;
      bar(0);
      $('loadT').textContent = L().gpu;
      if (k < 4) setTimeout(() => location.reload(), 1600 + k * 1200);
      else {
        G.save('tk-lost', 1);
        wake();
      }
    });
    $('view').append(R.domElement);
    bar(0.03);
    await new Promise((r) => setTimeout(r, 30));
    G.scene = scene = new THREE.Scene();
    TT('M:G.scene = scene = new THREE.Scene();');
    G.cam = cam = new THREE.PerspectiveCamera(48, 1, 4, 130000);
    TT('M:G.cam = cam = new THREE.PerspectiveCamera(48, ');
    if (st?.sky !== undefined) skyI = st.sky;
    TT('M:if (st?.sky !== undefined) skyI = st.sky;');
    G.setSky(skyN(skyI));
    TT('M:G.setSky(skyN(skyI));');
    Pl.before();
    TT('M:Pl.before();');
    Pl.terminals();
    TT('M:Pl.terminals();');
    So.early();
    TT('M:So.early();');
    City.early();
    TT('M:City.early();');
    Vs.early();
    TT('M:Vs.early();');
    Ax.early();
    TT('M:Ax.early();');
    const [tr] = await Promise.all([City.load(bar), Surfaces.load(), Cab.load(), Fk.load(), Lm.ready()]);
    TT('M:const [tr] = await Promise.all([City.load(bar)');
    await Vs.load();
    TT('M:await Vs.load();');
    await Gn.ready;
    TT('M:await Gn.ready;');
    City.build(tr);
    TT('M:City.build(tr);');
    bar(0.7);
    TT('M:bar(0.7);');
    await new Promise((r) => setTimeout(r));
    TT('M:await new Promise((r) => setTimeout(r));');
    Pl.build();
    TT('M:Pl.build();');
    Tw.make();
    TT('M:Tw.make();');
    bar(0.78);
    TT('M:bar(0.78);');
    await new Promise((r) => setTimeout(r));
    TT('M:await new Promise((r) => setTimeout(r));');
    Fx.init(R);
    TT('M:Fx.init(R);');
    Fx.arm();
    TT('M:Fx.arm();');
    Fx.addBg(scene);
    TT('M:Fx.addBg(scene);');
    scene.add(City.group);
    TT('M:scene.add(City.group);');
    const jet = Jet.make();
    TT('M:const jet = Jet.make();');
    Dm.tagJet();
    TT('M:Dm.tagJet();');
    Jet.save();
    TT('M:Jet.save();');
    Jet.pose({ flap: 0, gear: 1, spoil: 0, ail: 0, ele: 0, rud: 0, fx: 0, wheel: 0 }, 0);
    TT('M:Jet.pose({ flap: 0, gear: 1, spoil: 0, ail: 0,');
    Wr.make();
    TT('M:Wr.make();');
    Dm.tagWreck();
    TT('M:Dm.tagWreck();');
    Pr.make();
    TT('M:Pr.make();');
    Jet.mkStumps();
    TT('M:Jet.mkStumps();');
    Cab.make();
    TT('M:Cab.make();');
    City.finish();
    TT('M:City.finish();');
    Fx.bakeHeight();
    TT('M:Fx.bakeHeight();');
    bar(0.86);
    TT('M:bar(0.86);');
    await new Promise((r) => setTimeout(r));
    TT('M:await new Promise((r) => setTimeout(r));');
    scene.add(jet);
    TT('M:scene.add(jet);');
    sun = new THREE.DirectionalLight(0xffffff, 1);
    TT('M:sun = new THREE.DirectionalLight(0xffffff, 1);');
    sun.castShadow = !0;
    TT('M:sun.castShadow = !0;');
    // The moving shadow covers 96 m. High keeps ~4.7 cm/texel on the aircraft.
    const shadowSize = G.enhanced && G.level === 1 ? 2048 : G.level ? 4096 : 1024;
    TT('M:const shadowSize = G.enhanced && G.level === 1');
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    TT('M:sun.shadow.mapSize.set(shadowSize, shadowSize)');
    Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 9000 });
    TT('M:Object.assign(sun.shadow.camera, { left: -48, ');
    sun.shadow.bias = -0.0003;
    TT('M:sun.shadow.bias = -0.0003;');
    sun.shadow.normalBias = 0.1;
    TT('M:sun.shadow.normalBias = 0.1;');
    hemi = new THREE.HemisphereLight('#fff', '#888', 1);
    TT("M:hemi = new THREE.HemisphereLight('#fff', '#888");
    scene.add(sun, sun.target, hemi);
    TT('M:scene.add(sun, sun.target, hemi);');
    R.shadowMap.enabled = !0;
    TT('M:R.shadowMap.enabled = !0;');
    R.shadowMap.type = THREE.PCFSoftShadowMap;
    TT('M:R.shadowMap.type = THREE.PCFSoftShadowMap;');
    Fx.envInit(R);
    TT('M:Fx.envInit(R);');
    Fl.init(R);
    TT('M:Fl.init(R);');
    await Dk.load();
    TT('M:await Dk.load();');
    Pit.make();
    TT('M:Pit.make();');
    Gt.init();
    TT('M:Gt.init();');
    Sh.init();
    TT('M:Sh.init();');
    Dm.make();
    TT('M:Dm.make();');
    Of.init();
    TT('M:Of.init();');
    Bd.init();
    TT('M:Bd.init();');
    Md.init();
    TT('M:Md.init();');
    Cars.init();
    TT('M:Cars.init();');
    Bl.init();
    TT('M:Bl.init();');
    Po.init();
    TT('M:Po.init();');
    Str.init();
    TT('M:Str.init();');
    Str.regs();
    TT('M:Str.regs();');
    Rf.init();
    TT('M:Rf.init();');
    Sh.parts();
    TT('M:Sh.parts();');
    Fg.make();
    TT('M:Fg.make();');
    Lo.make();
    TT('M:Lo.make();');
    Du.make();
    TT('M:Du.make();');
    Gd.init(R);
    TT('M:Gd.init(R);');
    Ct.init();
    TT('M:Ct.init();');
    St.init();
    TT('M:St.init();');
    Ft.init();
    TT('M:Ft.init();');
    Br.init(Ft.paints());
    TT('M:Br.init(Ft.paints());');
    Br.ev = Ft.land;
    TT('M:Br.ev = Ft.land;');
    Gu.init();
    TT('M:Gu.init();');
    await Vs.place();
    TT('M:await Vs.place();');
    Ml.place();
    TT('M:Ml.place();');
    await Promise.all(Ax.kits);
    TT('M:await Promise.all(Ax.kits);');
    Ax.ready();
    TT('M:Ax.ready();');
    Sk.init();
    TT('M:Sk.init();');
    Ar.init();
    TT('M:Ar.init();');
    Lv.init();
    TT('M:Lv.init();');
    size();
    TT('M:size();');
    Rx.init();
    TT('M:Rx.init();');
    Ic.prep();
    TT('M:Ic.prep();');
    Fj.prep();
    TT('M:Fj.prep();');
    Hr.prep();
    TT('M:Hr.prep();');
    Rn.init();
    TT('M:Rn.init();');
    Rn.sky();
    TT('M:Rn.sky();');
    Wd.init();
    TT('M:Wd.init();');
    Nw.init();
    TT('M:Nw.init();');
    {
      let tm = 0;
      addEventListener('resize', () => {
        clearTimeout(tm);
        tm = setTimeout(size, 220);
      });
    }
    for (const c of [Pit.pfd, Pit.nd, Pit.eic]) {
    }
    bar(0.93);
    TT('M:bar(0.93);');
    await new Promise((r) => setTimeout(r));
    TT('M:await new Promise((r) => setTimeout(r));');
    toMenu();
    TT('M:toMenu();');
    G.u.uCam.value.copy(cam.position);
    TT('M:G.u.uCam.value.copy(cam.position);');
    Fx.bakeShadow(!0);
    TT('M:Fx.bakeShadow(!0);');
    Fx.envStep(S.pos, !0);
    TT('M:Fx.envStep(S.pos, !0);');
    scene.environment = Pit.scene.environment = Fx.envTex;
    TT('M:scene.environment = Pit.scene.environment = Fx');
    So.free();
    TT('M:So.free();');
    /* what is seen on the first walk through the cabin or behind the first hole is made now, not in the middle of the flight */
    Dm.prep();
    TT('M:Dm.prep();');
    Bm.prep();
    TT('M:Bm.prep();');
    Rn.prep();
    TT('M:Rn.prep();');
    Cw.make();
    TT('M:Cw.make();');
    Hud.prep();
    TT('M:Hud.prep();');
    City.still();
    TT('M:City.still();');
    /* bolts and hinges throw no shadow that anyone can see */
    Jet.root.traverse((o) => {
      if (!o.isMesh || !o.castShadow) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.geometry.boundingSphere.radius < 0.75) o.castShadow = !1;
    });
    TT('M:});');
    Nk.warm();
    TT('M:Nk.warm();');
    await Fx.warm(
      [
        [scene, cam],
        [Pit.scene, Pit.cam],
      ],
      (k, t) => {
        /* first the programs are built (0 to 1), then each is used once (1 to 2) */
        /* the graphics card is at work and the processor waits: time to work out the pieces of the airliners */
        if (!G.brewed) G.brewed = Ft.brew(25);
        if (k >= 1 && !G.linked) G.linked = (performance.now() / 1e3).toFixed(1);
        bar(0.93 + 0.035 * k);
        $('loadT').textContent = t > 6 ? fil(L().comp, { a: Math.round(k * 50) }) : L().load;
      },
    );
    TT('M:);');
    G.brewed = Ft.brew(1e9);
    TT('M:G.brewed = Ft.brew(1e9);');
    /* one crash rehearsed behind the curtain, worked out but neither drawn nor heard: the browser translates that code when it first runs, and that must not be in the moment of the first real hit */
    if (!st?.p && !/[?&]nodry/.test(location.search)) {
      const T0 = performance.now(),
        sk = Snd.skip,
        sv = G.save;
      Snd.skip = 1;
      G.save = () => {};
      try {
        begin('free');
        S.set(-8520, 58.8, -4520, 0, 190, { thr: 1, gear: 0, pitch: 0 });
        for (let n = 0, k = 0; n < 140 && performance.now() - T0 < 2500; n++) {
          tick(1 / 60, 1 / 60);
          if (S.wreck && ++k > 45) break;
        }
        G.dry = [S.wreck ? 1 : 0, Math.round(performance.now() - T0)];
      } catch (e) {
        Dg.ev?.('dry ' + e.message);
        G.dry = e.stack;
      }
      toMenu();
      /* what stays hidden until something breaks is measured now: three.js works out how large each piece is when it first draws it, and for the wreck that took 65 ms in the very picture of the hit */
      const T1 = performance.now();
      let ns = 0;
      scene.traverse((o) => {
        const g = o.geometry;
        if (g && g.attributes.position && !g.boundingSphere && !o.isInstancedMesh) {
          g.computeBoundingSphere();
          ns++;
        }
      });
      if (Array.isArray(G.dry)) G.dry.push(ns, Math.round(performance.now() - T1));
      /* and the wreck and its torn skin are sent to the graphics card now: about 100 shapes, 35 MB, that were all sent in the very picture of the first hit.
         Not the legs, not the heavy things that are hidden, not the torn skin of the tail: hardly any crash needs those at once. Without them it is only slower, never wrong */
      const T2 = performance.now(),
        rest = new Set();
      for (const b of Wr.B) {
        if (b.gear !== undefined) rest.add(b.g);
        if (b.fg && (b.hull ? +b.k.slice(1) > 12 : b.k[0] === 't' || b.k.startsWith('fin'))) rest.add(b.fg.g);
      }
      const want = (o, n) => {
        for (let q = o; q; q = q.parent) if (rest.has(q)) return !1;
        return o.visible || n < 5e5;
      };
      let sent = -1;
      try {
        sent = await Fx.send([Wr.group, Fg.grp], want);
      } catch (e) {
        console.warn('Fx.send', e);
      }
      if (Array.isArray(G.dry)) G.dry.push(sent, Math.round(performance.now() - T2));
      Snd.skip = sk;
      G.save = sv;
    }
    bar(1);
    G.loaded = `建城 ${LG.filter((s) => +s.split(':')[0] < 94).join(' ')} 编译完 ${G.linked} 全好 ${(performance.now() / 1e3).toFixed(1)}`;
    ready = !0;
    for (const f of ['italic 600 40px Dash', '600 20px Dash', '700 20px B612']) document.fonts?.load(f).catch(() => {});
    $('load').hidden = !0;
    if (st?.p) {
      begin(st.game);
      S.pos.fromArray(st.p);
      S.vel.fromArray(st.v);
      S.q.fromArray(st.q);
      Object.assign(S, st.s);
      step = st.step;
      wpI = st.wpI;
      camI = st.cam;
      pause();
    }
    requestAnimationFrame(frame);
    if (/[?&]lab=1/.test(location.search)) document.head.append(Object.assign(document.createElement('script'), { src: 'lab.js' }));
    if (/[?&]test=(1|crash|free)/.test(location.search)) document.head.append(Object.assign(document.createElement('script'), { src: 'autotest.js' }));
  };
  let scl = 1;
  const size = (Gx.size = () => {
    const w = innerWidth,
      h = innerHeight;
    /* a small window has few dots, and what is far away needs many: there the picture is worked out with more of them and then made smaller */
    const d0 = Math.min(devicePixelRatio || 1, G.q.dpr),
      ov = G.level ? clamp(Math.sqrt((G.level > 1 ? 2.35e6 : 1.5e6) / Math.max(1, w * h * d0 * d0)), 1, G.level > 1 ? 1.65 : 1.35) : 1;
    Fx.ov = ov;
    Fx.size(w, h, d0 * ov * scl * Gx.v.res);
    cam.aspect = Pit.cam.aspect = w / h;
    cam.updateProjectionMatrix();
    Pit.cam.updateProjectionMatrix();
  });
  /* ================= modes ================= */
  let step = '',
    clock = 0,
    wpI = 0,
    seen = 0,
    tgt = null,
    camI = 0,
    cut = !0,
    ts = 1,
    crashT = 0,
    said = {},
    stopT = 0,
    lostN = 0,
    fireT = 0,
    cardUp = !1;
  const rw = (n) => {
    /* the airport with that runway becomes the active one */
    Ax.rw(n);
    for (const r of Pl.RW) {
      if (r.n === n) return { r, n, p: r.a, ux: r.ux, uz: r.uz, h: r.h };
      if (r.m === n) return { r, n, p: r.b, ux: -r.ux, uz: -r.uz, h: (r.h + 180) % 360 };
    }
  };
  const goAp = () => {
    apI = clamp(apI, 0, Ax.all.filter((q) => !q.plan.mil).length - 1);
    const A = Ax.all[apI];
    Ax.use(apI);
    Ax.tend(A.o[0], A.o[1], !0);
    return A.code;
  };
  const lm = (k, h) => [k, [Vs.P0[k][0], Vs.P0[k][1]], h];
  const WP = () =>
    Ax.all[apI].code === 'LAX'
      ? [['sea', [-24600, 15800], 420], lm('twist', 620), lm('tiananmen', 300), ['tw', Pl.TOWER, 660]]
      : Ax.all[apI].code === 'YYZ'
        ? [lm('cntower', 620), lm('opener', 560), lm('towerbridge', 300), ['tw', Pl.TOWER, 660]]
        : [
            ['rb', LL(139.7636, 35.6365), 360],
            ['tw', Pl.TOWER, 660],
            ['sj', Pl.TOCHO, 520],
            ['st', Pl.TREE, 700],
          ];
  const VREF = 148;
  let was0 = null;
  const spot = () => {
    const L = Br.L.filter((o) => o.x !== undefined && /^(castle|liberty|tiananmen|opera|clock|arch|pearl|twist|opener|needle|bamboo|bullet|sail|orb|cntower|towerbridge|ring|sky|loop|mallw)$/.test(String(o.id)) && o.id !== was0);
    for (let n = 0; n < 60 && L.length; n++) {
      const o = L[(Math.random() * L.length) | 0],
        a = Math.random() * TAU,
        d = 2300 + Math.random() * 1700,
        x = o.x + Math.cos(a) * d,
        z = o.z + Math.sin(a) * d,
        y = 430 + Math.random() * 330;
      if (Math.abs(x) > 18500 || Math.abs(z) > 15500) continue;
      const h = Math.atan2(o.x - x, -(o.z - z)) + (Math.random() - 0.5) * 0.35,
        ux = Math.sin(h),
        uz = -Math.cos(h);
      let ok = 1;
      for (let s = -100; s < 1900 && ok; s += 45) for (const q of [-55, 0, 55]) if (Math.max(City.top(x + ux * s - uz * q, z + uz * s + ux * q), 0) > y - 75) ok = 0;
      if (!ok) continue;
      was0 = o.id;
      return [x, y, z, ((h / DEG) % 360 + 360) % 360];
    }
    return [3900, 430, 4300, 322];
  };
  const begin = (g) => {
    Dg.ev('开始 ' + g);
    Fj.end();
    Fx.heal();
    if (!isFinite(acS)) acS = 0;
    if (!isFinite(sq)) sq = 0;
    if (!isFinite(tk.y + tk.v + tk.p)) tk.y = tk.v = tk.p = 0;
    if (!isFinite(zoom)) zoom = 1;
    if (!isFinite(cam.fov) || !isFinite(cam.near)) {
      cam.fov = 48;
      cam.near = 4;
      cam.updateProjectionMatrix();
    }
    froze = !1;
    Snd.freeze(!1);
    Snd.hush();
    Eye.stop(1);
    Dk.reset();
    Dm.reset();
    Pr.reset();
    Cab.reset();
    game = g;
    mode = 'fly';
    rep = null;
    hist.length = 0;
    setSlow(0);
    clock = wpI = seen = stopT = lostN = fireT = 0;
    said = {};
    ts = 1;
    cut = !0;
    cardUp = !1;
    Dir.on = !1;
    Dir.i = 0;
    Dir.n = 0;
    angs();
    zoom = clamp(zoom, 0.55, 5);
    look.x = look.y = 0;
    Bl.clear();
    Po.clear();
    Vs.calm();
    Ash.clear();
    Fl.stop();
    Bd.reset();
    Cars.reset();
    Rs.reset();
    Str.reset();
    Rf.reset();
    Gd.reset();
    St.reset();
    Tw.reset();
    Br.reset();
    Wd.reset();
    Bo.quit();
    Ic.reset();
    Nw.reset();
    Wr.stop();
    (Jet.reset(), Ld.reset(), Fu.reset());
    Tb.reset();
    Sk.reset();
    Ar.reset();
    S.gear = S.gearSet = 1;
    Rd.reset();
    S.bo = 0;
    Jet.root.visible = !0;
    setTimeout(Lv.reset, 0);
    Bl.lg = null;
    Warn.reset();
    trail = 0;
    camI = 0;
    D.msg = [];
    Ct.end();
    Atc.reset(g);
    if (g === 'test') {
      Ax.rw('34R');
      Ct.begin();
      step = 'test';
    } else if (g === 'jet' || g === 'hero') {
      Ax.use(0);
      Fj.hero = g === 'hero' ? 1 : 0;
      Fj.begin(spot());
      if (Fj.hero) Hr.begin();
      if (Fj.hero) Hl.begin();
      Ic.tune();
      step = 'jet';
    } else if (g === 'tour') {
      const c = goAp(),
        t = rw(Rd.DEP[c]);
      S.set(t.p[0] + t.ux * 75, GY + 5.74, t.p[1] + t.uz * 75, t.h, 0, { flap: 0.33, flapSet: 0.33 });
      step = 'thr';
      tgt = rw(Rd.BACK[c]);
      if (gateOn && Rd.gate(Rd.DEP[c], t)) step = 'gate';
    } else if (g === 'land') {
      const t = rw(Rd.ARR[goAp()]),
        d = 13500;
      S.set(t.p[0] - t.ux * d - t.uz * 120, GY + (d + 400) * 0.0524 + 16, t.p[1] - t.uz * d + t.ux * 120, t.h, 82, {
        thr: 0.36,
        flap: 0.67,
        flapSet: 0.67,
        gear: 1,
        path: -2.6,
        pitch: 1.5,
      });
      tgt = t;
      step = 'app';
    } else if (g === 'fire') {
      Ax.use(0);
      const t = rw('22'),
        d = 17500;
      S.set(t.p[0] - t.ux * d, GY + 940, t.p[1] - t.uz * d, t.h, 112, {
        thr: 0.42,
        gear: 0,
        flap: 0.17,
        flapSet: 0.17,
        pitch: 3,
      });
      tgt = t;
      step = 'free';
    } else {
      /* every time somewhere else: in front of another landmark, from another side, with a free way ahead */
      const P0 = spot();
      S.set(P0[0], P0[1], P0[2], P0[3], 122, { thr: 0.5, gear: 0, pitch: 2.5 });
      Ax.use(0);
      tgt = rw('22');
      step = 'free';
    }
    if (g === 'test') for (const k of OSD) $(k).hidden = !0;
    Fx.envStep(S.pos, !0);
    show();
    toast('');
  };
  const toMenu = () => {
    Fj.end();
    froze = !1;
    Eye.stop(1);
    Dk.reset();
    Dm.reset();
    Pr.reset();
    Atc.reset('');
    Ct.end();
    Sk.reset();
    Ar.reset();
    Snd.freeze(!1);
    Snd.hush();
    Dir.on = !1;
    mode = 'menu';
    Bl.clear();
    Po.clear();
    Vs.calm();
    Ash.clear();
    Fl.stop();
    Bd.reset();
    Cars.reset();
    Rs.reset();
    Str.reset();
    Rf.reset();
    Gd.reset();
    St.reset();
    Tw.reset();
    Br.reset();
    Wd.reset();
    Bo.quit();
    Ic.reset();
    Nw.reset();
    Wr.stop();
    (Jet.reset(), Ld.reset(), Fu.reset());
    Jet.root.visible = !0;
    ts = 1;
    cardUp = !1;
    S.set(1350, 430, 1700, 316, 120, { thr: 0.45, gear: 0, pitch: 2 });
    S.fx = 1.6;
    menuT = 0;
    cut = !0;
    show();
  };
  const show = () => {
    $('menu').hidden = mode !== 'menu';
    $('tip').hidden = !(cardUp && (S.wreck || mode === 'pause')) || hide;
    $('tip').textContent = L().hint;
    {
      const g = $('ang');
      g.hidden = $('tip').hidden || game === 'test';
      if (g.lg !== lang) {
        g.lg = lang;
        g.replaceChildren(
          ...L().ang.map((s, i) => {
            const b = el('button', '', s);
            b.onclick = () => {
              b.blur();
              angle(i);
            };
            b.setAttribute('aria-pressed', i === angI);
            return b;
          }),
        );
      }
    }
    $('hud').hidden = (mode !== 'fly' && !S.wreck) || hide;
    $('card').hidden = !cardUp || (hide && (S.wreck || mode === 'pause'));
    $('card').className = S.wreck || mode === 'pause' ? 'mini' : '';
    $('replay').hidden = !S.wreck || (!S.snap && game !== 'test');
    $('slow').hidden = !(mode === 'fly' || S.wreck) || hide;
    {
      const h = $('hold'),
        on = still();
      h.hidden = !(mode === 'fly' || mode === 'over' || mode === 'pause') || (hide && !on);
      h.textContent = on ? L().go : L().hold;
      h.classList.toggle('on', on);
      $('ice').hidden = !froze;
      $('ice').textContent = L().ice;
      $('vol').hidden = $('dgb').hidden = $('md').hidden = h.hidden;
      $('dgb').textContent = L().dgb;
    }
    document.body.style.cursor = mode === 'fly' && hide ? 'none' : '';
  };
  let hide = !1,
    menuT = 0,
    trail = 0,
    slow = 0,
    rep = null,
    side = 1;
  const SLOW = [1, 0.25, 0.1, 0.035];
  const autoTs = () => {
    const t = Wr.t;
    return t < 0.3
      ? 0.09
      : t < 0.55
        ? mix(0.09, 0.2, (t - 0.3) / 0.25)
        : t < 1.6
          ? mix(0.2, 0.5, (t - 0.55) / 1.05)
          : t < 4
            ? mix(0.5, 1, (t - 1.6) / 2.4)
            : 1;
  };
  const setSlow = (i) => {
    slow = i;
    Eye.auto = 0;
    if (i >= 0 && !rep) G.slowKeep = i;
    const b = $('slow');
    b.textContent = L().slow + ' ' + (i < 0 ? L().auto : i ? '1/' + Math.round(1 / SLOW[i]) : '1×');
    b.classList.toggle('on', i !== 0);
  };
  const card = (h, p, rows, a) => {
    cardUp = !0;
    requestAnimationFrame(() => {
      const r = $('rows').getBoundingClientRect();
      $('card').style.setProperty('--rh', Math.round(r.height + 8) + 'px');
    });
    $('cT').textContent = h;
    $('cP').textContent = p;
    $('rows').replaceChildren(
      ...rows.map(([k, v]) => {
        const d = el('div');
        d.append(el('span', '', k), el('b', '', v));
        return d;
      }),
    );
    $('again').textContent = a;
    $('home').textContent = L().menu;
    show();
    if (!S.wreck) $('again').focus({ preventScroll: !0 });
  };
  /* loudness: one slider that is always at the top right, and the keys - and + */
  const volUI = () => {
    for (const e of document.querySelectorAll('.vol')) {
      const r = e.querySelector('input'),
        p = Math.round((Snd.on ? Snd.v : 0) * 100);
      if (document.activeElement !== r || +r.value !== p) r.value = p;
      e.querySelector('b').textContent = p + '%';
    }
  };
  for (const e of document.querySelectorAll('.vol')) {
    const r = e.querySelector('input');
    r.addEventListener('input', () => {
      Snd.vol(r.value / 100);
      volUI();
      words();
    });
    r.addEventListener('change', () => r.blur());
  }
  const volKey = (d) => {
    Snd.vol(Math.round(((Snd.on ? Snd.v : 0) + d) * 20) / 20);
    volUI();
    words();
    toast(L().vol + ' ' + Math.round(Snd.v * 100) + '%', 1);
  };
  /* stop everything where it is, also in the middle of a crash: nothing moves, nothing makes a sound, the camera still turns */
  let froze = !1;
  const DS = [V3(), V3(), V3()];
  const still = () => froze || mode === 'pause';
  const freeze = (v) => {
    if (v === froze) return;
    froze = v;
    Snd.freeze(v);
    last = 0;
    drop();
    show();
  };
  const stopGo = () => {
    if (froze) freeze(!1);
    else if (mode === 'pause') resume();
    else if (mode === 'fly' && !cardUp && !S.wreck && !rep && game !== 'test') pause();
    else if (mode === 'fly' || mode === 'over') freeze(!0);
  };
  const pause = () => {
    if (mode !== 'fly' || cardUp) return;
    mode = 'pause';
    Snd.mute();
    Snd.freeze(!0);
    card(L().pause, L().pauseP, [], L().resume);
  };
  const resume = () => {
    Fx.heal();
    Snd.freeze(!1);
    mode = 'fly';
    cardUp = !1;
    last = 0;
    if (Dir.on) {
      Dir.on = !1;
      cut = !0;
    }
    Dir.i = 0;
    angs();
    zoom = clamp(zoom, 0.55, 5);
    show();
    if (Fj.on && Fj.hero) Hr.lock(1);
  };
  const hist = [];
  /* what the diagnosis key (diag.js) needs to see */
  G.mode = () => mode;
  G.diag = () => ({
    ok: mode !== 'load',
    ver: '版本 26.1',
    q: ['快', '高', '极致'][G.level],
    gpu: (pfText(), gpuN),
    scl,
    pf: pfOn ? PF.txt : '',
    game,
    mode: mode + (froze ? ' 停' : '') + (rep ? ' 重播' : ''),
    ts,
    view: Wk.on
      ? '客舱'
      : Eye.on
        ? '机长重播'
        : Dir.on
          ? Dr.on && !Dir.tr
            ? '幽灵'
            : Dir.tr
              ? ['', '楼里', '街上', '楼顶'][Dir.i] || '架子'
              : '环绕 ' + (ANG[angI] || '自由') + ' 半径' + Math.round(Orb.R)
          : S.wreck
            ? '撞后自动'
            : '飞行' + camI,
    snap: S.snap
      ? ['p', 'v', 'q']
          .map(
            (k) =>
              k +
              ' ' +
              (S.snap[k]?.toArray?.() || [].concat(S.snap[k] || [])).map((v) => Math.round(v * 1e4) / 1e4).join(','),
          )
          .join(' ') +
        ' ' +
        Object.entries(S.snap.k)
          .map(([a, b]) => a + '=' + Math.round(b * 1e3) / 1e3)
          .join(' ')
      : '',
    crash: S.wreck ? '机体块 ' + Wr.B.filter((b) => b.on).length : '',
    canvas: R.domElement,
    shoot() {
      /* one more picture like all the others: a fresh start would show the grain that nobody sees while flying */
      render(0);
    },
    under,
    hold(v) {
      if (v) {
        if (mode === 'menu' || still()) return !1;
        freeze(!0);
        return !0;
      }
      freeze(!1);
    },
  });
  Sk.toast = (s) => toast(s, 2);
  Wd.toast = (s) => toast(s, 2.4);
  /* what weather and news have to know */
  G.ctx = () => ({ mode, game, hide, esc: escOn, still: still(), rep: !!rep, lang, crashT, why: S.why });
  G.cost = () => (S.impact ? cost() : null);
  /* pick the clearest side to watch from */
  const vantage = (p, dir) => {
    const h = Math.atan2(dir.z, dir.x);
    let b = null,
      bs = 1e9;
    for (const r of [92, 118])
      for (const a of [1.35, -1.35, 1.05, -1.05, 1.75, -1.75, 0.75, -0.75, 2.2, -2.2]) {
        const A = h + Math.PI + a * 1,
          x = p.x + Math.cos(A) * r,
          z = p.z + Math.sin(A) * r,
          y = Math.max(p.y + 26, City.top(x, z) + 9);
        let o = (y - p.y - 26) * 0.6 + Math.abs(Math.abs(a) - 1.3) * 14 + (r - 92) * 0.25;
        for (let i = 1; i < 10; i++) {
          const k = i / 10,
            q = City.top(mix(p.x, x, k), mix(p.z, z, k)),
            l = mix(p.y + 6, y, k);
          if (q > l) o += 26 + (q - l) * 0.5;
        }
        if (o < bs) {
          bs = o;
          b = { a: A, r, y };
        }
      }
    return b;
  };
  /* stay where the player was looking from: same side, same distance, just stop following */
  const hold = () => {
    const p = S.impact.pt,
      f = S.pos.clone().addScaledVector(S.F, 10);
    cc.p.copy(f);
    const d = cam.position.clone().sub(f),
      h = Math.hypot(d.x, d.z);
    cc.on = 1;
    cc.z = 1;
    look.x = look.y = 0;
    zoom = 1;
    if (camI === 1 || camI === 2 || h < 30) {
      cc.a = Math.atan2(-S.F.z, -S.F.x);
      cc.r = 95;
      cc.u = 24;
      camI = 0;
    } else {
      cc.a = Math.atan2(d.z, d.x);
      cc.r = clamp(h, 60, 150);
      cc.u = clamp(d.y, 12, 70);
    }
    void p;
  };
  const watch = () => {
    const d = S.vel.lengthSq() > 1 ? S.vel.clone().setY(0).normalize() : S.F.clone(),
      p = S.impact ? S.impact.pt : S.pos,
      v = vantage(p, d);
    cc.a = v.a;
    cc.r = v.r;
    cc.u = v.y - p.y;
    cc.p.copy(p);
    cc.on = 1;
    cc.z = 1;
    look.x = look.y = 0;
    cut = !0;
    cam.position.set(p.x + Math.cos(v.a) * v.r, v.y, p.z + Math.sin(v.a) * v.r);
  };
  G.onWreck = (why) => {
    Dg.ev('撞 ' + why);
    Bd.foc = S.impact ? S.impact.pt.clone() : S.pos.clone();
    const inn = Eye.on || (camI === 1 && !rep && game !== 'test' && !Fj.on);
    crashT = 0;
    if (!rep) {
      Sk.fin = game === 'test' ? [] : Sk.rows();
    }
    for (const k of OSD) $(k).hidden = !0;
    Warn.reset();
    Snd.mute();
    if (!rep) {
      Atc.lost();
      /* shot down or rammed: then the story begins earlier, when the missile leaves the other one */
      const n = Math.max(0, hist.length - (Ic.why && !Fj.on ? 46 : 12));
      S.snap = hist.length ? hist[n] : null;
      S.lead = hist.slice(Math.max(0, n - 66), n + 1);
      /* the way it really took in the last second, up to the very moment: a replay follows it, whatever the hands did meanwhile */
      S.path = hist.slice(n).map((h) => ({ t: h.t, p: h.p, v: h.v, q: h.q, w: h.w, k: h.k }));
      if (S.impact?.vel && S.path.length) {
        const h = S.path.at(-1);
        if (G.t - h.t > 0.004) S.path.push({ t: G.t, p: S.pos.clone(), v: S.impact.vel.clone(), q: S.q.clone(), w: h.w, k: h.k });
      }
      S.hitT = G.t;
      Tl.b = S.snap ? S.snap.t : G.t;
      Tl.hit = G.t - Tl.b;
      S.hitC = clock;
      hold();
    }
    if (inn) {
      if (!Eye.on) Eye.start(1);
      Dk.begin(why === 'tipL' || why === 'tipR' ? 'bld' : why, S.impact ? S.impact.v : S.V);
      Eye.hit();
    }
  };
  const track = () => {
    const L = S.path;
    if (!L || L.length < 2 || !S.snap) return;
    /* at the last whole step: the way to the exact moment of the picture is added after it, as in flight, or it would tremble in slow motion */
    const t = S.snap.t + Tl.now() - (Eye.lead ? 0 : acc);
    if (t >= L.at(-1).t + 0.05) return;
    let i = 0;
    while (i < L.length - 2 && L[i + 1].t <= t) i++;
    const a = L[i],
      b = L[i + 1],
      h = Math.max(1e-3, b.t - a.t),
      k = clamp((t - a.t) / h, 0, 1.5),
      m = Math.min(1, k);
    if (k <= 1) {
      /* through both places with the speed it had there */
      const k2 = k * k,
        k3 = k2 * k;
      S.pos
        .copy(a.p)
        .multiplyScalar(2 * k3 - 3 * k2 + 1)
        .addScaledVector(a.v, (k3 - 2 * k2 + k) * h)
        .addScaledVector(b.p, -2 * k3 + 3 * k2)
        .addScaledVector(b.v, (k3 - k2) * h);
    } else S.pos.copy(b.p).addScaledVector(b.v, (k - 1) * h);
    S.vel.copy(a.v).lerp(b.v, m);
    S.q.copy(a.q).slerp(b.q, m);
    S.w.copy(a.w).lerp(b.w, m);
    for (const c of ['ail', 'ele', 'rud', 'fx']) S[c] = mix(a.k[c], b.k[c], m);
    S.basis();
  };
  const keep = () => {
    const o = { t: G.t, p: S.pos.clone(), v: S.vel.clone(), q: S.q.clone(), w: S.w.clone(), k: {} };
    for (const k of [
      'thr',
      'flap',
      'flapSet',
      'gear',
      'gearSet',
      'brk',
      'spd',
      'spdSet',
      'ail',
      'ele',
      'rud',
      'gHold',
      'fx',
      'assist',
      'air',
    ])
      o.k[k] = S[k];
    o.e = Jet.eng.map((e) => [e.on, e.fire, e.out, e.n1]);
    o.x = S.loss();
    hist.push(o);
    if (hist.length > 90) hist.shift();
  };
  /* ================= the timeline of a crash: any moment can be looked at again =================
     Nothing is recorded: going back runs the crash again from the snapshot, only faster than it is shown. */
  const Tl = { b: 0, max: 0, to: -1, want: -1, wt: 0, drag: 0, froze: 0, hit: 0, sig: '' };
  G.Tl = Tl;
  Tl.now = () => (Eye.lead ? 0 : Math.max(0, G.t - Tl.b));
  Tl.can = () =>
    (S.wreck || !!rep) && !!S.snap && game !== 'test' && !hide && !Eye.live && (mode === 'fly' || mode === 'over');
  Tl.seek = (t) => {
    if (!Tl.can()) return;
    t = clamp(t, 0, 30);
    Tl.froze = Tl.to >= 0 ? Tl.froze : froze ? 1 : 0;
    if (t < Tl.now() - 0.02) {
      /* whoever sat in the cabin or in the captain's seat sits there again */
      const e = Eye.on,
        w = Wk.on ? { p: Wk.p.clone(), yaw: Wk.yaw, pit: Wk.pit } : null,
        s = slow;
      again2(2);
      if (e || w) {
        Eye.start(0);
        if (w) {
          Wk.start();
          Wk.d = 0;
          Wk.p.copy(w.p);
          Wk.yaw = w.yaw;
          Wk.pit = w.pit;
        }
        setSlow(s);
      }
    }
    froze = !1;
    Tl.to = t;
    Snd.skip = 1;
  };
  Tl.run = () => {
    const t0 = performance.now();
    while (Tl.to >= 0 && performance.now() - t0 < 70) {
      const l = Tl.to - Tl.now();
      if (l <= 0.001) {
        Tl.to = -1;
        Snd.skip = 0;
        if (Tl.froze) freeze(!0);
        break;
      }
      tick(Math.min(l, 1 / 60), 0.002);
    }
    last = 0;
  };
  Tl.draw = (rdt) => {
    const on = Tl.can() || Tl.to >= 0,
      e = $('tl');
    if (e.hidden === on) e.hidden = !on;
    if (!on) return;
    const n = Tl.now(),
      L1 = Math.max(16, Math.ceil(n / 4) * 4);
    Tl.max = L1;
    /* forward at once, back only when the hand rests: that means starting again */
    if (Tl.want >= 0 && (Tl.wt += rdt) > (Tl.want < n ? 0.22 : 0.03)) {
      const w = Tl.want;
      Tl.want = -1;
      Tl.seek(w);
    }
    const p = Tl.want >= 0 ? Tl.want : Tl.to >= 0 && Tl.drag ? Tl.to : n,
      sig = p.toFixed(2) + L1 + still() + (Tl.to >= 0);
    if (sig === Tl.sig) return;
    Tl.sig = sig;
    e.style.setProperty('--p', ((p / L1) * 100).toFixed(2) + '%');
    e.style.setProperty('--h', ((Tl.hit / L1) * 100).toFixed(2) + '%');
    $('tlT').textContent = p.toFixed(1) + ' / ' + L1 + ' s';
    $('tlP').textContent = Tl.to >= 0 ? '\u00bb' : still() ? '\u25b6' : '\u275a\u275a';
  };
  {
    const b = $('tlB'),
      at = (ev) => {
        const r = b.getBoundingClientRect();
        Tl.want = clamp((ev.clientX - r.left) / r.width, 0, 1) * Tl.max;
        Tl.wt = 0;
      };
    b.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      b.setPointerCapture(ev.pointerId);
      Tl.drag = 1;
      at(ev);
    });
    b.addEventListener('pointermove', (ev) => {
      if (Tl.drag) (ev.stopPropagation(), at(ev));
    });
    for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => (Tl.drag = 0));
    $('tlP').onclick = () => {
      $('tlP').blur();
      if (Tl.to < 0) stopGo();
    };
  }
  /* run the same impact again from just before contact, watched from outside.
     cap 1: through the captain's eyes, 2: the camera stays where it is (timeline) */
  const again2 = (cap) => {
    Fx.heal();
    Eye.stop(1);
    Dk.reset();
    if (game === 'test') {
      const s = slow,
        kp = G.slowKeep;
      begin('test');
      setSlow(s || 1);
      G.slowKeep = kp;
      Ct.go();
      return;
    }
    froze = !1;
    Snd.freeze(!1);
    Snd.hush();
    const o = S.snap,
      imp = S.impact || rep?.imp;
    if (!o || !imp) {
      begin(game);
      return;
    }
    Bl.clear();
    Po.clear();
    Vs.calm();
    Ash.clear();
    Fl.stop();
    Bd.reset();
    Cars.reset();
    Rs.reset();
    Str.reset();
    Rf.reset();
    Gd.reset();
    St.reset();
    Tw.reset();
    Br.reset();
    Wr.stop();
    (Jet.reset(), Ld.reset(), Fu.reset());
    S.bodies.length = 0;
    S.wreck = !1;
    S.alive = !0;
    Pr.reset();
    Cab.reset();
    S.sn = (S.sn || 0) + 1;
    acc = 0;
    S.pos.copy(o.p);
    S.vel.copy(o.v);
    S.q.copy(o.q);
    S.w.copy(o.w);
    Object.assign(S, o.k);
    Jet.eng.forEach((e, i) => ([e.on, e.fire, e.out, e.n1] = o.e[i]));
    S.unloss(o.x);
    S.basis();
    Jet.root.visible = !0;
    mode = 'fly';
    cardUp = !1;
    rep = { imp };
    S.snap = o;
    for (const k of OSD) $(k).hidden = !0;
    show();
    Tl.b = G.t;
    if (cap === 2) {
      S.impact = null;
      return;
    }
    Tl.to = -1;
    Snd.skip = 0;
    S.impact = imp;
    target();
    watch();
    S.impact = null;
    setSlow(1);
    if (Ic.why && !Fj.on && Tl.hit > 2 && !(cap > 0)) {
      /* up to the last second at full speed */
      setSlow(0);
      rep.q = 1;
    }
    Dir.on = !1;
    Dir.i = 0;
    angs();
    Ft.again(S.hitT - ((cap === 1 || cap === 3) && S.lead?.length > 4 ? S.lead[0].t : o.t));
    if (cap === 3) {
      /* for somebody who stands there and sees it come */
      setSlow(0);
      if (S.lead && S.lead.length > 4) {
        Eye.lead = S.lead;
        Eye.lt = 0;
        follow(0);
      }
      return;
    }
    if (cap === 1) {
      /* the last seconds as he saw them, up to where the usual replay takes over */
      if (S.lead && S.lead.length > 4) {
        Eye.lead = S.lead;
        Eye.lt = 0;
        follow(0);
      }
      Eye.start(0);
      angs(0);
      return;
    }
    /* every run is shown from another place */ Dir.n = (Dir.n || 0) + 1;
    const q = [0, 1, 2, 3][(Dir.n - 1) % 4];
    if (q) view(q);
  };
  /* ================= the captain's eyes: the last seconds, the blow, and then nothing ================= */
  const Eye = { on: !1, live: 0, bl: 0, bt: 0, auto: 0, lead: null, lt: 0, hb: 0, br: 0, bi: 0, nr: 0 },
    fA = V3(),
    fB = V3();
  /* along the recorded path; returns true once it has reached the point where the physics take over */
  const follow = (dt) => {
    const L = Eye.lead,
      n = L.length - 1;
    Eye.lt += dt;
    const T = L[0].t + Eye.lt;
    if (T >= L[n].t) {
      const o = L[n];
      S.pos.copy(o.p);
      S.vel.copy(o.v);
      S.q.copy(o.q);
      S.w.copy(o.w);
      Object.assign(S, o.k);
      Jet.eng.forEach((e, i) => ([e.on, e.fire, e.out, e.n1] = o.e[i]));
      S.unloss(o.x);
      S.basis();
      S.sn = (S.sn || 0) + 1;
      acc = 0;
      Eye.lead = null;
      Tl.b = G.t;
      return !0;
    }
    let i = 0;
    while (i < n - 1 && L[i + 1].t <= T) i++;
    const a = L[i],
      b = L[i + 1],
      h = Math.max(1e-3, b.t - a.t),
      u = clamp((T - a.t) / h, 0, 1),
      u2 = u * u,
      u3 = u2 * u;
    S.pos
      .copy(a.p)
      .multiplyScalar(2 * u3 - 3 * u2 + 1)
      .addScaledVector(b.p, 3 * u2 - 2 * u3)
      .addScaledVector(a.v, (u3 - 2 * u2 + u) * h)
      .addScaledVector(b.v, (u3 - u2) * h);
    S.vel.copy(a.v).lerp(b.v, u);
    S.q.copy(a.q).slerp(b.q, u);
    S.w.copy(a.w).lerp(b.w, u);
    for (const k in a.k)
      S[k] = typeof a.k[k] === 'number' && typeof b.k[k] === 'number' ? mix(a.k[k], b.k[k], u) : a.k[k];
    if (Eye.li !== i || dt === 0) {
      Eye.li = i;
      Jet.eng.forEach((e, j) => ([e.on, e.fire, e.out, e.n1] = a.e[j]));
      S.unloss(a.x);
    }
    S.basis();
    return !1;
  };
  Eye.start = (live) => {
    Dir.on = !1;
    Eye.on = !0;
    Eye.live = live;
    Eye.auto = live ? 0 : 1;
    Eye.bl = Eye.bt = Eye.hb = Eye.br = Eye.out = 0;
    Fy.stop();
    Eye.nr = 0;
    if (!live) look.x = look.y = 0;
    zoom = 1;
    cut = !0;
  };
  Eye.stop = (all) => {
    if (all) Eye.lead = null;
    Fy.stop();
    Wk.stop();
    if (!Eye.on) return;
    Eye.on = !1;
    Eye.bl = 0;
    $('eyeb').hidden = !0;
    Snd.daze(0);
    Snd.mute();
    Dk.on = 0;
    look.x = look.y = 0;
    for (let k = 0; k < 4; k++) Wr.fus[k].g.visible = !!Wr.fus[k].on && Wr.on;
    if (S.alive) for (const k of ['fusF', 'fusM']) Jet.parts[k].visible = !0;
    if (Eye.lead) follow(1e3);
    cut = !0;
  };
  Eye.hit = () => {
    Snd.loop('bell', 0.16);
    Snd.play('crush', 1, 0.8);
    Snd.play('impact', 1, 0.75);
    Snd.play('tear', 0.8, 0.8, 0.03);
    Snd.daze(1);
  };
  /* how fast time runs for him: as it was, slower and slower at the very end, almost still in the dark. null: the player's own setting */
  Eye.rate = () => {
    if (!Eye.on) return null;
    if (Eye.bl) return 0.25;
    /* from the blow on time is drawn out for him in every case, unless the player has chosen a pace himself */
    if (!Eye.auto && (slow || !S.wreck)) return null;
    if (Fy.on) return Fy.rate();
    let T = Dk.tti;
    if (S.wreck) {
      const b = Wr.fus[2];
      if (Wr.air) T = b.v.y < -4 ? (b.p.y - Math.max(GY, City.ground(b.p.x, b.p.z)) - 3) / -b.v.y : 9;
      else
        return Wr.t < 0.16
          ? 0.05
          : Wr.t < 0.5
            ? mix(0.05, 0.14, (Wr.t - 0.16) / 0.34)
            : Wr.t < 2.5
              ? mix(0.14, 0.7, (Wr.t - 0.5) / 2)
              : 0.7;
    }
    return T > 0.6 ? 1 : mix(0.06, 1, ss(0.06, 0.6, T));
  };
  Eye.step = (dt, rdt) => {
    if (!S.wreck) {
      let T = 99;
      if (rep && S.hitT) T = S.hitT - (Eye.lead ? Eye.lead[0].t + Eye.lt : S.snap.t + (rep.el = (rep.el || 0) + dt));
      else if (!S.gnd && S.V > 30) {
        const a = S.ahead();
        T = Math.min(a, S.vel.y < -4 ? D.ra / -S.vel.y : 99);
        if (T > 9) T = 99;
      }
      Dk.tti = Math.max(0, T);
      Dk.alarm = Warn.l0 || 0;
    } else {
      Dk.tti = Wr.air ? 1.5 : 0;
      Dk.alarm = 4;
    }
    const dead = Fy.on ? 0 : Dk.step(dt);
    /* his heart and his breath */
    const T = Dk.tti;
    if (S.alive && !still()) {
      if (rep && T < 4.2 && !(Eye.nr & 1)) {
        Eye.nr |= 1;
        Atc.play('pu', { pri: 8 });
      }
      if (T < (rep ? 2.1 : 1.5) && Dk.alarm > 3 && !(Eye.nr & 2)) {
        Eye.nr |= 2;
        Atc.play(['bp', 'mL8', 'mL13', 'mL6', 'mL1', 'mL5'][(Math.random() * 6) | 0], { pri: 9 });
      }
    }
    if (!still() && !Eye.bl && (T < 8 || Wr.air)) {
      const k = 1 - clamp(T / 8, 0, 1);
      Eye.hb -= rdt * Math.max(0.35, ts);
      if (Eye.hb <= 0) {
        Eye.hb = mix(0.82, 0.4, k);
        Snd.heart(0.1 + 0.5 * k * k);
      }
      Eye.br -= rdt * Math.max(0.35, ts);
      if (Eye.br <= 0) {
        Eye.bi ^= 1;
        Eye.br = mix(1.7, 0.55, k) * (Eye.bi ? 0.85 : 1.1);
        Snd.breath(0.012 + 0.055 * k, Eye.bi, Eye.br);
      }
    }
    if (S.wreck && !Wr.air) {
      const p = Dk.pw;
      Snd.loop('bell', p > 0.4 ? 0.14 : 0);
      Snd.loop('siren', p > 0.15 ? 0.05 : 0);
    }
    if (dead && !Eye.bl && !Fy.on && !still()) {
      const b = Wr.fus[2];
      Atc.lost({ force: 1, delay: 1 });
      if (b.wet || Dk.why === 'sea') Eye.bl = 0.01;
      else {
        /* the nose is gone, his seat is not: out he goes, through whatever comes next */
        for (let k = 0; k < 4; k++) Wr.fus[k].g.visible = !!Wr.fus[k].on;
        Fy.go('cap', cam.position, tmp.copy(b.v).multiplyScalar(0.92), cam.quaternion);
        if (Fy.v.length() < Dk.v0 * 0.45 && S.impact)
          Fy.v.lerp(tmp.copy(S.impact.vel || S.F).setLength(Dk.v0 * 0.5), 0.8);
        look.x = look.y = 0;
      }
    }
    if (Fy.on && !Eye.bl) {
      Fy.step(dt);
      if (Fy.end) Eye.bl = 0.01;
    }
    if (Eye.bl && !still()) {
      /* one blink, and he is seen from outside */
      Eye.bl = Math.min(1, Eye.bl + rdt / 0.16);
      Eye.bt += rdt;
      const e = $('eyeb');
      e.hidden = !1;
      e.style.opacity = Eye.bl;
      if (Eye.bt > 0.42) {
        const c = S.hitC || clock,
          m = (c / 60) | 0,
          x = Math.floor(c % 60),
          T1 = lang === 'zh' ? `飞行了 ${m ? m + ' 分 ' : ''}${x} 秒` : `${m ? m + ' min ' : ''}${x} s in the air`;
        Eye.stop();
        if (rep || S.wreck) watch();
        angs();
        toast(L().end[0] + ' · ' + T1, 2.6);
      }
    }
  };
  /* ================= somebody at a desk on the floor that is hit ================= */
  const Rm = { T: 9, s: V3(), k: 0, hb: 0, br: 0, bi: 0, sh: 0, n: 0 };
  Rm.on = () => Dir.on && Dir.tr && Dir.i === 1 && !Eye.on && !Wk.on;
  Rm.start = () => {
    Rm.T = 9;
    Rm.s.set(0, 0, 0);
    Rm.k = Rm.sh = Rm.hb = Rm.br = Rm.n = 0;
    Fy.stop();
  };
  Rm.rate = () => {
    if (!Rm.on() || slow > 0) return null;
    if (Fy.on) return Fy.rate();
    if (S.wreck) return Wr.t < 0.3 ? 0.08 : Wr.t < 1.5 ? 0.25 : 1;
    if (!rep) return null;
    return Rm.T > 2.6 ? 1 : Rm.T > 0.5 ? mix(0.3, 1, (Rm.T - 0.5) / 2.1) : mix(0.08, 0.3, Math.max(0, Rm.T) / 0.5);
  };
  Rm.step = (dt, rdt) => {
    if (!Rm.on()) {
      if (Fy.on && !Eye.on) {
        Fy.stop();
        Snd.loop('wind', 0);
      }
      return;
    }
    if (!(dt > 0)) return;
    const v = S.wreck ? (S.impact || rep?.imp)?.vel || S.vel : S.vel,
      l = Math.hypot(v.x, v.z) || 1;
    if (!S.wreck) {
      if (Eye.lead) Rm.T = S.hitT - (Eye.lead[0].t + Eye.lt);
      else if (rep) Rm.T = S.hitT - S.snap.t - Tl.now();
      /* he gets up, stares, and at last goes backwards */
      const k = 1 - clamp(Rm.T / 7, 0, 1);
      Rm.k = ss(1.6, 0.1, Rm.T);
      Rm.s.set((v.x / l) * 1.5 * Rm.k, -0.12 * Rm.k, (v.z / l) * 1.5 * Rm.k);
      Rm.sh = 0.25 * ss(2.4, 0, Rm.T);
      if ((Rm.hb -= rdt * Math.max(0.35, ts)) <= 0) {
        Rm.hb = mix(0.85, 0.4, k);
        Snd.heart(0.08 + 0.45 * k * k);
      }
      if ((Rm.br -= rdt * Math.max(0.35, ts)) <= 0) {
        Rm.bi ^= 1;
        Rm.br = mix(1.8, 0.5, k);
        Snd.breath(0.012 + 0.05 * k, Rm.bi, Rm.br);
      }
      if (Rm.T < 1.5 && !Rm.n) {
        Rm.n = 1;
        Snd.gasp?.(0.5);
      }
      return;
    }
    if (!Fy.on) {
      const p = d1.copy(Dir.rm).add(Rm.s);
      Rm.sh = Math.max(0.9 * Math.exp(-Wr.t * 1.4), Rm.sh * Math.exp(-dt * 1.2));
      let d = 1e9,
        w = null;
      for (const B of Wr.B)
        if (B.on && B.hull) {
          const q = B.p.distanceTo(p);
          if (q < d) {
            d = q;
            w = B;
          }
        }
      const im = S.impact || rep?.imp,
        far = im ? im.pt.distanceTo(p) : 99;
      /* struck by the nose or by what it pushes before it, or the floor has gone from under him */
      if (d < 13 || (far < 32 && Wr.t > 0.14) || (Bd.L.length && !Bd.where(p.x, p.y, p.z) && Wr.t > 0.3)) {
        const s = Math.min(75, (im?.vel || S.vel).length() * 0.42) * clamp(1.25 - far / 70, 0.15, 1);
        tmp.copy(im?.vel || S.vel).setLength(s);
        tmp.y = tmp.y * 0.4 + 2.5;
        tmp.x += (Math.random() - 0.5) * s * 0.25;
        tmp.z += (Math.random() - 0.5) * s * 0.25;
        Fy.go('room', p, tmp, cam.quaternion);
        Snd.play('impact', 1, 0.8);
        Snd.play('glass', 0.9, 0.9);
        Snd.daze(1);
        Dir.lx = Dir.ly = 0;
        void w;
      }
    } else Fy.step(dt);
  };
  Rm.cam = (c) => {
    if (Fy.on) {
      Fy.cam(c);
      return;
    }
    c.position.add(Rm.s);
    const a = G.t,
      k = Rm.sh;
    c.position.y += Math.sin(a * 1.9) * 0.012;
    c.position.x += Math.sin(a * 1.1) * 0.015;
    if (k > 0.01) {
      c.position.y += Math.sin(a * 61) * 0.02 * k;
      c.rotateZ(Math.sin(a * 47) * 0.02 * k);
      c.rotateX(Math.sin(a * 53 + 1) * 0.02 * k);
    }
  };
  /* the ride on the landing gear: a damped spring the camera and the airframe sit on */
  const tk = { y: 0, v: 0, p: 0, n: 0 };
  const ride = (dt) => {
    if (S.gnd && S.alive) {
      const k = S.V / 70;
      tk.v += (Math.random() - 0.5) * dt * 9 * Math.min(1, k);
      tk.n = (tk.n || 0) + S.V * dt;
      if (tk.n > 7.5) {
        tk.n -= 7.5;
        if (S.V > 6) {
          tk.v -= 0.17 * Math.min(1, k + 0.15);
          S.fxv -= 0.1 * Math.min(1, k);
          tk.q = !tk.q;
          if (tk.q && S.V < 92)
            Snd.play(
              'thud',
              (0.1 + 0.13 * Math.min(1, k)) * (camI === 1 || camI === 2 ? 1.5 : 0.7),
              1.55 + Math.random() * 0.25,
              0,
              camI === 1 || camI === 2 ? 520 : 1400,
            );
        }
      }
      tk.g = 1;
      if (S.nose && !tk.f) {
        tk.f = 1;
        if (S.V > 30) {
          burn.push({ x: 0, z: -24.6, t: 0, k: 0.7, n: 2 });
          tk.v -= 0.7;
          tk.p = 0.06;
          Bl.shake = Math.max(Bl.shake || 0, 0.3);
          Snd.play('thud', 0.4, 0.8);
        }
      }
    } else {
      if (tk.g) {
        tk.g = 0;
        if (S.alive && S.V > 50) {
          /* the weight comes off the wheels */ tk.v += 0.55;
          S.fxv += 0.7;
          Snd.play('thud', 0.3, 0.7, 0, 500);
          if (camI === 1) Snd.play('thud', 0.16, 1.2, 0.25, 600);
        }
      }
      if (!S.nose) tk.f = 0;
    }
    burning(dt);
    tk.v += (-tk.y * 95 - tk.v * 7.5) * dt;
    tk.y = clamp(tk.y + tk.v * dt, -0.55, 0.3);
    tk.p *= Math.exp(-dt * 3);
  };
  /* tyres that hit the runway standing still: they howl, smoke and leave their rubber until they turn as fast as the ground goes by */
  const burn = [],
    bq = V3();
  const burning = (dt) => {
    /* the rubber gives way and springs back */
    Gr.hv = (Gr.hv || 0) + (-(Gr.hit || 0) * 420 - (Gr.hv || 0) * 13) * dt;
    Gr.hit = clamp((Gr.hit || 0) + Gr.hv * dt, -0.05, 0.16);
    for (let i = burn.length; i--;) {
      const b = burn[i];
      b.t -= dt;
      if (b.t > 0) continue;
      const age = -b.t,
        D = b.n > 2 ? 0.62 : 0.4,
        f = 1 - age / D;
      if (f <= 0 || !S.alive || !S.gnd) {
        burn.splice(i, 1);
        continue;
      }
      if (!b.s) {
        b.s = 1;
        const c = G.cam.position.distanceTo(S.pos);
        Snd.play('touch', (0.35 + b.k * 0.5) * clamp(120 / (c + 60), 0.2, 1), 0.82 + Math.random() * 0.3);
        Snd.play('thud', 0.3 * b.k, 0.55 + Math.random() * 0.1);
        Bl.shake = Math.max(Bl.shake || 0, 0.18 * b.k);
      }
      const v = clamp(S.V / 75, 0, 1.2) * b.k;
      for (const sx of [-1, 1]) {
        bq.set(b.x + sx * 0.56, -5.35, b.z)
          .applyQuaternion(S.q)
          .add(S.pos);
        const l = (b['l' + sx] ??= [bq.x, bq.z]);
        if (Math.hypot(bq.x - l[0], bq.z - l[1]) > 1.2) {
          Bl.rubber(l[0], l[1], bq.x, bq.z, 0.2, Math.sqrt(f) * 0.9 * Math.min(1, v));
          l[0] = bq.x;
          l[1] = bq.z;
        }
      }
      b.a = (b.a || 0) + dt * (G.level > 1 ? 130 : 85) * v * (b.n > 2 ? 1 : 0.5);
      while (b.a > 1) {
        b.a -= 1;
        const s = Math.random() < 0.5 ? -1 : 1,
          u = Math.random() * dt;
        Fx.emit({
          p: V3(b.x + s * (0.56 + Math.random() * 0.2), 0, b.z + 0.8 + Math.random())
            .applyQuaternion(S.q)
            .add(S.pos)
            .addScaledVector(S.vel, -u)
            .setY(GY + 0.35 + Math.random() * 0.3),
          v: V3(
            S.vel.x * (0.1 + Math.random() * 0.3) + (Math.random() - 0.5) * 7,
            0.8 + Math.random() * 3.2,
            S.vel.z * (0.1 + Math.random() * 0.3) + (Math.random() - 0.5) * 7,
          ),
          s: 0.7 + Math.random() * 0.5,
          gs: 5.5 + Math.random() * 5,
          type: 0,
          life: 1.6 + Math.random() * 2.6,
          a: (0.32 + 0.4 * f) * Math.min(1, 0.4 + v),
          c: Rn.on ? [0.78, 0.8, 0.84] : [0.74, 0.76, 0.8],
          drag: 1.7,
        });
      }
    }
  };
  G.onTouch = (vs, bank, pit, r) => {
    if (!S.air) return;
    const fpm = Math.round(vs * 196.85);
    Snd.play('touch', 0.5 + vs * 0.12);
    Bl.shake = Math.max(Bl.shake || 0, vs * 0.2 + 0.25);
    /* the struts bottom out, the cabin drops and comes back up, sixteen tyres spin up at once */ tk.v -=
      1.1 + vs * 1.25;
    tk.p = clamp(vs * 0.05, 0.02, 0.2);
    Snd.play('thud', 0.55 + vs * 0.14, 0.62);
    Snd.play('thud', 0.35, 0.9, 0.09);
    Snd.play('crunch', 0.12 + vs * 0.05, 0.55, 0.04);
    if (S.V > 55) {
      S.spdSet = 1;
      toast(L().sb + ' ' + L().on);
    }
    /* wing trucks first, the body trucks a moment later; the nose when it comes down */
    Gr.hit = 0;
    Gr.hv = 0.9 + vs * 0.75;
    burn.length = 0;
    for (const [x, z, t] of [
      [-5.5, 0, 0],
      [5.5, 0, 0.04],
      [-1.92, 3.05, 0.16],
      [1.92, 3.05, 0.19],
    ])
      burn.push({ x, z, t, k: clamp(0.55 + vs * 0.16, 0.5, 1.3), l: null, n: 4 });
    if (vs > 6.4 || Math.abs(bank) > 0.3) {
      S.wreckNow(S.pos.clone().setY(GY), V3(0, 1, 0), vs * 3, 'gnd');
      S.why = 'hard';
      return;
    }
    if (!S.down) {
      let cl = 99,
        tz = 9999;
      if (r) {
        const a =
          r.s > 0 === S.F.x * r.r.ux + S.F.z * r.r.uz > 0 ? r.r.L / 2 - Math.abs(r.s) : r.r.L / 2 - Math.abs(r.s);
        const dr = S.F.x * r.r.ux + S.F.z * r.r.uz > 0 ? 1 : -1,
          from = r.r.L / 2 + r.s * dr;
        cl = Math.abs(r.t);
        tz = Math.abs(from - 420);
        void a;
      }
      S.down = { fpm, cl, tz, rw: !!r };
    } else S.down.fpm = Math.max(S.down.fpm, fpm);
    S.air = !1;
    S.spdSet = 1;
  };
  const finish = () => {
    Warn.reset();
    const t = L(),
      d = S.down;
    if (S.belly && G.t - S.belly < 20 && S.gear < 0.9) {
      card(
        S.wet ? t.ditch : t.belly,
        S.wet ? t.ditchP : t.bellyP,
        [
          [t.r.time, Math.round(clock) + t.r.s],
          [t.r.parts, lostN],
        ],
        t.again,
      );
      mode = 'over';
      Snd.chime();
      return;
    }
    let s = 100 - Math.max(0, d.fpm - 140) * 0.07 - d.cl * 1.1 - Math.max(0, d.tz - 120) * 0.03 - lostN * 15;
    if (!d.rw) s = Math.min(s, 38);
    if (game === 'tour') s -= (4 - seen) * 4;
    s = Math.round(clamp(s, 5, 100));
    const k = 'tk-best-' + game,
      b = Math.max(s, +G.load(k, 0) || 0);
    G.save(k, b);
    const g = s >= 92 ? 'S' : s >= 78 ? 'A' : s >= 56 ? 'B' : 'C';
    const rows = [[t.r.sink, d.fpm + t.r.fpm]];
    if (d.rw) rows.push([t.r.cl, d.cl.toFixed(1) + t.r.m], [t.r.tz, Math.round(d.tz) + t.r.m]);
    if (game === 'tour') rows.push([t.r.seen, seen + ' / 4']);
    if (lostN) rows.push([t.r.parts, lostN]);
    rows.push([t.r.time, Math.round(clock) + t.r.s], [t.r.score, s], [t.r.best, b]);
    card(d.rw ? fil(t.grade, { g }) : t.offR, d.rw ? t.gp[g] : t.offP, rows, t.again);
    mode = 'over';
    Snd.chime();
  };
  let toastT = 0;
  G.toast = (s, t) => toast(s, t);
  const toast = (s, t = 2.2) => {
    $('toast').textContent = s;
    /* through --to: a fade of opacity itself is handed to Chrome's compositor and can stop the whole page for 0.3 s */
    $('toast').style.setProperty('--to', s ? 1 : 0);
    toastT = t;
  };
  const ext = () => {
    let any = !1;
    for (const e of Jet.eng)
      if (e.fire > 0) {
        /* the bottle knocks it down, but oil and hot metal keep burning inside */ e.fire = 0.2;
        e.lo = G.t;
        e.on = !1;
        e.out = !0;
        any = !0;
        const p = V3(e.x, e.y, e.z).applyQuaternion(S.q).add(S.pos);
        for (let i = 0; i < 20; i++)
          Fx.emit({
            p,
            v: S.vel.clone().multiplyScalar(0.6),
            s: 2,
            gs: 9,
            type: 0,
            life: 2,
            a: 0.6,
            c: [0.8, 0.82, 0.85],
            drag: 1,
          });
      }
    if (any) {
      toast(L().exo);
      Snd.click();
      if (step === 'fire') {
        step = 'fired';
      }
    }
  };
  /* ================= coaching ================= */
  const coach = (dt) => {
    clock += dt;
    const kt = D.kt,
      t = L().t;
    let s = '';
    D.course = null;
    D.wp = null;
    D.wpn = '';
    D.wpd = 0;
    D.ils = null;
    D.vref = 0;
    if (step === 'gate') {
      Hud.rich(
        $('task'),
        (Rd.txt || '') +
          (lang === 'zh'
            ? ' · 按住 [Shift] 快进 · [回车] 直接上跑道'
            : ' · hold [Shift] to go faster · [Enter] straight to the runway'),
      );
      $('task').hidden = !S.real;
      return;
    }
    if (step === 'thr') {
      s = t.thr;
      if (S.thr > 0.9) step = 'roll';
    }
    if (step === 'roll') {
      s = t.roll;
      if (kt > 80 && !said.a) {
        said.a = 1;
        Snd.say('k80', 2);
      }
      if (kt > 134 && !said.b) {
        said.b = 1;
        Snd.say('v1', 4);
      }
      if (kt > 146) {
        step = 'rot';
        Snd.say('rot', 5);
      }
    }
    if (step === 'rot') {
      s = t.rot;
      if (D.ra > 9 && S.vel.y > 1) {
        step = 'gear';
        Snd.say('pos', 5);
      }
    }
    if (step === 'gear') {
      s = S.real ? (lang === 'zh' ? '离地了，按 [G] 收起落架' : 'Airborne. [G] for gear up') : t.gear;
      if (S.gearSet < 0.5) step = 'flap';
    }
    if (step === 'flap') {
      s = S.real ? (lang === 'zh' ? '加速，按 [J] 把襟翼收到 0' : 'Accelerate, [J] until flaps are up') : t.flap;
      if (S.flapSet < 0.02) step = 'wp';
    }
    if ((step === 'flap' || step === 'wp') && game === 'tour') {
      const W = WP()[wpI];
      if (W) {
        const d = Math.hypot(W[1][0] - S.pos.x, W[1][1] - S.pos.z);
        D.wp = W[1];
        D.wpn = L().wp[W[0]];
        D.wpd = d;
        mark(W[1][0], W[2] * 0.55, W[1][1], D.wpn, d);
        if (step === 'wp') s = fil(t.wp, { n: D.wpn });
        if (d < 1150) {
          wpI++;
          seen++;
          Snd.chime();
          toast(fil(L().seen, { n: D.wpn }));
        } else if (d < 3200 && d > (said['m' + wpI] || 1e9) + 500) {
          wpI++;
        }
        said['m' + wpI] = Math.min(said['m' + wpI] || 1e9, d);
      } else step = 'app';
    }
    if (game === 'fire') {
      if (!fireT && clock > 9) {
        fireT = 1;
        const e = Jet.eng[1];
        e.fire = 1;
        step = 'fire';
        Bl.boom(V3(e.x, e.y, e.z).applyQuaternion(S.q).add(S.pos), 9, { v: S.vel.clone() });
        Bl.shake = 1;
        Bl.fires.length = 0;
      }
      if (step === 'fire') s = t.fire;
      if (step === 'fired') {
        s = t.fired;
        if (clock > 40) step = 'app';
      }
    }
    if (step === 'free') s = t.free;
    if (['app', 'final', 'flare', 'free', 'fire', 'fired'].includes(step)) {
      const g = tgt,
        ax = g.p[0] + g.ux * 400,
        az = g.p[1] + g.uz * 400,
        dx = ax - S.pos.x,
        dz = az - S.pos.z,
        al = dx * g.ux + dz * g.uz,
        lat = -(dx * -g.uz + dz * g.ux),
        d = Math.hypot(dx, dz);
      D.course = [g.p[0] - g.ux * 16000, g.p[1] - g.uz * 16000, g.p[0], g.p[1]];
      D.wp = D.wp || [ax, az];
      D.wpn = D.wpn || 'ILS ' + g.n;
      D.wpd = D.wpd || d;
      if (!D.gnd) mark(ax, GY + 2, az, L().rwy + ' ' + g.n, d);
      const hd = S.F.x * g.ux + S.F.z * g.uz;
      if (al > 300 && hd > 0.6 && Math.abs(lat) < al * 0.5 + 300) {
        const la = Math.atan2(lat, al + 2400) / DEG,
          ga = Math.atan2(S.pos.y - 6 - GY, al) / DEG;
        D.ils = { n: g.n, loc: -la / 0.62, gs: (3 - ga) / 0.38, d: al / 1852 };
        D.vref = VREF;
        if (al < 11000 && Math.abs(lat) < 900 && step === 'app' && S.gear > 0.9 && S.flapSet > 0.6) step = 'final';
      }
      if (step === 'app') s = fil(t.app, { v: VREF + 4 });
      if (step === 'final') {
        s = fil(t.final, { r: g.n, v: VREF });
        if (D.ra < 16) step = 'flare';
        if (D.ra > 700) step = 'app';
      }
      if (step === 'flare') {
        s = t.flare;
        if (D.ra > 40) step = 'final';
      }
    }
    if (S.down && S.gnd && step !== 'thr' && step !== 'roll' && step !== 'rot' && step !== 'gear') {
      s = t.brake;
    }
    if (S.down && !S.gnd && D.ra > 25) {
      S.down = null;
      S.air = !0;
    }
    if (!S.air && !S.gnd && D.ra > 6) S.air = !0;
    if (((S.gnd && S.down) || (S.belly && G.t - S.belly < 1.5)) && S.V < 2.2) {
      stopT += dt;
      if (stopT > 1) finish();
    } else stopT = 0;
    /* no hints on the screen; only the realistic mode keeps them */
    if (!S.real) s = '';
    Hud.rich($('task'), s);
    $('task').hidden = !s;
  };
  let mk = null;
  const mark = (x, y, z, n, d) => {
    mk = [x, y, z, n, d];
  };
  const drawMark = () => {
    const e = $('mark');
    if (!mk || mode !== 'fly') {
      e.hidden = !0;
      return;
    }
    const p = V3(mk[0], mk[1], mk[2]).project(cam),
      bh = p.z > 1;
    let x = p.x * (bh ? -1 : 1),
      y = p.y * (bh ? -1 : 1);
    const l = Math.max(Math.abs(x) / 0.88, Math.abs(y) / 0.72),
      off = bh || l > 1;
    if (off) {
      x /= l || 1;
      y /= l || 1;
    }
    e.hidden = !1;
    e.style.transform = `translate(${((x + 1) / 2) * innerWidth}px,${((1 - y) / 2) * innerHeight}px) translate(-50%,-100%)`;
    e.firstChild.textContent = mk[3];
    e.lastChild.textContent = mk[4] > 950 ? (mk[4] / 1000).toFixed(1) + ' km' : Math.round(mk[4] / 10) * 10 + ' m';
    mk = null;
  };
  /* ================= cameras ================= */
  const hv = V3(),
    cd = V3(0, 0, -1),
    look = { x: 0, y: 0, z: 1, on: !1 },
    fly = V3(),
    cc = { p: V3(), a: 0, k: 0, r: 110, u: 26, z: 1 },
    tmp = V3(),
    tq = new THREE.Quaternion(),
    cv = V3();
  let zoom = 1;
  Ld.say = (a, k) => toast(lang === 'zh' ? a[0] : a[1], k ? 3 : 2.2);
  let sq = 0,
    acS = 0,
    lV = 0;
  const camera = (dt) => {
    ride(dt);
    if (dt > 0) {
      const a = S.alive && mode === 'fly' && !cut ? clamp((S.V - lV) / Math.max(dt, 0.004), -9, 9) : 0;
      lV = S.V;
      acS += (a - acS) * Math.min(1, dt * 2.2);
    }
    Ld.view((camI === 1 || Eye.on) && !Wk.on && mode === 'fly' && !G.fix);
    const c = cam;
    let near = 6,
      fov = 46,
      sh = Bl.shake || 0;
    S.basis();
    c.up.set(0, 1, 0);
    if (!!S.wreck !== HK.w) {
      HK.w = !!S.wreck;
      HK.t = performance.now();
      HK.s.clear();
      if (HK.w && !rep && !(Dir.on && Dr.on))
        for (const k in K)
          if (K[k] && k !== 'Shift') {
            HK.s.add(k);
            K[k] = !1;
          }
    }
    if (!(Dir.on && !Dir.tr) && !G.fix && G.u.uSee.value.w) G.u.uSee.value.w = 0;
    if (Dir.on && !G.fix) {
      if (dirOK()) {
        dirCam(dt);
        return;
      }
      Dir.on = !1;
      cut = !0;
    }
    if (G.fix) {
      const f = G.fix;
      c.position.set(f[0], f[1], f[2]);
      c.lookAt(f[3], f[4], f[5]);
      c.fov = f[6] || 46;
      c.near = f[7] || 4;
      c.updateProjectionMatrix();
      return;
    }
    if (Fj.on && mode !== 'menu' && mode !== 'load') {
      Fj.camera(c, dt, cut, look, zoom);
      if (!look.on && !still() && (look.x || look.y) && G.t - look.t > 1.6) {
        look.x *= Math.exp(-dt * 2.4);
        look.y *= Math.exp(-dt * 2.4);
      }
      return;
    }
    if (game === 'test' && mode !== 'menu' && mode !== 'load') {
      if (Ct.jump) {
        Ct.jump = 0;
        cut = !0;
      }
      Ct.camera(c, dt, cut, look, zoom);
      return;
    }
    if (mode === 'menu' || mode === 'load') {
      menuT += dt;
      const a = S.hdg() * DEG + [2.55, -2.5, 0.62, -0.5][Math.floor(menuT / 13) % 4] + (menuT % 13) * 0.02,
        e = [0.16, 0.05, -0.03, 0.12][Math.floor(menuT / 13) % 4],
        r = [84, 74, 78, 96][Math.floor(menuT / 13) % 4];
      c.position.set(
        S.pos.x + Math.sin(a) * Math.cos(e) * r,
        S.pos.y + Math.sin(e) * r + 3,
        S.pos.z - Math.cos(a) * Math.cos(e) * r,
      );
      c.lookAt(S.pos.x, S.pos.y + 1, S.pos.z);
      if (innerWidth > 700) c.rotateY(0.17);
      fov = 42;
      if (menuT % 13 < dt) cut = !0;
    } else if ((S.wreck || rep) && !Eye.on) {
      if (S.wreck) {
        Wr.focus(tmp);
        /* pieces fly on for hundreds of metres, and which of them counts changes from one moment to the next: the picture stays with the place where it happened */
        const I = S.impact || rep?.imp;
        if (I && !Wr.air) {
          cv.copy(tmp).sub(I.pt);
          const l = cv.length(),
            m = 70;
          if (l > m) tmp.copy(I.pt).addScaledVector(cv, (m + 40 * (1 - Math.exp(-(l - m) / 120))) / l);
        }
        /* and it never jumps */
        const d = tmp.distanceTo(cc.p),
          x = Math.max(120, S.hitV || 0) * dt * 2.2 + 0.5;
        if (d > x && !cut && d < 900) tmp.sub(cc.p).multiplyScalar(Math.min(1, x / d / Math.max(0.02, 1 - Math.exp(-dt * 7.2)))).add(cc.p);
      }
      else tmp.copy(S.pos).addScaledVector(S.F, 18);
      const k9 = rep && !S.wreck ? 0 : 1 - Math.exp(-dt * (Wr.air ? 9 : S.wreck ? 1.5 : 0));
      tmp.y = Math.max(tmp.y, GY + 4);
      if (!rep || S.wreck) cc.p.lerp(tmp, k9 * 0.8);
      else cc.p.copy(tmp);
      const r = (cc.r || 110) * zoom,
        el = clamp(Math.atan2(cc.u || 26, cc.r || 110) + look.y * 1.1, -0.05, 1.45),
        x = cc.p.x + Math.cos(cc.a + look.x) * Math.cos(el) * r,
        z = cc.p.z + Math.sin(cc.a + look.x) * Math.cos(el) * r;
      tmp.set(x, cc.p.y + Math.sin(el) * r, z);
      const g = City.top(x, z) + 5;
      if (tmp.y < g) tmp.y = g;
      if (cut) c.position.copy(tmp);
      else c.position.lerp(tmp, 1 - Math.exp(-dt * (look.on ? 12 : 3.2)));
      const g2 = City.top(c.position.x, c.position.z) + 3;
      if (c.position.y < g2) c.position.y = g2;
      c.lookAt(cc.p.x, cc.p.y + 4, cc.p.z);
      fov = 50;
    } else if (Eye.on && S.wreck) {
      /* he rides on the barrel his seat is bolted to */
      if (Fy.on) {
        near = 0.25;
        fov = 80;
        Fy.cam(c);
        c.rotateY(-look.x);
        c.rotateX(-look.y);
      } else {
        const b = Wr.fus[2],
          h = Dk.hd;
        near = 0.35;
        fov = clamp(66 * zoom, 30, 82);
        tmp
          .set(-0.53 + hv.x + h.p.x, 3.42 + hv.y + h.p.y, -26.9 + h.p.z)
          .sub(b.c)
          .applyQuaternion(b.q)
          .add(b.p);
        c.position.copy(tmp);
        c.quaternion.copy(b.q);
        c.rotateY(-look.x + h.r.y);
        c.rotateX(-0.125 - look.y + h.r.x);
        c.rotateZ(h.r.z);
      }
    } else if (Wk.on) {
      near = 0.12;
      fov = clamp(70 * zoom, 30, 84);
      Wk.eye(c);
    } else if (camI === 1 || Eye.on) {
      near = 1;
      fov = clamp(66 * zoom, 30, 82);
      hv.y += ((1 - clamp(S.g || 1, 0.2, 2.2)) * 0.03 - hv.y) * Math.min(1, dt * 5);
      hv.x += (-S.ail * 0.012 - hv.x) * Math.min(1, dt * 4);
      tmp
        .set(-0.53 + hv.x + Fe.x, 3.42 + hv.y + tk.y * 0.55 + Fe.y, -26.9 + clamp(acS * 0.012, -0.05, 0.07) + Fe.z)
        .applyQuaternion(S.q)
        .add(S.pos);
      c.position.copy(tmp);
      c.quaternion.copy(S.q);
      c.rotateY(-look.x);
      c.rotateX(-0.125 - look.y + tk.v * 0.012);
      Fe.cam?.(c);
    } else if (camI === 2) {
      near = 1;
      fov = 60;
      const s = look.side || -1,
        E = Rn.eye;
      /* the head moves a little with the look, and nearer to the pane with the wheel */ E.d = mix(
        E.d,
        clamp(0.2 * zoom, 0.1, 0.95),
        cut ? 1 : 1 - Math.exp(-dt * 7),
      );
      E.a = -(0.118 + E.d) * 0.42;
      E.b = 0.01 + tk.y * 0.03;
      tmp
        .set(s * (3.3 - 0.118 - E.d), 0.52 + E.b, -9.5 + E.a)
        .applyQuaternion(S.q)
        .add(S.pos);
      c.position.copy(tmp);
      c.quaternion.copy(S.q);
      c.rotateY(-s * (Math.PI * 0.625) - look.x);
      c.rotateX(-0.09 - look.y);
    } else if (camI === 3) {
      if (cut || c.position.distanceTo(S.pos) > 1500) {
        fly
          .copy(S.pos)
          .addScaledVector(S.vel, Math.min(5.2, 900 / Math.max(S.V, 20)))
          .addScaledVector(S.R, S.gnd ? 62 : 95);
        fly.y += S.gnd ? 0 : 12;
        fly.y = Math.max(fly.y, City.top(fly.x, fly.z) + (S.gnd ? 3 : 14));
        cut = !0;
        c.position.copy(fly);
      }
      c.lookAt(S.pos);
      fov = clamp((95 / Math.max(c.position.distanceTo(S.pos), 80)) * 62, 7, 58);
      near = 4;
    } else {
      const f = tmp.copy(S.F);
      if (S.V > 40) f.lerp(cv.copy(S.vel).divideScalar(S.V), 0.55);
      f.normalize();
      cut ? cd.copy(f) : cd.lerp(f, 1 - Math.exp(-dt * 2.3)).normalize();
      if (!!K.c !== !!cc.bk) {
        cc.bk = !!K.c;
        cut = !0;
      }
      const r = (98 + S.V * 0.05 + clamp(acS * 2.1, -5, 8)) * zoom,
        ya = look.x + (K.c ? Math.PI : 0),
        e = 0.155 + look.y;
      const h = Math.atan2(cd.x, -cd.z) - ya,
        el = clamp(Math.asin(clamp(cd.y, -1, 1)) * -0.8 + e, -0.6, 1.4);
      c.position.set(
        S.pos.x - Math.sin(h) * Math.cos(el) * r,
        S.pos.y + Math.sin(el) * r + 2,
        S.pos.z + Math.cos(h) * Math.cos(el) * r,
      );
      const g = City.top(c.position.x, c.position.z) + 4;
      if (c.position.y < g) c.position.y = g;
      c.up.lerp(S.U, 0.16).normalize();
      tmp.set(S.pos.x + Math.sin(h) * 34 * Math.cos(el), S.pos.y + 5, S.pos.z - Math.cos(h) * 34 * Math.cos(el));
      /* it slides in the picture: into the turn, down when pulled, back again when it straightens */ {
        const hd = Math.atan2(S.F.x, -S.F.z);
        let hr = cc.hd === undefined || dt <= 0 ? 0 : hd - cc.hd;
        hr -= Math.round(hr / TAU) * TAU;
        cc.hd = hd;
        hr = dt > 0 ? clamp(hr / dt, -0.7, 0.7) : 0;
        if (cut || S.gnd) cc.sx = cc.sy = cc.sr = 0;
        const a = 1 - Math.exp(-dt * 1.9);
        cc.sx += ((S.gnd ? 0 : -hr * 34) - cc.sx) * a || 0;
        cc.sy += ((S.gnd ? 0 : clamp((S.g || 1) - 1, -1.5, 4) * 1.7) - cc.sy) * a || 0;
        cc.sr += ((S.gnd ? 0 : clamp(S.w.z, -1.4, 1.4) * 0.045) - cc.sr) * (1 - Math.exp(-dt * 3)) || 0;
        cv.set(Math.cos(h), 0, Math.sin(h)).multiplyScalar(cc.sx * (K.c ? -1 : 1));
        cv.y += cc.sy;
        c.position.add(cv);
        tmp.add(cv);
      }
      c.lookAt(tmp);
      if (cc.sr) c.rotateZ(-cc.sr);
      if (S.gnd || Math.abs(tk.y) > 0.01) c.position.y += tk.y * 0.9;
      /* the lower and faster, the wider and the closer it feels */ fov =
        47 + clamp((S.V - 100) * 0.05, 0, 6) + Sk.bo * 9;
      if (!look.on && (look.x || look.y) && G.t - look.t > 2.5) {
        look.x *= Math.exp(-dt * 1.6);
        look.y *= Math.exp(-dt * 1.6);
      }
    }
    /* the picture stays still in flight. Only a blow moves it: a few soft swings that die away */
    if (S.alive && mode === 'fly') sh = sh * 0.8 + S.shake * 0.12 + S.scr * 0.12;
    sq += (Math.min(sh, 1.6) - sq) * Math.min(1, dt * (sh > sq ? 14 : 5));
    /* pulled hard or flown very fast, the air drums on the airframe */
    if (S.alive && mode === 'fly' && !S.gnd && dt > 0) {
      const k =
          (0.0011 * clamp(((S.g || 1) - 2.4) / 3, 0, 1) + 0.0007 * ss(235, 340, S.V) + 0.0016 * (S.buf || 0)) *
          (0.4 + Ar.gust),
        t = G.t * 1;
      if (k > 0.00004) {
        c.rotateX((Math.sin(t * 61) + Math.sin(t * 93 + 1)) * 0.6 * k);
        c.rotateZ((Math.sin(t * 71 + 2) + Math.sin(t * 47)) * 0.5 * k);
      }
    }
    if (sq > 0.004) {
      const k = sq * sq * (S.alive ? 0.0022 : 0.0028),
        t = G.t * 15;
      c.rotateX((Math.sin(t * 1.13) + 0.5 * Math.sin(t * 1.9 + 1)) * k);
      c.rotateY((Math.sin(t * 0.97 + 2) + 0.5 * Math.sin(t * 1.7)) * k);
      c.rotateZ(Math.sin(t * 0.71) * k * 0.5);
    }
    if (Math.abs(c.near - near) > 1e-3 || Math.abs(c.fov - fov) > 0.02) {
      c.near = near;
      fov += Rd.fov;
      c.fov = cut ? fov : mix(c.fov, fov, 1 - Math.exp(-dt * 6));
      c.updateProjectionMatrix();
    }
  };
  /* ================= the director: once it has crashed, in a replay, or while paused, the camera can go anywhere ================= */
  const Dir = {
      on: !1,
      tr: !1,
      p: V3(),
      v: V3(),
      y: 0,
      x: 0,
      fov: 55,
      i: 0,
      n: 0,
      f: V3(),
      w: 0,
      rm: null,
      lx: 0,
      ly: 0,
    },
    dirOK = () => still() || S.wreck || !!rep,
    d1 = V3(),
    d2 = V3(),
    dE = new THREE.Euler();
  const aim = (o) => {
    if (S.wreck) Wr.focus(o);
    else {
      o.copy(S.pos);
      /* seen from the street or a roof the camera waits where it is going to happen */ const i = rep?.imp;
      if (i && Dir.tr && Dir.i > 1) {
        const m = Dir.i === 2 ? 48 : 120,
          l = o.distanceTo(i.pt);
        if (l > m)
          o.sub(i.pt)
            .multiplyScalar(m / l)
            .add(i.pt);
      }
    }
    o.y = Math.max(o.y, GY + 2.5);
    return o;
  };
  /* one simple way to look round: the camera turns about a point. Drag turns it, the wheel goes nearer or farther, a click chooses the point.
   f: what the point hangs on (the wreck, one of its pieces, or nothing), o: offset from it; a,e,r where it is going, A,E,R where it is, M how far it has to climb to see over roofs */
  const Orb = {
      f: 'w',
      o: V3(),
      T: V3(),
      a: 0,
      e: 0.3,
      r: 110,
      A: 0,
      E: 0.3,
      R: 110,
      M: 0,
      k: 9,
      va: 0,
      sp: 0,
      b: 0,
      q: new THREE.Quaternion(),
      n: 0,
      need: 0,
    },
    oB = V3(),
    oC = V3();
  const orbBase = (o) => (Orb.f === 'w' ? aim(o) : Orb.f ? o.copy(Orb.f.p) : o.set(0, 0, 0));
  /* the drone: one's own eye in the air. It hangs on nothing, goes through everything and stays where it is left */
  /* what was held down when it struck */
  const HK = { w: !1, t: 0, s: new Set() };
  const Dr = { on: 0, v: V3(), y: 0, p: 0, Y: 0, P: 0, w: 0 };
  const dirFree = () => {
    if (Eye.on) {
      Eye.stop();
      watch();
      camera(0);
    }
    if (Dir.on && Dr.on && !Dir.tr) return;
    const c = cam;
    Dir.fov = Dir.on ? Dir.fov : Math.min(c.fov, 60);
    Dir.p.copy(c.position);
    dE.setFromQuaternion(c.quaternion, 'YXZ');
    Dr.y = Dr.Y = dE.y;
    Dr.p = Dr.P = clamp(dE.x, -1.5, 1.5);
    Dr.v.set(0, 0, 0);
    Dr.w = 0;
    Dr.on = 1;
    Dir.on = !0;
    Dir.tr = !1;
    Dir.i = 4;
    angs();
  };
  const drone = (dt) => {
    const c = cam,
      q = Dir,
      k = (a, b) => (K[a] ? 1 : 0) - (K[b] ? 1 : 0),
      f = k('w', 's'),
      s = k('d', 'a'),
      u = (K.e || K.ArrowUp ? 1 : 0) - (K.q || K.ArrowDown ? 1 : 0),
      t = k('ArrowLeft', 'ArrowRight');
    Dr.y += t * dt * 1.5;
    const e = 1 - Math.exp(-dt * (look.on ? 38 : 16));
    Dr.Y += (Dr.y - Dr.Y) * e;
    Dr.P += (Dr.p - Dr.P) * e;
    c.quaternion.setFromEuler(dE.set(Dr.P, Dr.Y, 0, 'YXZ'));
    /* slow near things, fast in the open */
    const h = Math.max(4, q.p.y - Math.max(City.ground(q.p.x, q.p.z), 0)),
      o = S.wreck ? Wr.focus(d2) : S.pos,
      far = Math.min(h * 1.4, q.p.distanceTo(o)),
      /* inside a house, a room or the aircraft: at walking pace, so that one can look at things */
      hull = !S.wreck && S.alive && q.p.distanceTo(S.pos) < 38,
      sp = q.w || hull ? (K.Shift ? 14 : 4.5) : clamp(9 + far * 0.62, 11, 420) * (K.Shift ? 3 : 1);
    d1.set(s, 0, -f).applyQuaternion(c.quaternion);
    d1.y += u;
    if (d1.lengthSq() > 1e-6) d1.normalize().multiplyScalar(sp);
    else d1.set(0, 0, 0);
    Dr.v.lerp(d1, 1 - Math.exp(-dt * (d1.lengthSq() > 1 ? 5 : 8)));
    q.p.addScaledVector(Dr.v, dt);
    /* the wheel pushes along the line of sight */
    if (Math.abs(Dr.w) > 0.01) {
      const m = Dr.w * (1 - Math.exp(-dt * 9));
      Dr.w -= m;
      c.getWorldDirection(d1);
      q.p.addScaledVector(d1, m);
    }
    q.p.y = Math.max(q.p.y, Math.max(City.ground(q.p.x, q.p.z), 0) + 0.7);
    c.position.copy(q.p);
    c.up.set(0, 1, 0);
    q.fov = mix(q.fov, 55, 1 - Math.exp(-dt * 3));
  };
  const dirOrb = () => {
    const was = Dr.on;
    Dr.on = 0;
    if (Eye.on) {
      Eye.stop();
      watch();
      camera(0);
    }
    if (Dir.on && !Dir.tr && !was) return;
    const c = cam,
      O = Orb;
    Dir.p.copy(c.position);
    Dir.fov = Dir.on ? Dir.fov : Math.min(c.fov, 60);
    if (Dir.on && Dir.tr) O.T.copy(Dir.f);
    else if (S.wreck && cc.on) O.T.set(cc.p.x, cc.p.y + 4, cc.p.z);
    else aim(O.T);
    O.f = 'w';
    orbBase(oB);
    O.o.copy(O.T).sub(oB);
    oC.copy(c.position).sub(O.T);
    O.r = O.R = Math.max(3, oC.length());
    O.a = O.A = Math.atan2(oC.z, oC.x);
    O.e = O.E = Math.max(0.03, Math.asin(clamp(oC.y / O.R, -1, 1)));
    O.M = O.need = 0;
    O.va = O.sp = 0;
    O.k = 9;
    O.q.copy(c.quaternion);
    O.b = 1;
    Dir.on = !0;
    Dir.tr = !1;
    Dir.i = 4;
    angs();
  };
  const solid = (x, y, z) =>
    y < City.ground(x, z) || !!(City.hit(x, y, z) || (Bd.L.length && Bd.where(x, y, z)) || Br.at(x, y, z));
  /* what is under the pointer: a piece of the aircraft, a wall, the ground */
  const under = (mx, my) => {
    cam.updateMatrixWorld();
    d1.set((mx / innerWidth) * 2 - 1, 1 - (my / innerHeight) * 2, 0.5)
      .unproject(cam)
      .sub(cam.position)
      .normalize();
    const L = S.wreck ? Wr.B.filter((b) => b.on) : [];
    let t = 0,
      st = 0.5;
    while (t < 3200) {
      t += st;
      st = Math.min(7, st * 1.05);
      d2.copy(cam.position).addScaledVector(d1, t);
      for (const b of L) {
        const r = Math.max(b.x[0], b.x[1], b.x[2]);
        if (d2.distanceToSquared(b.p) < (r * 0.62 + 0.8) ** 2) return { p: d2.clone(), b, t };
      }
      if (!S.wreck && S.alive && d2.distanceTo(S.pos) < 16) return { p: d2.clone(), b: 'w', t };
      if (solid(d2.x, d2.y, d2.z) || d2.y <= 0) return { p: d2.clone(), b: null, t };
    }
    return null;
  };
  /* the wheel: nearer to what the pointer is on, or away. Right at a wall it goes on through, into the room */
  const dirIn = (dy) => {
    dirFree();
    const o = S.wreck ? Wr.focus(d2) : S.pos;
    Dr.w = clamp(Dr.w - dy * 0.0016 * clamp(Dir.p.distanceTo(o) * 0.55, 8, 900), -900, 900);
  };
  /* a click: that is what I want to see */
  const dirPick = (mx, my) => {
    dirOrb();
    const h = under(mx, my),
      O = Orb;
    if (!h) return;
    const g = $('ping');
    g.hidden = !1;
    g.style.left = mx + 'px';
    g.style.top = my + 'px';
    g.style.animation = 'none';
    void g.offsetWidth;
    g.style.animation = '';
    clearTimeout(g.t);
    g.t = setTimeout(() => (g.hidden = !0), 650);
    if (h.b) {
      O.f = h.b;
      O.o.set(0, 0, 0);
    } else {
      O.f = null;
      O.o.copy(h.p);
    }
    O.r = clamp(h.t * 0.6, 9, 260);
    O.k = 4.2;
    O.sp = 0;
    O.va = 0;
    Dir.i = 4;
    angs();
  };
  /* the angles that have a button */
  const ANG = ['cap', 'cabin', 'all', 'near', 'top', 'front', 'back', 'left', 'right', 'street', 'room', 'spin'],
    orbTo = (a, e, r) => {
      const O = Orb;
      dirOrb();
      if (a !== null) {
        O.a = O.A + Math.atan2(Math.sin(a - O.A), Math.cos(a - O.A));
      }
      O.e = e;
      O.r = r;
      O.k = 3.6;
      O.va = 0;
      O.b = Math.max(O.b, 0);
    };
  let angI = -1;
  const angle = (i) => {
    Dg.ev('镜头 ' + ANG[i]);
    const n = ANG[i],
      O = Orb;
    /* the seat and the cabin of the airliner: not when he is Zero or sits in the fighter */
    if (Fj.on && (n === 'cabin' || n === 'cap')) return void toast(L().noang, 1.8);
    if (n === 'cabin') {
      /* the last seconds again, on foot between the seats */
      if (S.wreck && !S.snap) {
        toast(L().noang, 1.8);
        return;
      }
      if (S.wreck) again2(1);
      else if (!Eye.on) Eye.start(0);
      Wk.start();
      Wk.d = 0;
      Wk.p.set(1.24, -0.62, 21 - 33);
      Wk.yaw = 0.25;
      if (game !== 'test') angs(1);
      return;
    }
    Wk.stop();
    if (n === 'cap') {
      if (S.wreck) {
        if (S.snap) again2(1);
        else toast(L().noang, 1.8);
      } else if (rep) Eye.start(0);
      else {
        Dir.on = !1;
        setCam(1);
      }
      if (game !== 'test') angs(0);
      return;
    }
    if (Eye.on) {
      Eye.stop();
      watch();
      camera(0);
    }
    if (n === 'street' || n === 'room') {
      O.sp = 0;
      const w = n === 'street' ? 2 : 1;
      let o = null;
      Rm.start();
      if (w === 1 && (S.wreck || rep) && S.snap) {
        /* from the desk it is only worth watching before it comes: the last seconds again, slowly */
        again2(3);
        Dir.on = !1;
      }
      o = S.impact || rep ? place(w) || (w === 1 ? office() : null) : null;
      if (!o) {
        toast(L().noang, 1.8);
        return;
      }
      Dir.p.copy(o);
      Dir.lx = Dir.ly = 0;
      Dir.on = Dir.tr = !0;
      Dir.i = w;
      Dir.w = w === 1 ? 1 : 0;
      Dir.rm = w === 1 ? o.clone() : null;
      cut = !0;
      angs(i);
      return;
    }
    if (n === 'spin') {
      dirOrb();
      O.sp = O.sp ? 0 : 1;
      angs(O.sp ? i : -1);
      return;
    }
    dirOrb();
    const v = S.wreck && S.impact ? S.impact.vel : S.F,
      h = Math.atan2(v.z, v.x);
    O.f = 'w';
    O.o.set(0, 0, 0);
    O.sp = 0;
    const big = S.wreck ? 1 : 0.8;
    if (n === 'all') orbTo(null, 0.5, 250 * big);
    else if (n === 'near') orbTo(null, 0.22, 40);
    else if (n === 'top') orbTo(null, 1.5, 190 * big);
    else
      orbTo(
        h + { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 }[n],
        0.2,
        (n === 'left' || n === 'right' ? 95 : 88) * big,
      );
    angs(i);
  };
  const angs = (i = -1) => {
    angI = i;
    const A = $('ang').children;
    for (let k = 0; k < A.length; k++) A[k].setAttribute('aria-pressed', k === i);
  };
  const dirCam = (dt) => {
    const c = cam,
      q = Dir;
    if (q.tr) {
      aim(d1);
      if (cut) q.f.copy(d1);
      else q.f.lerp(d1, 1 - Math.exp(-dt * (S.wreck ? 3.4 : 7)));
      c.position.copy(q.p);
      const D2 = q.p.distanceTo(q.f);
      if (q.i === 2) {
        const a = G.t * 1.3;
        c.position.y += Math.sin(a * 1.7) * 0.02;
        q.f.y += Math.sin(a) * 0.0006 * D2;
      }
      c.up.set(0, 1, 0);
      c.lookAt(q.f);
      if (q.i === 1) Rm.cam(c);
      if (!look.on && G.now - (look.tt || 0) > 2200) {
        q.lx *= Math.exp(-dt * 2.2);
        q.ly *= Math.exp(-dt * 2.2);
      }
      if (q.lx || q.ly) {
        dE.setFromQuaternion(c.quaternion, 'YXZ');
        dE.y += q.lx;
        dE.x = clamp(dE.x + q.ly, -1.5, 1.5);
        c.quaternion.setFromEuler(dE);
      }
      const fv = q.i === 1 ? (Fy.on ? 80 : 68) : clamp((2 * Math.atan(46 / D2)) / DEG, 16, 70);
      q.fov = cut ? fv : mix(q.fov, fv, 1 - Math.exp(-dt * 2.5));
    } else if (Dr.on) drone(dt);
    else {
      const O = Orb,
        x = (K.d ? 1 : 0) - (K.a ? 1 : 0),
        z = (K.w ? 1 : 0) - (K.s ? 1 : 0),
        y = (K.e ? 1 : 0) - (K.q ? 1 : 0);
      if (x) O.a -= x * dt * 1.5;
      if (y) O.e = clamp(O.e + y * dt * 0.9, 0.03, 1.5);
      if (z) O.r = clamp(O.r * Math.exp(-z * dt * 1.3), 3, 1800);
      if (x || y || z) O.k = 9;
      if (O.sp) O.a += dt * 0.24;
      /* the wreck itself comes to the middle of the picture */ if (O.f === 'w' && !mfly.on)
        O.o.multiplyScalar(Math.exp(-dt * 1.6));
      orbBase(oB).add(O.o);
      const g0 = Math.max(City.ground(oB.x, oB.z), 0) + 0.4;
      if (oB.y < g0) {
        O.o.y += g0 - oB.y;
        oB.y = g0;
      }
      const kt = 1 - Math.exp(-dt * O.k),
        kd = 1 - Math.exp(-dt * (look.on ? 34 : O.k));
      O.T.lerp(oB, kt);
      O.A += (O.a - O.A) * kd;
      O.E += (O.e - O.E) * kd;
      O.R *= Math.pow(O.r / O.R, 1 - Math.exp(-dt * O.k));
      const e = clamp(O.E, -1.5, 1.53);
      q.p.set(
        O.T.x + Math.cos(O.A) * Math.cos(e) * O.R,
        O.T.y + Math.sin(e) * O.R,
        O.T.z + Math.sin(O.A) * Math.cos(e) * O.R,
      );
      /* houses stay whole. Where one stands in the way the camera climbs over it, gently, and comes down again behind it.
         Close up (one looks into a room) it goes where it is led */
      {
        let need = 0;
        if (O.R > 38) {
          for (let k = 7; k <= 20; k++) {
            const t = k / 20,
              x = mix(O.T.x, q.p.x, t),
              z = mix(O.T.z, q.p.z, t),
              h = City.top(x, z);
            if (h > GY + 1) need = Math.max(need, (h + 5 - mix(O.T.y, q.p.y, t)) / t);
          }
          for (const [x, z] of [
            [7, 0],
            [-7, 0],
            [0, 7],
            [0, -7],
          ])
            need = Math.max(need, City.top(q.p.x + x, q.p.z + z) + 4 - q.p.y);
          need = clamp(need, 0, O.R * 1.3 + 30);
        }
        O.need = need;
        O.M = cut ? need : mix(O.M, need, 1 - Math.exp(-dt * (need > O.M ? 2.6 : 0.7)));
        q.p.y += O.M;
      }
      const g = Math.max(City.ground(q.p.x, q.p.z), 0) + 0.8;
      if (q.p.y < g) q.p.y = g;
      c.position.copy(q.p);
      c.up.set(0, 1, 0);
      if (e > 1.45) {
        /* straight down: keep the picture upright along the way it was turned */ c.up.set(
          -Math.cos(O.A),
          0,
          -Math.sin(O.A),
        );
      }
      c.lookAt(O.T);
      q.fov = mix(q.fov, 50, 1 - Math.exp(-dt * 3));
      if (O.b > 0) {
        O.b = Math.max(0, O.b - dt * 3);
        const w = O.b * O.b * (3 - 2 * O.b);
        c.quaternion.slerp(O.q, w);
      }
    }
    /* a camera inside a building: make the rooms around it real */ if (
      (q.tr || (Dr.on ? Dr.v.lengthSq() < 3600 : Orb.R < 34)) &&
      ((q.k = (q.k || 0) + 1) % 8 === 0 || cut)
    ) {
      const h = City.hit(q.p.x, q.p.y, q.p.z),
        w = Bd.L.length ? Bd.where(q.p.x, q.p.y, q.p.z) : null;
      q.w = h || w ? 1 : 0;
      const b = h?.b?.[7] && h.b[7] !== City.px ? { r: h.b[7], k: h.b[8] } : w ? { r: w.B.r, k: w.B.k } : null;
      if (b && (!q.rm || q.rm.distanceTo(q.p) > 4.5)) {
        Bd.stage(b, q.p, 13);
        q.rm = (q.rm || V3()).copy(q.p);
      }
      if (!b) q.rm = null;
    }
    c.near = q.w ? 0.3 : !q.tr && !Dr.on && Orb.R < 14 ? 0.4 : Dr.on ? 0.5 : 1;
    c.fov = q.fov;
    c.updateProjectionMatrix();
  };
  /* the building it hit, kept from one run to the next */
  const target = () => {
    const i = S.impact || rep?.imp;
    if (!i) return null;
    if (i.b) return i.b;
    let b = null,
      bd = 26;
    for (const B of Bd.L) {
      if (B.st > 5.6 || B.h < 6) continue;
      const dx = i.pt.x - B.x,
        dz = i.pt.z - B.z,
        u = Math.max(0, Math.abs(B.c * dx + B.s * dz) - B.w / 2),
        v = Math.max(0, Math.abs(-B.s * dx + B.c * dz) - B.d / 2),
        y = Math.max(0, i.pt.y - B.y0 - B.h, B.y0 - i.pt.y),
        d = Math.hypot(u, v, y);
      if (d < bd) {
        bd = d;
        b = B;
      }
    }
    if (b) i.b = { r: b.r, k: b.k, x: b.x, z: b.z, w: b.w, d: b.d, h: b.h, c: b.c, s: b.s, y0: b.y0, fh: b.fh };
    return i.b;
  };
  const clearTo = (a, b, m = 10) => {
    const l = a.distanceTo(b);
    for (let t = 2; t < l - m; t += 3.5) {
      d2.copy(a).lerp(b, t / l);
      if (solid(d2.x, d2.y, d2.z)) return !1;
    }
    return !0;
  };
  /* the rooms of a building made ready round a desk a few steps behind the window at g; x, z: the way in */
  const desk = (b, g, x, z) => {
    const o = V3(),
      E = V3();
    let B = null;
    for (const d of [6.5, 5, 8.5, 4, 11])
      for (const q of [2.6, -2.6, 0]) {
        o.set(g.x + x * d - z * q, g.y, g.z + z * d + x * q);
        if (!B && !City.hit(o.x, o.y, o.z)) continue;
        if (!B) B = Bd.smash([0, 0, 0, 0, 0, 0, 0, b[7], b[8]], o.clone());
        if (!B) return null;
        /* the tier of it that has this floor */
        if (B.grp && !(g.y >= B.y0 && g.y < B.y0 + B.h))
          B = B.grp.find((t) => t.left && g.y >= t.y0 && g.y < t.y0 + t.h) || B;
        o.y = B.y0 + clamp(Math.floor((g.y - B.y0) / B.fh), 0, Math.max(0, Math.round(B.h / B.fh) - 1)) * B.fh + 1.72;
        E.set(g.x - x * 9, o.y + 0.8, g.z - z * 9);
        if (Bd.where(o.x, o.y, o.z) && Bd.stage({ r: B.r, k: B.k }, o, 21, E)) return o;
      }
    return null;
  };
  /* when the thing it hits has no rooms of its own: a window across the street, at the same height, that looks at it */
  const office = () => {
    const im = S.impact || rep?.imp;
    if (!im) return null;
    const p = im.pt;
    for (const y of [p.y, p.y * 0.75, p.y * 0.5, 30, 14]) {
      if (y < GY + 5) continue;
      let best = null,
        bs = 1e9;
      for (let n = 0; n < 48; n++) {
        const A = (n / 48) * TAU,
          x = Math.cos(A),
          z = Math.sin(A);
        for (let r = 34; r < 420; r += 4) {
          const h = City.hit(p.x + x * r, y, p.z + z * r);
          if (!h || h.b[7] === City.px) continue;
          if (r > 42 && h.b[4] > y + 4 && r < bs) {
            bs = r;
            best = [x, z, r, h];
          }
          break;
        }
      }
      if (!best) continue;
      const o = desk(best[3].b, V3(p.x + best[0] * best[2], y, p.z + best[1] * best[2]), best[0], best[1]);
      if (o) return o;
    }
    return null;
  };
  const place = (i) => {
    const im = S.impact || rep?.imp,
      p = S.wreck && i > 1 ? Wr.focus(V3()) : im ? im.pt : S.pos,
      o = V3();
    if (i === 1) {
      /* a desk by the window it comes through */
      const v = rep && !S.wreck ? S.vel : im.vel || S.F,
        l = Math.hypot(v.x, v.z) || 1,
        fx = v.x / l,
        fz = v.z / l;
      if (S.wreck) return null;
      const cy = im.cy ?? p.y;
      for (const y of [cy - 1, cy + 3, cy - 5, p.y, p.y - 5, p.y - 11, p.y + 6, p.y - 20])
        for (const q of [0, 6, -6, 13, -13, 22, -22]) {
          if (y < GY + 1) continue;
          for (let d = -45; d < 70; d += 1.5) {
            const x = p.x + fx * d - fz * q,
              z = p.z + fz * d + fx * q,
              h = City.hit(x, y, z);
            if (!h || !h.b[7] || h.b[7] === City.px) continue;
            /* near the end of the way: nothing it flew past, nothing it only touched */
            const e = desk(h.b, o.set(x, y, z), fx, fz);
            if (e) return e;
            break;
          }
        }
      return null;
    }
    if (i === 2) {
      /* the nearest open spot on the ground with a clear line of sight; in narrow streets a first-floor window has to do */ let b =
          null,
        bs = 1e9;
      const g = V3(p.x, Math.max(p.y, GY + 4), p.z),
        v = im?.vel || S.vel,
        vh = Math.atan2(v.z, v.x);
      for (let n = 0; n < 900 && bs > 14; n++) {
        const A = n * 2.39996,
          r = 42 + Math.sqrt(n / 900) * 290,
          x = p.x + Math.cos(A) * r,
          z = p.z + Math.sin(A) * r;
        if (City.ground(x, z) < 1 || City.top(x, z) > GY + 0.6 || (Bd.L.length && Bd.where(x, GY + 1.6, z))) continue;
        for (const y of [1.66, 5.2, 9]) {
          o.set(x, GY + y, z);
          let q = 0;
          const l = o.distanceTo(g);
          for (let t = 2; t < l - 12; t += 4.5) {
            d2.copy(o).lerp(g, t / l);
            if (solid(d2.x, d2.y, d2.z)) q++;
          }
          const s =
            q * 30 + (y > 2 ? 18 + y : 0) + Math.abs(r - 75) * 0.09 + (Math.abs(Math.sin(A - vh)) < 0.35 ? 7 : 0);
          if (s < bs) {
            bs = s;
            b = o.clone();
          }
          if (!q) break;
        }
      }
      return bs < 46 ? b : null;
    }
    if (i === 3) {
      let b = null,
        bs = 1e9;
      for (const r of [60, 85, 115, 150, 190])
        for (let a = 0; a < 20; a++) {
          const A = (a / 20) * TAU,
            x = p.x + Math.cos(A) * r,
            z = p.z + Math.sin(A) * r,
            y = City.top(x, z);
          if (y < GY + 9 || y > p.y + 90) continue;
          o.set(x, y + 1.9, z);
          const s =
            (clearTo(o, p) ? 0 : 120) + Math.abs(y - p.y - 14) * 0.5 + Math.abs(r - 110) * 0.2 + Math.random() * 9;
          if (s < bs) {
            bs = s;
            b = o.clone();
          }
        }
      return b;
    }
    return null;
  };
  /* 0 circling, 1 in the building, 2 on the pavement, 3 on a roof, 4 by hand */
  const view = (i) => {
    for (let n = 0; n < 5; n++, i = (i + 1) % 5) {
      if (i === 0) {
        Dir.on = !1;
        Dir.i = 0;
        cut = !0;
        if (!rep && !S.wreck) {
        }
        break;
      }
      if (i === 4) {
        dirFree();
        break;
      }
      if (!S.impact && !rep && i < 4) continue;
      if (i === 1) Rm.start();
      const o = place(i);
      if (!o) continue;
      Dir.p.copy(o);
      Dir.lx = Dir.ly = 0;
      Dir.on = Dir.tr = !0;
      Dir.i = i;
      Dir.w = i === 1 ? 1 : 0;
      Dir.rm = i === 1 ? o.clone() : null;
      cut = !0;
      break;
    }
    toast(L().views[Dir.i], 1.4);
  };
  /* a picture of what is on the screen, without the panels */
  let shU = null;
  const shot = () => {
    render(0);
    R.domElement.toBlob(async (b) => {
      if (!b) return;
      if (shU) URL.revokeObjectURL(shU);
      shU = URL.createObjectURL(b);
      const x = $('shot');
      x.hidden = !1;
      x.querySelector('img').src = shU;
      x.querySelector('span').textContent = L().shot;
      clearTimeout(shot.t);
      shot.t = setTimeout(() => (x.hidden = !0), 9000);
      Snd.click();
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]);
        x.querySelector('span').textContent = L().shotC;
      } catch {}
    }, 'image/png');
  };
  /* what it cost */
  const TL = { t: 0, vol: 0 };
  const cost = () => {
    const i = S.impact;
    let n = 0,
      vol = 0;
    const gs = new Set();
    for (const B of Bd.L) {
      if (gs.has(B.grp)) continue;
      gs.add(B.grp);
      let a = 0,
        l = 0;
      for (const T of B.grp) {
        const v = T.w * T.d * T.h;
        a += v;
        l += v * (1 - T.left / Math.max(1, T.n0));
      }
      vol += l;
      if (l > a * 0.22) n++;
    }
    let far = 0;
    for (const k in Sh.k) {
      if (k === 'paper' || k === 'cloth' || k === 'curt' || k === 'glass') continue;
      for (const b of Sh.k[k].L) {
        if (b.s <= 0 || b.z0 === 3) continue;
        const d = (b.x - i.pt.x) ** 2 + (b.z - i.pt.z) ** 2;
        if (d > far) far = d;
      }
    }
    far = Math.sqrt(far);
    for (const b of Wr.B) if (b.on) far = Math.max(far, Math.hypot(b.p.x - i.pt.x, b.p.z - i.pt.z));
    far = Math.min(far, 4000);
    Wr.focus(d1);
    const sl = Math.hypot(d1.x - i.pt.x, d1.z - i.pt.z),
      cars = Cars.D.filter((c) => c.wk || c.cr[0] + c.cr[1] + c.cr[2] + Math.abs(c.cr[3]) > 0.5).length;
    let st = 0;
    for (const b of St.B) if (b.s.kind !== 'train') st += Math.min(3, b.m * 2.4e-5);
    const sp = St.D.reduce((a, w) => a + w.n, 0);
    return { n, cars, far, sl, loss: 290 + vol * 0.0011 + cars * 0.03 + st + sp * 1.6 };
  };
  /* what the fighter has destroyed so far, in dollars: houses by the volume that is gone, landmarks and aircraft by their pieces, cars, bridges and ships */
  G.bill = () => {
    let u = Bd.past * 0.0011,
      n = 0;
    for (const T of Bd.L) u += T.w * T.d * T.h * (1 - T.left / Math.max(1, T.n0)) * 0.0011;
    for (const c of Cars.D) if (c.wk || c.cr[0] + c.cr[1] + c.cr[2] + Math.abs(c.cr[3]) > 0.5) u += 0.03;
    for (const b of St.B) if (b.s.kind !== 'train') u += Math.min(3, b.m * 2.4e-5);
    for (const w of St.D) u += w.n * 1.6;
    for (const o of Br.L) if (o.hit || o.ext || o.air) for (let i = 0; i < o.st.length; i++) if (o.st[i]) n++;
    return u * 666667 + n * 60000;
  };
  /* counted in hundreds of millions of yen inside, shown in dollars */ const usd = (v) =>
    '$' + (Math.round(v * 666.667) * 1000).toLocaleString('en-US');
  const score = () => {
    if (game === 'test') return Ct.rows();
    const t = L(),
      i = S.impact,
      c = cost(),
      cm = (n) => Math.round(n).toLocaleString(),
      bs = +G.load('tk-loss', 0) || 0,
      bf = +G.load('tk-far', 0) || 0;
    TL.b ??= 0;
    const hi = c.loss > bs + 1,
      hf = c.far > bf + 5;
    return [
      [t.r.v, Math.round(i.v * 3.6) + t.r.kmh],
      [t.r.g, i.g + ' G'],
      [t.r.bl, c.n],
      [t.r.cr, c.cars],
      [t.r.folk, Str.count()],
      [t.r.sl, cm(c.sl) + t.r.m],
      [t.r.far, cm(c.far) + t.r.m + (hf && bf ? ' · ' + t.nw : '')],
      ...(Sk.fin || []),
      [t.r.loss, usd(c.loss) + (hi && bs ? ' · ' + t.nw : '')],
    ].map((r, k) => ((TL.c = c), r));
  };
  const tally = (dt) => {
    TL.t -= dt;
    if (TL.t > 0 || !S.impact) return;
    TL.t = 0.4;
    const r = score(),
      d = $('rows').children;
    if (d.length !== r.length) return;
    r.forEach((q, k) => {
      const b = d[k].lastChild,
        s = String(q[1]);
      if (b.textContent !== s) b.textContent = s;
      b.classList.toggle('nw', s.includes(L().nw));
    });
    /* the record is written once things have come to rest */ if (crashT > 9) {
      TL.done ??= null;
      if (TL.done !== S.impact) {
        TL.done = S.impact;
        TL.w = G.t;
      }
      if (crashT > 14 && TL.sv !== S.impact) {
        TL.sv = S.impact;
        if (TL.c.loss > (+G.load('tk-loss', 0) || 0)) G.save('tk-loss', Math.round(TL.c.loss));
        if (TL.c.far > (+G.load('tk-far', 0) || 0)) G.save('tk-far', Math.round(TL.c.far));
      }
    }
  };
  /* ================= input ================= */
  const K = {};
  const NP = { Numpad8: 'n8', Numpad5: 'n5', Numpad4: 'n4', Numpad6: 'n6', Numpad2: 'n5' },
    rawKey = (e) => NP[e.code] || (/^Numpad/.test(e.code) ? '' : e.key.length === 1 ? e.key.toLowerCase() : e.key),
    keyOf = (e) => {
      const k = rawKey(e);
      return Fj.on && !Fj.hero && mode === 'fly' && !still() && !S.wreck ? fkOf(k) : k;
    };
  /* the keys of the fighter: every action keeps its own name inside, FK says which key stands for it */
  const FA = [
      [' ', '机炮', 'Gun'],
      ['e', '导弹', 'Missile'],
      ['x', '炸弹', 'Bomb'],
      ['n', '核弹', 'Nuclear bomb'],
      ['f', '热焰弹', 'Flares'],
      ['q', '换目标', 'Next target'],
      ['v', '切换视角', 'View'],
      ['w', '加油门', 'Throttle up'],
      ['s', '减油门', 'Throttle down'],
      ['Shift', '加力', 'Afterburner'],
      ['b', '减速', 'Air brake'],
      ['ArrowDown', '抬头', 'Nose up'],
      ['ArrowUp', '低头', 'Nose down'],
      ['ArrowLeft', '左翻滚', 'Roll left'],
      ['ArrowRight', '右翻滚', 'Roll right'],
      ['a', '左转', 'Yaw left'],
      ['d', '右转', 'Yaw right'],
      ['c', '向后看', 'Look back'],
      ['t', '慢动作', 'Slow motion'],
    ],
    FK = {};
  /* 24.56: B is the big one, the air brake went to N */
  const fkStd = () => {
    for (const [c] of FA) FK[c] = c;
    FK.n = 'b';
    FK.b = 'n';
  };
  fkStd();
  try {
    const o = JSON.parse(G.load('tk-fk', '{}') || '{}');
    for (const [c] of FA) if (typeof o[c] === 'string' && o[c]) FK[c] = o[c];
    if (!o.n) (FK.n = 'b'), FK.b === 'b' && (FK.b = 'n');
  } catch {}
  const fkOf = (k) => {
    for (const [c] of FA) if (FK[c] === k) return c;
    /* a key whose action has moved elsewhere does nothing any more */
    return k in FK ? '' : k;
  };
  let fkW = null;
  const fkName = (k) => ({ ' ': lang === 'zh' ? '空格' : 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', n8: 'Num 8', n5: 'Num 5', n4: 'Num 4', n6: 'Num 6' })[k] || (k.length === 1 ? k.toUpperCase() : k);
  const fkBox = [];
  const fkDraw = () => {
    const zh = lang === 'zh';
    for (const [b, d] of fkBox) {
      b.textContent = zh ? '战斗机键位' : 'Fighter keys';
      if (d.hidden) continue;
      const mk = (t, f) => {
        const q = document.createElement('button');
        q.type = 'button';
        q.textContent = t;
        q.style.cssText = 'min-height:34px;min-width:84px;padding:0 12px;border-radius:8px;background:#ffffff1c;font-size:14px';
        q.onclick = f;
        return q;
      };
      const g = document.createElement('div');
      g.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:6px 22px';
      for (const [c, z, e] of FA) {
        const r = document.createElement('div');
        r.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:14px';
        const n = document.createElement('span');
        n.textContent = zh ? z : e;
        const q = mk(fkW === c ? (zh ? '按新键…' : 'Press a key') : fkName(FK[c]), () => {
          fkW = fkW === c ? null : c;
          q.blur();
          fkDraw();
        });
        if (fkW === c) q.style.background = 'var(--red)';
        r.append(n, q);
        g.append(r);
      }
      const z = mk(zh ? '恢复默认' : 'Reset', () => {
        fkW = null;
        fkStd();
        G.save('tk-fk', '{}');
        fkDraw();
      });
      z.style.marginTop = '12px';
      d.replaceChildren(g, z);
    }
  };
  for (const [at, box] of [['oGx', 'gx'], ['escGx', 'gx2']]) {
    const o = $(at),
      p = $(box);
    if (!o || !p) continue;
    const b = o.cloneNode(false),
      d = document.createElement('div');
    b.removeAttribute('id');
    d.hidden = !0;
    d.style.cssText = 'padding:14px 18px 16px;margin:6px 0 10px;border-radius:12px;background:#0a1218d8;text-align:start';
    b.onclick = () => {
      d.hidden = !d.hidden;
      fkW = null;
      fkDraw();
      if (!d.hidden) d.scrollIntoView({ block: 'nearest' });
    };
    o.after(b);
    p.after(d);
    fkBox.push([b, d]);
  }
  fkWords = fkDraw;
  fkDraw();
  addEventListener(
    'keydown',
    (e) => {
      if (!fkW) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const k = rawKey(e);
      if (e.key !== 'Escape') {
        /* these belong to the whole game */
        if (!k || 'pzrhm-='.includes(k) || /^(Tab|Enter|Meta|Alt|Control|F\d+|Dead|Process|Unidentified)$/.test(k)) return;
        const was = FA.find(([c]) => FK[c] === k);
        if (was) FK[was[0]] = FK[fkW];
        FK[fkW] = k;
        G.save('tk-fk', JSON.stringify(FK));
      }
      fkW = null;
      fkDraw();
    },
    !0,
  );
  /* Esc never throws anyone out: everything stops, and it asks first */
  let escOn = !1,
    escFr = !1;
  const escAsk = (v) => {
    if (v === escOn) return;
    escOn = v;
    $('esc').hidden = !v;
    if (v) {
      escFr = !still();
      if (escFr) freeze(!0);
      for (const q in K) K[q] = !1;
      $('escGo').focus({ preventScroll: !0 });
    } else {
      document.activeElement?.blur();
      if (escFr && froze) freeze(!1);
      escFr = !1;
    }
  };
  $('escGo').onclick = () => {
    escAsk(!1);
    if (Fj.on && Fj.hero) Hr.lock(1);
  };
  $('escRe').onclick = () => {
    escFr = !1;
    escAsk(!1);
    begin(game);
  };
  $('escQ').onclick = () => {
    escFr = !1;
    escAsk(!1);
    Snd.mute();
    toMenu();
  };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = keyOf(e);
    if (!k) return;
    if (escOn) {
      const b = [$('escGo'), $('escRe'), $('escQ')],
        i = b.indexOf(document.activeElement);
      if (k === 'Escape' && !e.repeat) escAsk(!1);
      else if (k.startsWith('Arrow')) b[(i + (k === 'ArrowLeft' || k === 'ArrowUp' ? 2 : 1) + 3) % 3].focus();
      else if (k === 'Enter' || k === 'Tab' || k === ' ') return;
      e.preventDefault();
      return;
    }
    if (k === 'Escape' && mode !== 'menu' && mode !== 'load') {
      e.preventDefault();
      if (!e.repeat) escAsk(!0);
      return;
    }
    if (mode === 'fly' && (k.startsWith('Arrow') || k === ' ' || k === 'Tab' || (k[0] === 'n' && k.length === 2)))
      e.preventDefault();
    if (game === 'test' && !froze && (mode === 'fly' || mode === 'over') && (k !== 'c' || !Dir.on || !Dir.tr)) {
      if (k === 'c' && !e.repeat) {
        Dir.on = !1;
        Dir.i = 0;
        Ct.jump = 1;
      }
      if (Ct.key(k, e)) return;
    }
    if (k === 'Enter' && step === 'gate' && mode === 'fly' && Rd.on) {
      e.preventDefault();
      Rd.skip();
      return;
    }
    if (k === 'k' && !e.repeat && mode !== 'menu' && mode !== 'load') {
      shot();
      return;
    }
    if (dirOK() && mode !== 'menu') {
      if (Eye.on && k === 'e') {
        if (!e.repeat) walk();
        return;
      }
      if (
        ('wasdqe'.includes(k) && k.length === 1) ||
        (k.startsWith('Arrow') && !Eye.on && !Wk.on && (game !== 'test' || Dir.on))
      ) {
        e.preventDefault();
        if (Wk.on) {
          K[k] = !0;
          return;
        }
        /* still held from flying, or a reflex in the moment of the crash: that was meant for the aircraft. The picture stays with it until a key is pressed anew */
        if (S.wreck && !rep && !(Dir.on && Dr.on) && (HK.s.has(k) ? e.repeat : performance.now() - HK.t < 900)) {
          HK.s.add(k);
          return;
        }
        HK.s.delete(k);
        K[k] = !0;
        dirFree();
        return;
      }
      if (k === 'Shift') {
        K.Shift = !0;
        return;
      }
      if (k === 'c' && !e.repeat) {
        angle((angI + 1) % 11);
        return;
      }
      if (game !== 'test' && k.length === 1 && k >= '0' && k <= '9' && !e.repeat) {
        angle(k === '0' ? 9 : +k - 1);
        return;
      }
      if (k === 'h' && !e.repeat) {
        hide = !hide;
        show();
        return;
      }
      if (k === 'v' && !e.repeat && game !== 'test') {
        angle(Eye.on ? 2 : 0);
        return;
      }
    }
    if (k === '-' || k === '_' || k === '=' || k === '+') {
      e.preventDefault();
      volKey(k === '-' || k === '_' ? -0.05 : 0.05);
      return;
    }
    if (
      mode !== 'menu' &&
      mode !== 'load' &&
      !e.repeat &&
      (k === 'p' || (k === ' ' && (still() || (!Fj.on && (S.wreck || rep || !S.gnd)))))
    ) {
      e.preventDefault();
      stopGo();
      return;
    }
    if (still()) return;
    if (mode === 'over' || cardUp) {
      if (k === 'r') begin(game);
      if (k === 't') setSlow((Math.max(0, slow) + 1) % 4);
      return;
    }
    if (mode !== 'fly') return;
    K[k] = !0;
    if (e.repeat) return;
    if (Fj.on) {
      if (k === 'f' && !Fj.hero) Fj.flare();
      else if (k === 'v' && !Fj.hero) {
        Fj.view = Fj.view === 1 ? 0 : 1; /* chase and seat, nothing else */
        look.x = look.y = 0;
        cut = !0;
      } else if (k === 'r' && !Fj.hero) begin(game); /* as Zero, R sits between his skills: starting anew is in the Esc menu */
      else if (k === 't') setSlow((Math.max(0, slow) + 1) % 4);
      else if (k === 'l') nextSky();
      else if (k === 'h') {
        hide = !hide;
        show();
      } else if (k === 'm') {
        Snd.set(!Snd.on);
        words();
        volUI();
      }
      return;
    }
    if (!S.alive) {
      if (k === 'r') begin(game);
      if (k === 't') setSlow((Math.max(0, slow) + 1) % 4);
      if (k === 'h') {
        hide = !hide;
        show();
      }
      return;
    }
    const f = [0, 0.17, 0.33, 0.67, 1];
    if (k === 'f') Ic.flare();
    else if (k === 'u') Ic.call();
    else if (k === 'j') {
      let i = f.findIndex((q) => Math.abs(q - S.flapSet) < 0.02);
      i = (i + 1) % 5;
      S.flapSet = f[i];
      manual = G.t + 40;
      toast(L().flaps + ' ' + [0, 5, 10, 20, 30][i]);
      Snd.click();
    } else if (k === 'g' && !Fj.hero) {
      if (!S.gnd) {
        manual = G.t + 40;
        S.gearSet = S.gearSet > 0.5 ? 0 : 1;
        toast(S.gearSet ? L().gdn : L().gup);
        Snd.click();
      }
    } else if (k === 'b') {
      S.spdSet = S.spdSet > 0.5 ? 0 : 1;
      toast(L().sb + ' ' + (S.spdSet ? L().on : L().off));
      Snd.click();
    } else if (k === 'x') ext();
    else if (k === 't') setSlow((Math.max(0, slow) + 1) % 4);
    else if (k === 'c') {
      if (!S.gta) setCam((camI + 1) % 4);
    } else if (k === 'e' && game !== 'test') walk();
    else if (k === 'v') setCam(camI === 1 ? 0 : 1);
    else if (k.length === 1 && '1234'.includes(k)) setCam(+k - 1);
    else if (k === 'l') nextSky();
    else if (k === 'h') {
      hide = !hide;
      show();
    } else if (k === 'i') {
      insOn = !insOn;
      G.save('tk-inst', insOn ? 1 : 0);
    } else if (k === 'r') begin(game);
    else if (k === 'n') {
      Atc.set(!Atc.on);
      words();
      toast($('oAtc').textContent, 1.4);
    } else if (k === 'm') {
      Snd.set(!Snd.on);
      words();
      volUI();
    }
  });
  addEventListener('keyup', (e) => {
    K[rawKey(e)] = K[keyOf(e)] = K[fkOf(rawKey(e))] = !1;
  });
  const drop = () => {
    for (const k in K) K[k] = !1;
  };
  /* looking away, to another window or to the chat, stops it */ const away = () => {
    drop();
    if (ready && !still() && (mode === 'fly' || mode === 'over') && !(mode === 'over' && !S.wreck && !rep)) stopGo();
  };
  addEventListener('blur', away);
  /* Esc lets the mouse go and the page never hears of the key: so the menu opens when the mouse is free */
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement) return;
    if (Hr.let) return void (Hr.let = 0);
    if (Fj.on && Fj.hero && mode === 'fly' && !still()) escAsk(!0);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) away();
  });
  const setCam = (i) => {
    Wk.stop();
    if (i === 2 && camI === 2) {
      look.side = -(look.side || -1);
      return;
    }
    camI = i;
    cut = !0;
    look.x = look.y = 0;
    toast(L().cams[i], 1.2);
  };
  /* up from the seat, and back */
  const walk = () => {
    if (Wk.on) {
      Wk.stop();
      cut = !0;
      if (!Eye.on) setCam(1);
      return;
    }
    if (S.gnd && S.V > 3) {
      toast(lang === 'zh' ? '滑跑时不能离开座位' : 'Stay seated while it rolls', 1.8);
      return;
    }
    if (!Eye.on) {
      Dir.on = !1;
      setCam(1);
    }
    cut = !0;
    Wk.lang = () => lang;
    Wk.say = toast;
    Wk.start();
  };
  const zero3 = V3();
  const nextSky = () => {
    skyI = (skyI + 1) % 8;
    G.save('tk-sky', skyI);
    G.setSky(skyN(skyI));
    Wd.sky(skyN(skyI));
    Fx.bakeShadow();
    Fx.envStep(S.pos, !0);
    cut = !0;
    words();
    if (mode === 'fly') toast(L().skies[skyI], 1.4);
  };
  let noPad = !1,
    kT = 0,
    manual = 0;
  /* the aircraft looks after its own flaps and gear unless the pilot takes over */
  const autoCfg = () => {
    if (!S.assist || S.real || G.t < manual) return;
    const v = S.V;
    if (S.gnd) {
      if (!S.down) S.flapSet = 0.33;
      return;
    }
    const up = S.vel.y,
      low = D.ra < 520 && v < 104;
    let f = v > 106 ? 0 : v > 99 ? 0.17 : v > 91 ? 0.33 : v > 83 ? 0.67 : 1;
    if (!S.down && step !== 'app' && step !== 'final' && step !== 'flare' && f > 0.33 && up > -1) f = 0.33;
    const cur = S.flapSet;
    if (
      (f < cur &&
        v >
          [
            [1, 88],
            [0.67, 96],
            [0.33, 102],
            [0.17, 109],
          ].find((q) => q[0] <= cur + 0.01)[1]) ||
      f > cur
    )
      S.flapSet = f;
    if (D.ra > 18 && up > 1.5 && S.gearSet > 0.5 && !(low && up < 0)) {
      S.gearSet = 0;
    } else if (D.ra < 430 && v < 96 && up < -0.6 && S.flapSet >= 0.33 && S.gearSet < 0.5) S.gearSet = 1;
  };
  const pad = {};
  const controls = (dt) => {
    const q = (k, v, r) => (S[k] += clamp(v - S[k], -dt * r, dt * r));
    let x = (K.ArrowRight || K.n6 ? 1 : 0) - (K.ArrowLeft || K.n4 ? 1 : 0),
      y = (K.ArrowDown || K.n5 ? 1 : 0) - (K.ArrowUp || K.n8 ? 1 : 0),
      r = (K.d ? 1 : 0) - (K.a ? 1 : 0),
      t = (K.w ? 1 : 0) - (K.s ? 1 : 0),
      an = !1;
    if (Wk.on) {
      /* nobody at the controls: level, at the same height */
      x = y = r = t = 0;
      S.gHold = clamp((Wk.y0 - S.pos.y) * 0.0016, -0.08, 0.08);
    }
    let gp = null;
    if (!noPad)
      try {
        gp = [...(navigator.getGamepads?.() || [])].find((g) => g);
      } catch {
        noPad = !0;
      }
    let bk = K[' '] ? 1 : 0;
    if (mfly.on) {
      x = clamp(x + mfly.x, -1, 1);
      y = clamp(y + mfly.y, -1, 1);
      an = !0;
    }
    if (gp) {
      const dz = (v) => (Math.abs(v) < 0.12 ? 0 : v);
      const a = gp.axes;
      if (dz(a[0]) || dz(a[1])) {
        x = dz(a[0]);
        y = dz(a[1]);
        an = !0;
      }
      if (dz(a[2])) r = a[2];
      t += (gp.buttons[7]?.value || 0) - (gp.buttons[6]?.value || 0);
      if (gp.buttons[0]?.pressed) bk = 1;
      const B = (i, k) => {
        const p = gp.buttons[i]?.pressed;
        if (p && !pad[i]) dispatchEvent(new KeyboardEvent('keydown', { key: k }));
        pad[i] = p;
      };
      B(2, 'g');
      B(5, 'f');
      B(4, 'v');
      B(3, 'c');
      B(1, 'b');
      B(9, 'p');
    }
    const gt = S.gta;
    q('ail', x, an ? 6 : x ? (gt ? 3 : 1.7) : gt ? 8 : 3.5);
    q('ele', y, an ? 6 : y ? (gt ? 2.6 : 1.5) : gt ? 7 : 3.5);
    if (!x && Math.abs(S.ail) < 0.03) S.ail = 0;
    if (!y && Math.abs(S.ele) < 0.03) S.ele = 0;
    q('rud', r, 2);
    S.thr = clamp(S.thr + t * dt * (S.gta ? 0.75 : 0.42), 0, 1);
    S.brk = bk;
  };
  const mfly = { on: !1, x: 0, y: 0 },
    orbK = () =>
      dirOK() &&
      !Eye.on &&
      !(camI === 1 && !Dir.on && !S.wreck && !rep) &&
      mode !== 'menu' &&
      mode !== 'load' &&
      (game !== 'test' || Dir.on);
  {
    const v = $('view');
    v.addEventListener('contextmenu', (e) => e.preventDefault());
    let px, py;
    v.addEventListener('pointerdown', (e) => {
      /* in the seat of the fighter the mouse is the gun: it points, the left button fires */
      if (e.button === 0 && !(e.buttons & 2) && Fj.on && Fj.view === 1 && !Fj.dead && mode === 'fly' && !rep && !S.wreck) {
        Fj.mx = (e.clientX / innerWidth) * 2 - 1;
        Fj.my = 1 - (e.clientY / innerHeight) * 2;
        Fj.mg = Fj.mh = Fj.hero ? 0 : 1;
        if (Fj.hero) return void (document.pointerLockElement || Hr.lock(1));
        v.setPointerCapture(e.pointerId);
        return;
      }
      if (Fj.on && Fj.hero) return;
      if (e.button === 2 && !orbK()) {
        mfly.on = !0;
        mfly.x = mfly.y = 0;
        px = e.clientX;
        py = e.clientY;
        v.setPointerCapture(e.pointerId);
        return;
      }
      look.on = !0;
      px = e.clientX;
      py = e.clientY;
      look.mv = 0;
      look.t0 = performance.now();
      v.setPointerCapture(e.pointerId);
    });
    v.addEventListener('pointermove', (e) => {
      if (document.pointerLockElement) return;
      if (Fj.on && Fj.hero) return;
      if (Fj.on && Fj.view === 1 && !mfly.on) {
        Fj.mx = (e.clientX / innerWidth) * 2 - 1;
        Fj.my = 1 - (e.clientY / innerHeight) * 2;
        if (!look.on) return;
      }
      if (mfly.on) {
        const w = Math.min(innerWidth, innerHeight) * 0.26;
        mfly.x = clamp((e.clientX - px) / w, -1, 1);
        mfly.y = clamp((e.clientY - py) / w, -1, 1);
        /* flown with the right button held, the left one fires */
        Fj.mg = !!(e.buttons & 1);
        return;
      }
      if (!look.on) return;
      if (orbK()) {
        const dx = e.clientX - px,
          dy = e.clientY - py;
        look.mv += Math.abs(dx) + Math.abs(dy);
        if (look.mv < 5) return;
        look.tt = G.now = performance.now();
        if (Dir.on && Dir.tr) {
          /* standing in the street or in a room: look about */
          Dir.lx -= dx * 0.0032;
          Dir.ly = clamp(Dir.ly - dy * 0.0028, -1.4, 1.4);
          px = e.clientX;
          py = e.clientY;
          return;
        }
        dirFree();
        Dr.y += dx * 0.0032;
        Dr.p = clamp(Dr.p + dy * 0.0028, -1.55, 1.55);
        px = e.clientX;
        py = e.clientY;
        if (angI >= 0) angs();
        return;
      }
      if (Wk.on) {
        Wk.look((e.clientX - px) * 0.0034, (e.clientY - py) * 0.0028);
        px = e.clientX;
        py = e.clientY;
        return;
      }
      const e1 = camI === 1 || Eye.on,
        k = e1 || camI === 2 ? 0.0032 : 0.005,
        s = e1 || camI === 2 ? -1 : 1;
      look.x += (e.clientX - px) * k * s;
      look.y = clamp(
        look.y + (e.clientY - py) * k * 0.8 * s,
        e1 || camI === 2 ? -0.95 : -0.5,
        e1 || camI === 2 ? 1.15 : 1.2,
      );
      if (e1) look.x = clamp(look.x, -2.4, 2.4);
      if (camI === 2) look.x = clamp(look.x, -1.1, 1.1);
      px = e.clientX;
      py = e.clientY;
      look.t = G.t;
    });
    const u = (e) => {
      if (look.on && e?.type === 'pointerup' && orbK() && look.mv < 5 && performance.now() - look.t0 < 500)
        void dirPick;
      look.on = !1;
      mfly.on = !1;
      Fj.mg = Fj.mh = 0;
      look.t = G.t;
    };
    v.addEventListener('pointerup', u);
    v.addEventListener('pointercancel', u);
    v.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (orbK()) {
          dirIn(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -300, 300), e.clientX, e.clientY);
          if (angI >= 0 && angI !== 10) angs();
          return;
        }
        zoom = clamp(zoom * Math.exp(e.deltaY * 0.0011), 0.55, 5);
      },
      { passive: !1 },
    );
  }
  for (const g of ['tour', 'land', 'free', 'jet', 'hero', 'fire', 'test'])
    $('m_' + g).onclick = async () => {
      if (!ready) return;
      await Snd.init();
      begin(g);
      $('m_' + g).blur();
    };
  $('again').onclick = () => {
    $('again').blur();
    if (mode === 'pause') resume();
    else begin(game);
  };
  $('home').onclick = () => {
    Snd.mute();
    toMenu();
  };
  $('replay').onclick = () => {
    $('replay').blur();
    again2();
  };
  $('dgb').onclick = () => {
    $('dgb').blur();
    Dg.open(!0);
  };
  $('hold').onclick = () => {
    $('hold').blur();
    stopGo();
  };
  $('slow').onclick = () => {
    $('slow').blur();
    setSlow((Math.max(0, slow) + 1) % 4);
  };
  const reloadGraphics = (u) => {
    $('note').textContent = L().reload;
    setTimeout(() => location.replace(u), 350);
  };
  $('oQ').onclick = () => {
    const l = (G.level + 1) % 3;
    G.save('tk-q2', l);
    const u = new URL(location.href);
    u.searchParams.set('q', l);
    reloadGraphics(u);
  };
  $('oGx').onclick = () => {
    $('gx').hidden = !$('gx').hidden;
    if (!$('gx').hidden) {
      Gx.panel($('gx'), lang !== 'zh');
      $('gx').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  };
  $('escGx').onclick = () => {
    const p = $('gx2');
    p.hidden = !p.hidden;
    if (!p.hidden) Gx.panel(p, lang !== 'zh');
  };
  Gx.level = (l) => {
    G.save('tk-q2', l);
    const u = new URL(location.href);
    u.searchParams.set('q', l);
    reloadGraphics(u);
  };
  $('oLook').onclick = () => {
    const u = new URL(location.href);
    if (G.enhanced) u.searchParams.set('look', 'original');
    else u.searchParams.delete('look');
    reloadGraphics(u);
  };
  $('oSky').onclick = nextSky;
  $('oAp').onclick = () => {
    apI = (apI + 1) % Ax.all.filter((q) => !q.plan.mil).length;
    G.save('tk-ap', apI);
    words();
  };
  $('oGate').onclick = () => {
    gateOn = !gateOn;
    G.save('tk-gate', gateOn ? '1' : '0');
    words();
  };
  $('oAst').onclick = () => {
    S.gta = !S.gta;
    S.real = !S.gta;
    G.save('tk-gta', S.gta ? 1 : 0);
    words();
  };
  $('oSmk').onclick = () => {
    G.smkI = (G.smkI + 1) % 3;
    G.smk = G.SMK[G.smkI];
    G.save('tk-smk', G.smkI);
    words();
  };
  $('oPf').onclick = () => setPf(!pfOn);
  $('oTrb').onclick = () => {
    Tb.on = !Tb.on;
    G.save('tk-trb2', Tb.on ? 1 : 0);
    words();
  };
  $('oSnd').onclick = () => {
    Snd.set(!Snd.on);
    words();
    volUI();
  };
  /* three faces: how the captain feels today */
  const moods = () => {
    const T = lang === 'zh' ? { calm: '和平：做什么都没人管', normal: '正常：干坏事才有人来', mad: '暴怒：一定有人来打你' } : { calm: 'Peace: nobody cares', normal: 'Normal: do harm and somebody comes', mad: 'Rage: somebody comes for you' };
    for (const b of $('md').children) {
      b.classList.toggle('on', b.dataset.m === Atc.mood);
      b.title = T[b.dataset.m];
      b.setAttribute('aria-label', T[b.dataset.m]);
      b.setAttribute('aria-pressed', b.dataset.m === Atc.mood);
    }
    return T;
  };
  for (const b of $('md').children)
    b.onclick = () => {
      Atc.mood = b.dataset.m;
      G.save('tk-mood', Atc.mood);
      toast(moods()[Atc.mood], 1.8);
      if (Atc.mood === 'calm') Ic.peace();
      b.blur();
    };
  moods();
  $('oFtr').onclick = () => {
    Ic.on = !Ic.on;
    G.save('tk-ftr', Ic.on ? 1 : 0);
    if (!Ic.on) Ic.leave('off');
    words();
  };
  $('oAtc').onclick = () => {
    Atc.set(!Atc.on);
    words();
  };
  volUI();
  $('oLang').onclick = () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    G.save('tk-lang', lang);
    words();
    Ct.draw();
  };
  /* ================= aircraft effects and instruments ================= */
  const lampT = V3();
  const jetFx = (dt) => {
    if (Fj.on) return;
    const on = S.alive;
    Jet.lamps.forEach((l, i) => {
      const o = i * 3;
      if (on && !(i < 5 && i !== 2 && !Jet.parts[l[0] < 0 ? 'woL' : 'woR'].userData.on) && !(i === 9 && S.gear < 0.9)) {
        lampT
          .set(l[0], l[1] + (Math.abs(l[0]) > 10 ? S.fx * Math.pow((Math.abs(l[0]) - 3.2) / 29, 2) : 0), l[2])
          .applyQuaternion(S.q)
          .add(S.pos);
        Pl.lpos.set([lampT.x, lampT.y, lampT.z], o);
      } else Pl.lpos[o + 1] = -9999;
      const c = COL(l[3]);
      Pl.lcol.set([c.r, c.g, c.b], o);
      const k = l[4],
        land = k === 3;
      cv.copy(cam.position)
        .sub(land ? S.pos : lampT)
        .normalize();
      if (!(cv.lengthSq() > 0.5)) cv.copy(S.F).negate();
      const fr = land ? Math.max(0, cv.dot(S.F)) : 1;
      let nv = 1;
      if (k === 0) {
        /* red to the left, green to the right, each from the nose to a little behind the wing; white only from behind */ const az =
          Math.atan2(cv.dot(S.R), cv.dot(S.F)) / DEG;
        nv = i === 2 ? ss(105, 125, Math.abs(az)) : ss(-8, 4, i ? az : -az) * (1 - ss(104, 116, i ? az : -az));
      }
      const nn = G.u.uNt.value;
      Pl.lq.set(
        [
          k === 0
            ? nv * (i === 2 ? 0.8 : 1.5) * (0.35 + 0.65 * nn)
            : k === 1
              ? 9
              : k === 2
                ? 40
                : fr < 0.02
                  ? 0
                  : (0.5 * fr + 150 * Math.pow(fr, 14)) * mix(0.1, 1, ss(0.1, 0.8, nn)),
          /* from behind nothing of it is to be seen, straight ahead it blinds */
          land ? mix(0.12, 2.6, ss(0.55, 0.995, fr)) : k === 0 ? 0.2 : 1.1,
          k === 2 ? 14 : k === 1 ? 13 : land ? 12 : 0,
          0,
        ],
        i * 4,
      );
    });
    Jet.eng.forEach((e, i) => {
      const o = (10 + i) * 3;
      if (on && e.fire > 0 && e.p.userData.on) {
        /* after the bottle it smoulders, licks up again, and now and then flares */ if (e.lo) {
          const q = G.t - e.lo,
            fl = Math.max(0, Math.sin(q * 0.41 + i) * Math.sin(q * 0.173 + 2)) ** 3;
          e.fire = clamp(0.13 + 0.1 * Math.sin(q * 2.3) * Math.sin(q * 3.7) + fl * 0.75 * ss(4, 10, q), 0.06, 0.9);
        }
        if (!e.ch) {
          e.ch = 1;
          Jet.dent(V3(e.x + 0.5, e.y + 0.9, e.z + 0.4), V3(-0.3, -1, 0), 1.9, 0.14, 0.95);
          Po.bang(
            V3(e.x, e.y, e.z + 0.6)
              .applyQuaternion(S.q)
              .add(S.pos),
            S.vel,
            1,
            1,
          );
        }
        const F = e.fire,
          rnd = () => Math.random() - 0.5,
          loc = (x, y, z) =>
            lampT
              .set(e.x + x, e.y + y + S.fx * Math.pow(Math.max(Math.abs(e.x) - 3.2, 0) / 29, 2), e.z + z)
              .applyQuaternion(S.q)
              .add(S.pos)
              .addScaledVector(S.vel, -Math.random() * dt);
        loc(0, 0.3, 1.6);
        Pl.lpos.set([lampT.x, lampT.y, lampT.z], o);
        Pl.lcol.set([1, 0.35, 0.06], o);
        Pl.lq.set([(18 + Math.random() * 26) * (0.25 + F), 1.2 + 2 * F, 0, 0], (10 + i) * 4);
        /* one of the small tanks in it goes now and then */
        if (F > 0.3 && Math.random() < dt * 0.4) {
          loc(rnd() * 0.8, rnd() * 0.8, rnd() * 3);
          Po.bang(lampT.clone(), S.vel, 0.45 + Math.random() * 0.35, 1);
        }
        if (F > 0.4 && Math.random() < dt * 1.6) {
          loc(rnd() * 1.4, -0.4, 2);
          Sh.skin(lampT, S.vel.clone().multiplyScalar(0.93), 1, 3, 0.45, { r: 0.6, fire: 1 });
          Gt.burst('dark', lampT, S.vel.clone().multiplyScalar(0.9), 12, 4, { r: 1, s: 0.6 });
        }
        e.k = (e.k || 0) + dt * (10 + 42 * F);
        while (e.k > 1) {
          e.k--;
          loc(rnd() * 1.6, rnd() * 1.6, 1 + Math.random() * 2);
          Fx.emit({
            p: lampT,
            v: S.vel
              .clone()
              .multiplyScalar(0.7 + Math.random() * 0.25)
              .add(V3(rnd() * 16, rnd() * 14, rnd() * 16)),
            s: 0.04 + Math.random() * 0.05,
            type: 2,
            life: 0.4 + Math.random() * 1.6,
            a: 1.4,
            c: [1, 0.5, 0.13],
            drag: 0.5,
            streak: 0.018,
          });
          if (Math.random() < 0.75) {
            loc(rnd() * 1.2, 0.8 + rnd(), 7 + 13 * F + rnd() * 5);
            Fx.emit({
              p: lampT,
              v: S.vel.clone().multiplyScalar(0.5),
              s: 1.3 + F,
              gs: 6,
              type: 0,
              life: 3.5 + Math.random() * 3,
              a: 0.3 + 0.3 * F,
              c: [0.03, 0.028, 0.027],
              drag: 1.2,
            });
          }
        }
      } else Pl.lpos[o + 1] = -9999;
      if (on && !e.fire && (!e.p.userData.on || e.out) && S.V > 30) {
        e.k = (e.k || 0) + dt * 16;
        while (e.k > 1) {
          e.k--;
          lampT
            .set(e.x, e.y + 1.6, e.z + 2)
            .applyQuaternion(S.q)
            .add(S.pos);
          Fx.emit({
            p: lampT,
            v: S.vel.clone().multiplyScalar(0.4),
            s: 1,
            gs: 4,
            type: 0,
            life: 3,
            a: 0.28,
            c: [0.2, 0.2, 0.21],
            drag: 1.2,
          });
        }
      }
    });
    const g = Pl.points.geometry.attributes;
    for (const k of ['position', 'aC', 'aQ']) {
      g[k]._updateRange = { offset: 0, count: (14 + Lv.LM) * (k === 'aQ' ? 4 : 3) };
      g[k].needsUpdate = !0;
    }
    if (on && S.rev > 0.4 && S.V < 62 && S.V > 8 && Math.random() < dt * 50) {
      const e = Jet.eng[(Math.random() * 4) | 0];
      lampT
        .set(e.x, e.y - 1, e.z - 3)
        .applyQuaternion(S.q)
        .add(S.pos);
      Fx.emit({
        p: lampT,
        v: S.vel
          .clone()
          .multiplyScalar(1.1)
          .add(V3((Math.random() - 0.5) * 20, 3, (Math.random() - 0.5) * 20)),
        s: 2,
        gs: 9,
        type: 0,
        life: 1.6,
        a: 0.2,
        c: [0.7, 0.7, 0.68],
        drag: 1.3,
      });
    }
    /* the landing lights: what they light, and their shafts in haze and rain */
    Bm.step(dt, on && mode !== 'menu' && !Ar.in, D.ra);
    Bm.orb();
    Bc.step(dt);
  };
  /* burning engine: a sheet of fire round the back of the cowling that the wind draws out into a long torn tongue, licking over the wing,
     with a bright root where the fuel comes out. It never stands still: it is ripped off, dies back, and flares again */
  Fx.flSrc.push(() => {
    if (!S.alive || S.wreck || !Jet.root.visible) return;
    for (const [i, e] of Jet.eng.entries()) {
      if (!(e.fire > 0 && e.p.userData.on)) continue;
      const F = e.fire,
        q = S.q,
        t = G.t,
        w = clamp(S.V / 130, 0.25, 1.35),
        nz = (f, o) => 0.5 + 0.5 * Math.sin(t * f + i * 2.1 + o) * Math.sin(t * f * 0.37 + o * 1.7 + i),
        gust = 0.62 + 0.5 * nz(7.3, 0) + 0.25 * nz(19, 2),
        rt = (v) => (Math.max(22, S.V * 0.8) / v) * 0.052,
        up = S.fx * Math.pow(Math.max(Math.abs(e.x) - 3.2, 0) / 29, 2),
        sd = Math.sign(e.x),
        P = (x, y, z) =>
          lampT
            .set(e.x + x, e.y + y + up, e.z + z)
            .applyQuaternion(q)
            .add(S.pos),
        put = (x, y, z, r, l, f, s) => {
          const p = P(x, y, z);
          Fx.flame(p.x, p.y, p.z, q.x, q.y, q.z, q.w, r, l, f, s + i * 0.21, rt(r));
        };
      /* the long tongue, a second one tearing beside it, the root, and a lick up the pylon and across the wing */
      put(0, 0.35, 1.2, 0.75 + 1.25 * F, (6 + 27 * F) * gust * (0.6 + 0.4 * w), 0.4 + 0.55 * F, 0.13);
      if (F > 0.2) {
        put(
          sd * 0.5 * nz(3.1, 1),
          0.9,
          2.4,
          0.5 + 0.9 * F,
          (4 + 14 * F) * (0.5 + 0.7 * nz(11, 4)),
          0.3 + 0.5 * F,
          0.47,
        );
        put(
          -sd * 0.7,
          -0.5 + 0.4 * nz(5, 3),
          1.8,
          0.4 + 0.6 * F,
          (3 + 9 * F) * (0.4 + 0.8 * nz(13, 6)),
          0.3 + 0.45 * F,
          0.71,
        );
        put(sd * 0.45, 1.25, -0.6, 0.4 + 0.55 * F, (3 + 8 * F) * (0.5 + 0.7 * nz(9, 8)), 0.25 + 0.5 * F, 0.36);
      }
      put(0, 0, 0.6, 0.95 + 0.35 * F, 2.6 + 2.4 * F, 0.55 + 0.45 * F, 0.9);
      put(0, 0.05, 3.4, 0.5 + 0.35 * F, (2.5 + 6 * F) * gust, 0.6 + 0.4 * F, 0.62);
    }
  });
  let inT = 0,
    insOn = G.load('tk-inst', '0') === '1';
  const instruments = (dt) => {
    D.kt = S.V * 1.9438;
    D.alt = (S.pos.y - 6) * 3.281;
    D.ra = Math.max(0, S.pos.y - 5.35 - City.top(S.pos.x, S.pos.z));
    D.vs = S.vel.y * 196.85;
    D.bank = S.bank();
    D.pitch = S.pitch();
    D.hdg = S.hdg();
    D.x = S.pos.x;
    D.z = S.pos.z;
    D.gnd = S.gnd;
    D.thr = S.thr;
    D.rev = S.rev > 0.3;
    D.assist = S.assist;
    D.flap = S.flap;
    D.gear = S.gear;
    D.spd = S.spd;
    D.eng = Jet.eng.map((e) => ({ n1: e.n1, fire: e.fire > 0, on: e.on, lost: !e.p.userData.on }));
  };
  let gaT = 0;
  const panels = (dt) => {
    if (game === 'test') return;
    if ((gaT -= dt) <= 0) {
      /* the small instruments: every picture up to sixty a second, or the horizon would jerk */
      gaT = 0.015;
      const c = $('gau'),
        off = hide || S.wreck || !!rep || !S.alive || mode !== 'fly' || (Fj.on ? Fj.view > 0 || Fj.dead : camI === 1 || Eye.on || Wk.on);
      c.hidden = !!off;
      if (!off) {
        const w = Fj.on ? 900 : 640;
        if (c.width !== w) {
          c.width = w;
          c.classList.toggle('jet', !!Fj.on);
        }
        Gg[Fj.on ? 'raptor' : 'jumbo'](c, D, lang === 'zh');
      }
    }
    if (Fj.on) {
      if ((inT -= dt) > 0) return;
      inT = 0.05;
      $('dial').hidden = $('inst').hidden = !0;
      $('map').hidden = hide || (Fj.view === 1 && !Fj.hero);
      if (!hide) Hud.map($('map'), D, { boost: Fj.s?.ab || 0, boosting: Fj.s?.ab > 0.1 });
      return;
    }
    inT -= dt;
    if (inT > 0) return;
    const e1 = (camI === 1 || Eye.on) && !Wk.on;
    inT = e1 ? 0.0155 : 0.05;
    if (hide && !e1) return;
    if (e1) {
      /* one screen at a time, or every third picture would come late */ const k = (Pit.turn = (Pit.turn || 0) + 1) % 4,
        w = k === 1 ? 'n' : k === 3 ? 'e' : 'p';
      if (w === 'p') Pit.drawPFD(Pit.pfd, D);
      else if (w === 'n') Pit.drawND(Pit.nd, D);
      else Pit.drawEIC(Pit.eic, D);
      Pit.tx[w].needsUpdate = !0;
    } else Pit.drawPFD(Pit.pfd, D);
    const out = e1 || S.wreck || !!rep || !S.alive;
    $('map').hidden = $('dial').hidden = out;
    $('inst').hidden = out || !insOn;
    if (!out) {
      D.brk = S.brk > 0.2;
      Hud.map($('map'), D, { boost: Sk.bst, boosting: Sk.bo > 0.05 });
      const t =
        lang === 'zh'
          ? {
              f: '襟翼',
              g: '起落架',
              dn: '放下',
              up: '收起',
              b: '刹车',
              s: '减速板',
              gs: '升降',
              kmh: '公里/时',
              m: '米',
              th: '推力',
              bo: '加速中',
              lk: '漏油',
            }
          : {
              f: 'FLAPS',
              g: 'GEAR',
              dn: 'DOWN',
              up: 'UP',
              b: 'BRAKES',
              s: 'SPD BRK',
              gs: 'V/S',
              kmh: 'km/h',
              m: 'm',
              th: 'THRUST',
              bo: 'BOOST',
              lk: 'FUEL LEAK',
            };
      if (insOn) Hud.inst($('inst'), D, t);
      Hud.dial($('dial'), D, t);
    }
  };
  /* ================= loop ================= */
  let last = 0,
    acc = 0,
    fps = 60,
    fT = 0;
  const H = 1 / 120;
  const ip = { on: 0, n: 0, p: V3(), q: new THREE.Quaternion() };
  /* the extras must never stop the game: what fails is written down once and left out for a while, everything else goes on */
  const bad = {};
  const safe = (n, f) => {
    if (bad[n] > performance.now()) return;
    try {
      f();
    } catch (e) {
      bad[n] = performance.now() + 4000;
      setTimeout(() => {
        throw e;
      });
    }
  };
  const tick = (dt, rdt) => {
    /* Zero holds the time: the whole world creeps at a hundredth, only he goes on at his own pace (own) */
    const own = dt;
    if (Fj.on && Fj.hero && Hr.stop > 0) dt *= Hr.WK;
    G.t += dt;
    G.u.uT.value = G.t;
    if (mode === 'menu') {
      const k = S.V;
      S.pos.addScaledVector(S.vel.set(S.F.x * k, 0, S.F.z * k), dt);
      if (S.pos.z < -9500 || S.pos.x < -12500) {
        S.pos.set(1350, 430, 1700);
        cut = !0;
      }
      for (const e of Jet.eng) e.n1 = 0.7;
      S.basis();
    }
    if (mode === 'fly' || mode === 'over') {
      /* the aircraft is stepped 120 times a second; what is drawn is carried on to the exact moment of the picture, or it would stutter on fast screens and in slow motion */
      if (ip.on) {
        if (S.alive && ip.n === S.sn) {
          S.pos.copy(ip.p);
          S.q.copy(ip.q);
          S.basis();
        }
        ip.on = 0;
      }
      if (Eye.lead && rep && S.alive) follow(dt);
      else if (S.alive && mode === 'fly' && game === 'test') Ct.step(dt);
      else if (Fj.on) {
        acc = 0;
        if (mode === 'fly') controls(dt);
        Fj.step(Fj.hero ? own : dt, K);
      }
      else if (S.alive && mode === 'fly') {
        if (!rep) {
          controls(rdt);
          autoCfg();
          if (!Rd.on) Tb.step(dt, K, game === 'free' || game === 'tour');
          Fu.step(dt);
        }
        if (step === 'gate' && !rep) {
          Rd.zh = lang === 'zh';
          Rd.say = (a, b) => toast(a, b);
          if (Rd.on) Rd.txt = Rd.drive(dt * (K.Shift || K.shift ? 5 : 1));
          if (!Rd.on) {
            /* on the centre line, engines idling: his aircraft now */
            const W = Rd.w,
              P = Rd.at || [W.h.line[0] + W.g.ux * 100, W.h.line[1] + W.g.uz * 100],
              k = (P[0] - W.g.p[0]) * W.g.ux + (P[1] - W.g.p[1]) * W.g.uz,
              sl = S.fl;
            Rd.at = null;
            S.set(W.g.p[0] + W.g.ux * k, GY + 5.74, W.g.p[1] + W.g.uz * k, W.g.h, 0, { flap: 0.33, flapSet: 0.33 });
            Ax.cur.clear?.();
            void sl;
            for (const e of Jet.eng) e.n1 = 0.27;
            step = 'thr';
            Snd.chime();
          }
        }
        if (!rep && (kT -= dt) <= 0) {
          kT = 0.1;
          keep();
        }
        acc += dt;
        let n = 0;
        if (Rd.on) acc = 0;
        while (acc >= H && n++ < 10 && S.alive) {
          S.step(H);
          acc -= H;
        }
        if (rep && S.alive && !Eye.lead) track();
        if (S.alive && !Rd.on) S.collide(dt);
        if (S.alive) Dm.feel(dt);
      }
      if (S.alive && game !== 'test' && !Fj.on && acc > 0 && !still() && !Eye.lead) {
        ip.on = 1;
        ip.n = S.sn;
        ip.p.copy(S.pos);
        ip.q.copy(S.q);
        S.pos.addScaledVector(S.vel, acc);
        const m = S.w.length();
        if (m > 1e-6) S.q.multiply(tq.setFromAxisAngle(cv.copy(S.w).divideScalar(m), m * acc)).normalize();
        S.basis();
      }
      if (S.bodies.length) S.debris(dt);
      if (Wr.on) {
        Wr.step(dt);
        Cab.step(dt);
      }
      if (Ct.on) Ct.after(dt);
      if (Eye.on || (camI === 1 && S.alive && game !== 'test' && !Fj.on)) Eye.step(dt, rdt);
      Rm.step(dt, rdt);
      if (S.wreck) {
        crashT += rdt;
        if (Wr.air) {
          /* still falling: nothing is counted before it has come down */ const h = Wr.B.find(
            (b) => b.hull && b.hit !== undefined,
          );
          if (h) {
            Wr.air = !1;
            S.impact.pt.copy(h.p);
            crashT = 0;
            Bl.shake = Math.max(Bl.shake || 0, 1);
          } else if (crashT > 60) Wr.air = !1;
        }
        if (crashT > 0.5 && S.impact && S.impact.b === undefined && !Wr.air) S.impact.b = target() || null;
        if (crashT > 1.2 && !cardUp && !Wr.air && !Fy.on && !(Eye.on && (Eye.bl || (Eye.auto && Wr.t < 1.2)))) {
          const i = S.impact,
            t = L();
          mode = 'over';
          rep = null;
          card(Ic.why ? (lang === 'zh' ? ['', '被导弹击中', '和战斗机相撞'] : ['', 'Hit by a missile', 'Struck a fighter'])[Ic.why] : t.crash[S.why], '', score(), t.again);
        }
      }
    }
    if (!still()) {
      Ld.fly = mode === 'fly' && !rep && game !== 'test' && !Fj.on;
      Ld.off = !Ld.fly;
      Ld.step(dt, rdt);
      Bl.step(dt);
      Po.step(dt);
      Ash.step(dt);
      const ph0 = performance.now();
      Fl.tick(dt);
      Bd.step(dt);
      St.step(dt);
      Tw.step(dt);
      Vs.step(dt);
      Br.step(dt);
      Gu.step(dt);
      Str.step(dt);
      Cars.step(dt);
      Sh.step(dt);
      Fg.step(dt);
      Gi.step(dt);
      Lo.step(dt);
      Du.step(dt);
      Gt.step();
      /* what the breaking costs, smoothed: when the machine cannot keep up, less is worked out, before the picture stutters */
      G.phys += (Math.min(60, performance.now() - ph0) - G.phys) * 0.12;
      Dm.step(dt);
      if (S.alive && (Dm.hole || Wk.on)) Cab.step(dt);
      Pr.see = camI === 2 && S.alive;
      Pr.step(dt, rdt, ts);
      Wk.step(rdt, K, still());
      Cw.step(still() ? 0 : rdt * ts);
      Fx.stepParts(dt);
      Pl.step(dt);
      Rs.step(dt);
      Lv.step(dt, mode === 'fly' && !rep && game !== 'test');
      Wd.step(dt, mode === 'fly' && !rep && game !== 'test', !!rep);
      if (Bo.rp && !rep && dt > 0) Bo.step(dt);
      Nw.step(dt);
      safe('基地', () => Db.step(dt, mode === 'fly' && !rep && game !== 'test'));
      safe('战斗机', () => Ic.step(dt, mode === 'fly' && !rep && game !== 'test' && game !== 'land', !!rep, rep && S.snap ? (Eye.lead ? Eye.lead[0].t + Eye.lt : S.snap.t + Tl.now()) : 0));
    if (rep?.q && Tl.now() > Tl.hit - 1.15) {
      rep.q = 0;
      if (slow === 0) setSlow(1);
    }
      safe('特效', () => Rx.step(dt));
      Ic.dd = dt;
    } else if (Dir.on) {
      Bd.step(0);
      Sh.step(0);
    }
    if (S.wreck && cardUp && !froze) tally(rdt);
    instruments(dt);
    if (mode === 'fly' && S.alive && !rep && game !== 'test' && !Fj.on) {
      coach(dt);
      Warn.step();
    } else if (Eye.on && S.alive && rep) Warn.step();
    if (!still()) {
      Sk.step(dt, K, mode === 'fly' && !rep && game !== 'test' && !hide && !Fj.on, D);
      S.bo = Sk.bo;
      Sk.alarm(rdt);
      Atc.step(rdt, { mode, game, rep: !!rep, hide, wp: wpI });
    }
    if (S.alive) {
      Jet.root.position.copy(S.pos);
      Jet.root.quaternion.copy(S.q);
      Jet.pose(
        {
          flap: S.flap,
          gear: S.gear,
          spoil: S.spd,
          ail: S.va ?? S.ail,
          ele: S.ele,
          rud: S.vr ?? S.rud,
          fx: S.fx,
          fa: S.fa,
          wheel: S.wheel,
        },
        mode === 'pause' ? 0 : dt,
      );
    }
    jetFx(dt);
    if (toastT > 0 && (toastT -= rdt) <= 0) $('toast').style.setProperty('--to', 0);
  };
  const oldLost = S.ev.lost;
  S.ev.lost = (k, p, f) => {
    oldLost(k, p, f);
    lostN++;
    if (S.alive) {
      toast(L().lost[k] || '', 2.6);
    }
  };
  /* the eye gets used to the shade between tall buildings */
  const okC = { p: V3(0, 300, 0), q: new THREE.Quaternion(), f: 48, n: 4 };
  const render = (rdt) => {
    Nk.eye0(cam);
    camera(rdt);
    Nk.eye(cam, still() ? 0 : rdt * ts, Fj.on && Fj.view === 1 && !Fj.hero);
    {
      const c = cam,
        g = c.position.x + c.position.y + c.position.z + c.quaternion.x + c.quaternion.w + c.fov + c.near;
      if (isFinite(g)) {
        okC.p.copy(c.position);
        okC.q.copy(c.quaternion);
        okC.f = c.fov;
        okC.n = c.near;
      } else {
        c.position.copy(okC.p);
        c.quaternion.copy(okC.q);
        c.fov = okC.f;
        c.near = okC.n;
        c.up.set(0, 1, 0);
        c.updateProjectionMatrix();
        if (!isFinite(Orb.R + Orb.A + Orb.E + Orb.M + Orb.o.x + Orb.T.x)) {
          Object.assign(Orb, { a: 0, e: 0.3, r: 110, A: 0, E: 0.3, R: 110, M: 0, va: 0, need: 0 });
          Orb.o.set(0, 0, 0);
          Orb.T.copy(S.impact ? S.impact.pt : okC.p);
        }
        if (!isFinite(Dir.fov)) Dir.fov = 50;
        if (!isFinite(Dir.f.x)) Dir.f.copy(S.impact ? S.impact.pt : okC.p);
        if (!isFinite(cc.p.x)) cc.p.copy(S.impact ? S.impact.pt : S.pos);
        acS = 0;
        tk.y = tk.v = tk.p = 0;
        cut = !0;
        Fx.heal();
      }
    }
    Wd.view(still() ? 0 : rdt);
    Nw.view(still() ? 0 : rdt);
    Rn.step(still() ? 0 : rdt * ts * (Fj.on && Hr.stop > 0 ? Hr.WK : 1), rdt);
    if (Fx.scud) Fx.scud.material.uniforms.uSv.value.copy(S.alive ? S.vel : zero3);
    City.lod(cam.position, cam);
    if (mode === 'fly' && S.pos.y < 900) City.warm(S.pos.x + S.vel.x * 0.8, S.pos.z + S.vel.z * 0.8);
    Rf.step();
    Gd.step();
    const u = G.u;
    sun.target.position.copy(S.alive ? S.pos : cc.p);
    sun.position
      .copy(sun.target.position)
      .addScaledVector(
        u.uSun.value,
        Math.min(8000, 120 + (sun.target.position.y / Math.max(u.uSun.value.y, 0.06)) * 0.5 + 200),
      );
    sun.shadow.camera.far = Math.min(
      9000,
      sun.position.distanceTo(sun.target.position) + sun.target.position.y / Math.max(u.uSun.value.y, 0.06) + 400,
    );
    sun.shadow.camera.updateProjectionMatrix();
    /* inside somebody's own space his sky gives the light, not the sun of Tokyo. Only for this picture: what the time of day has set stays as it is */
    const dm0 = Fj.on ? Hr.light() : null;
    if (dm0) {
      DS[0].copy(u.uSunC.value);
      DS[1].copy(u.uAmb.value);
      DS[2].copy(u.uSide.value);
      u.uSunC.value.multiply(dm0[0]);
      u.uAmb.value.multiply(dm0[1]);
      u.uSide.value.multiply(dm0[1]);
    }
    sun.color.setRGB(...u.uSunC.value.toArray());
    Dm.U.uNl.value = u.uNt.value > 0.2 ? (u.uNt.value * 1.1) / G.expo : 0;
    {
      const [b, q] = Bm.pulse(u.uT.value),
        k = Dm.U.uNl.value;
      Dm.U.uBq.value.set(b * k * 7, q * k * 60, k * 0.8, k * Bm.on * 5);
    }
    hemi.color.setRGB(...u.uAmb.value.toArray());
    hemi.groundColor.setRGB(...u.uSide.value.toArray()).multiplyScalar(0.7);
    hemi.intensity = 0.5;
    {
      /* a white aircraft must not shine by itself at night: less sky in its paint, but the streets light its belly */
      const nt = u.uNt.value,
        k = mix(1, 0.3, ss(0.5, 1, nt)),
        p = sun.target.position;
      night.g +=
        ((nt > 0.5 && City.cls(p.x, p.z) > 0 ? 1 : 0.15) * Math.exp(-Math.max(p.y - 40, 0) / 240) - night.g) *
        Math.min(1, rdt * 1.5);
      hemi.groundColor.r += 0.085 * nt * nt * night.g;
      hemi.groundColor.g += 0.056 * nt * nt * night.g;
      hemi.groundColor.b += 0.03 * nt * nt * night.g;
      sun.intensity = mix(1, 0.7, ss(0.5, 1, nt));
      const nn = scene.children.length + (S.wreck ? 1e4 : 0) + (Fj.on ? 2e4 : 0);
      if (nn !== night.n) {
        night.n = nn;
        night.m = null;
      }
      if (!night.m || Math.abs(k - night.k) > 0.004) {
        night.k = k;
        /* wreckage, the fighter and rubble bring new materials along: looked up again */
        night.m ??= (() => {
          const s = new Set();
          scene.traverse((o) => {
            for (const m of o.material ? [].concat(o.material) : []) if (m.isMeshStandardMaterial) s.add(m);
          });
          for (const m of s) m.userData.e0 ??= m.envMapIntensity;
          return [...s];
        })();
        for (const m of night.m) m.envMapIntensity = m.userData.e0 * k;
      }
    }
    // Keep the warmed Three.js shader variant across weather transitions.
    // With zero sunlight there is no need to redraw the shadow map.
    const directSun = u.uSunC.value.y > 1e-5;
    sun.shadow.autoUpdate = directSun;
    Fx.envStep(sun.target.position, !1);
    if (Fx.envNew) {
      scene.environment = Fx.envTex;
      Pit.scene.environment = Fx.envTex;
      Fx.envNew = !1;
    }
    if (sun.shadow.map) {
      u.tPs.value = sun.shadow.map.texture;
      u.uPsM.value = sun.shadow.matrix;
      u.uPsOn.value = directSun ? 1 : 0;
    }
    const ck = !Wk.on && !Fy.on && (Eye.on || (camI === 1 && S.alive && mode !== 'menu' && !rep && !Dir.on && !G.fix));
    if (S.wreck && ck) for (let k = 0; k < 4; k++) Wr.fus[k].g.visible = !1;
    if (S.alive) {
      for (const k of ['fusF']) Jet.parts[k].visible = !ck;
      if (camI === 2 && mode !== 'menu') Jet.parts.fusM.visible = Jet.parts.fusF.visible = !1;
      else Jet.parts.fusM.visible = !0;
    }
    if (ck) {
      const q = S.wreck ? Wr.fus[2].q : S.q,
        h = S.wreck ? Dk.hd.p : cv.set(0, 0, 0);
      Pit.q = q;
      Pit.root.quaternion.copy(q);
      Pit.cam.quaternion.copy(cam.quaternion);
      Pit.cam.position.set(hv.x + h.x, hv.y + 0.03 + h.y, 0.02 + h.z).applyQuaternion(q);
      Dk.look(still() ? 0 : rdt);
      if (Pit.cam.fov !== cam.fov) {
        Pit.cam.fov = cam.fov;
        Pit.cam.updateProjectionMatrix();
      }
      Pit.dt = still() ? 0 : rdt * ts;
      Pit.pose(S);
    }
    Cab.draw(cam);
    Ar.in = Eye.on || Wk.on || camI === 1 || camI === 2 ? 1 : 0;
    Rd.step(still() ? 0 : rdt * ts, camI === 1 || Wk.on, mode === 'fly' && !rep && game !== 'test' && !Fj.on);
    Fe.step(still() ? 0 : rdt * ts, rdt, mode === 'fly' && S.alive && !rep && game !== 'test' && !Fj.on, camI === 1);
    Ar.step(still() ? 0 : rdt * ts, mode !== 'menu' && mode !== 'load' && game !== 'test' && !Fj.on);
    Du.draw();
    Gu.draw();
    Br.draw();
    if (!Rx.ran) safe('特效', () => Rx.step(0));
safe('战斗机画', () => Ic.show(still() ? 0 : Ic.dd || 0));
    Rx.draw();
    if (Fj.on) safe('抬头显示', () => Fj.draw(cam, hide || mode !== 'fly' || cardUp, lang === 'zh'));
    Ic.dd = 0;
    if (S.alive) {
      Jet.root.updateMatrix();
      Jet.root.matrixWorld.copy(Jet.root.matrix);
    }
    Dm.pit = ck;
    Dm.draw(R);
    Pr.draw();
    if (mode === 'fly' && !hide) drawMark();
    const sw = Bl.sw;
    if (sw) {
      sw.t += still() ? 0 : rdt * ts;
      if (sw.t > 1.6) Bl.sw = null;
    }
    Fx.frame(scene, cam, {
      cut,
      near: S.alive && camI !== 1 && camI !== 2 && !Eye.on ? cam.position.distanceTo(S.pos) + 48 : 0,
      /* he wants to see where he flies: almost nothing is smeared, only a trace when things rush past in a crash */
      mb: 0,
      mn: S.alive && (Wk.on || camI === 2) ? 45 : 0,
      pit: ck ? Pit.scene : null,
      win: camI === 2 && S.alive && mode === 'fly' && !Dir.on && !G.fix && !Eye.on ? look.side || -1 : 0,
      lens: mode !== 'menu' && !hide,
      pitCam: Pit.cam,
      shock: sw && sw.s > 20 ? { p: sw.p, r: sw.t * 343 } : null,
      flash: Bl.flash || 0,
      ex: Nk.ex,
      still: still(),
      hurt: Eye.on
        ? -(S.wreck ? clamp(0.3 + Dk.gf * 0.018, 0, 1) : clamp(0.42 - Dk.tti * 0.14, 0, 0.42))
        : S.wreck
          ? Math.max(0, 0.4 - crashT * 0.1)
          : 0,
    });
    if (dm0) {
      u.uSunC.value.copy(DS[0]);
      u.uAmb.value.copy(DS[1]);
      u.uSide.value.copy(DS[2]);
    }
    Nw.shot();
    cut = !1;
    const ev = Jet.eng.filter((e) => e.p.userData.on),
      n = ev.length ? ev.reduce((a, e) => a + e.n1, 0) / ev.length : 0,
      ds = cam.position.distanceTo(S.pos),
      rv = S.V ? cv.copy(cam.position).sub(S.pos).divideScalar(Math.max(ds, 1)).dot(S.vel) : 0;
    Snd.engine({
      on: S.alive && mode === 'fly' && !Fj.on,
      n,
      V: S.V,
      inside: ck || Wk.on || camI === 2,
      dist: ck || camI === 2 ? 0 : ds,
      dop: camI === 3 ? clamp(343 / (343 - rv), 0.62, 1.6) : 1,
      front: rv > 0,
      drag: S.gear * 0.4 + S.spd * 0.6 + S.flap * 0.4 + (S.buf || 0) * 0.9,
      roll: S.gnd ? clamp(S.V / 80, 0, 1) * 0.7 : 0,
      fire: Bl.fires.length || Jet.eng.some((e) => e.fire > 0) ? 0.25 : 0,
      rain: mode === 'pause' ? 0 : Rn.on * Rn.a,
      air: !S.gnd,
      w: { gust: Ar.gust, be: S.be, g: S.g, gear: S.gear, roll: -S.w.z, hole: Dm.hole ? 1 : S.bad ? 0.6 : 0 },
    });
  };
  /* numbers the player can read, or copy and send: frame times and which part costs most */
  const PF = { t: {}, n: 0, w: 0, s: 0, fr: [], worst: null, k: 0 };
  const wrapT = (o, k, n) => {
    const f = o[k];
    if (!f || f.pf) return;
    const g = function (...a) {
      if (!pfOn) return f.apply(this, a);
      const s = performance.now(),
        r = f.apply(this, a);
      PF.t[n] = (PF.t[n] || 0) + performance.now() - s;
      return r;
    };
    g.pf = 1;
    o[k] = g;
  };
  const setPf = (v) => {
    pfOn = v;
    $('perf').hidden = !v;
    if (v) {
      for (const [o, k, n] of [
        [Bd, 'step', '楼'],
        [Cars, 'step', '车'],
        [Str, 'step', '街道'],
        [Sh, 'step', '碎片'],
        [Wr, 'step', '机体'],
        [Fl, 'step', '火焰'],
        [S, 'step', '飞行'],
        [Bl, 'step', '特效'],
        [Fx, 'frame', '画面'],
      ])
        wrapT(o, k, n);
      PF.fr.length = 0;
      PF.worst = null;
    }
    $('perf').querySelector('button').textContent = lang === 'zh' ? '复制' : 'Copy';
    words();
  };
  let gpuN;
  const pfText = () => {
    if (!gpuN) {
      const g = R.getContext(),
        x = g.getExtension('WEBGL_debug_renderer_info');
      gpuN = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER))
        .replace(/ANGLE \(|Direct3D11.*|\)$/g, '')
        .slice(0, 60);
    }
    const a = [...PF.fr].sort((a, b) => a - b),
      n = a.length || 1,
      av = a.reduce((x, y) => x + y, 0) / n,
      w = PF.worst;
    return [
      '版本 26.1  ' + ['快', '高', '极致'][G.level] + '  ' + Fx.W + '×' + Fx.H,
      G.enhanced ? '增强材质 ' + Surfaces.count + '/4' : '原版画面',
      gpuN,
      '帧率 ' + ((1000 / av) | 0) + '  最慢1% ' + ((1000 / (a[Math.floor(n * 0.99)] || av)) | 0),
      '每帧 ' + PF.txt,
      w ? '最卡 ' + w[0].toFixed(0) + ' ms：' + w[1] : '',
      '活动碎块 ' + (Bd.busy || 0) + '  碎片 ' + (Sh.live || 0) + '  飞机' + (S.wreck ? '已撞' : '在飞'),
    ]
      .filter(Boolean)
      .join('\n');
  };
  const pfStep = (ms) => {
    PF.fr.push(ms);
    if (PF.fr.length > 900) PF.fr.shift();
    const l = Object.entries(PF.t).sort((a, b) => b[1] - a[1]),
      tx = l
        .slice(0, 4)
        .map((q) => q[0] + ' ' + q[1].toFixed(1))
        .join('  ');
    if (PF.fr.length > 30 && (!PF.worst || ms > PF.worst[0])) PF.worst = [ms, tx];
    if (!(PF.k++ % 20)) {
      PF.txt = tx;
      $('perf').firstElementChild.textContent = pfText();
    }
    PF.t = {};
  };
  $('perf').querySelector('button').onclick = async () => {
    const s = pfText();
    let ok = !1;
    try {
      await navigator.clipboard.writeText(s);
      ok = !0;
    } catch {
      const a = document.createElement('textarea');
      a.value = s;
      document.body.append(a);
      a.select();
      try {
        ok = document.execCommand('copy');
      } catch {}
      a.remove();
    }
    $('perf').querySelector('button').textContent = ok ? '已复制' : '请手动选中上面的字复制';
  };
  addEventListener('keydown', (e) => {
    if (e.key === 'F3') {
      e.preventDefault();
      setPf(!pfOn);
    }
  });
  G.pace = () => Eye.rate() ?? Rm.rate() ?? (slow < 0 ? 0.1 : SLOW[slow]);
  const calm = { h: 0, t: 0 };
  const frame = (now) => {
    if (gone) return;
    /* paused, and the camera has not moved for two seconds: the picture is finished, thirty a second are plenty */
    if (mode === 'fly' && still()) {
      const e = cam.matrixWorld.elements,
        h = e[12] * 3.1 + e[13] * 7.7 + e[14] * 1.3 + e[0] * 911 + e[6] * 577 + e[9] * 353 + cam.fov;
      if (Math.abs(h - calm.h) > 1e-3) calm.t = now;
      calm.h = h;
    } else calm.t = now;
    const lim = mode === 'menu' ? Math.min(G.cap || 60, 60) : now - calm.t > 2000 ? 30 : G.cap;
    if (lim && last && now - last < 1000 / lim - 1.2) return void requestAnimationFrame(frame);
    const t0 = performance.now();
    G.now = now;
    if (last && !froze) Dg.frame((now - last) / 1000);
    if (last && mode === 'fly' && !still()) Bk.frame(now - last), Hl.on && Hl.frame(now - last);
    if (last && now - last > 45) Fx.box.log.push(((now - last) | 0) + 'ms');
    if (pfOn && last) pfStep(now - last);
    requestAnimationFrame(frame);
    if (okT < 25 && (okT += 0.016) >= 25) G.save('tk-lost', 0);
    const rdt = last ? clamp((now - last) / 1000, 0.0005, 0.06) : 0.016;
    last = now;
    ts = Eye.rate() ?? Rm.rate() ?? (slow < 0 ? (S.wreck ? autoTs() : 0.1) : SLOW[slow]);
    Snd.ts = Fj.on && Hr.stop > 0 ? Math.min(ts, 0.3) : ts;
    const dt = still() ? 0 : rdt * ts;
    if (Tl.to >= 0) Tl.run();
    else tick(dt, froze ? 0 : rdt);
    Tl.draw(rdt);
    const t1 = performance.now();
    if (mode === 'fly') panels(rdt);
    render(rdt);
    /* the picture is handed over at once. Left to the browser, it now and then lay there after a new start, and nothing moved for 0.2 to 0.4 s */
    R.getContext().flush();
    const t2 = performance.now();
    pen(`${mode}${S.wreck ? ' 撞后' + (G.t - (S.hitT || 0)).toFixed(1) + '秒' : ''} ${S.why || ''} ${G.skyP?.k} 破楼${Bd.L.length} ${Fx.box.done}`, S.wreck && G.t - (S.hitT || 0) < 1.5);
    G.cpuT = mix(G.cpuT || 5, t1 - t0, 0.05);
    G.cpuR = mix(G.cpuR || 5, t2 - t1, 0.05);
    /* keep the frame rate up by trading resolution */
    G.rdt = mix(G.rdt || 0.016, rdt, 0.12);
    fps = mix(fps, 1 / rdt, 0.03);
    fT += rdt;
    if (fT > 3.5 && document.hasFocus()) {
      fT = 0;
      /* the best quality keeps every pixel, whatever happens */
      if (fps > 80 && scl < 1) {
        scl = Math.min(1, scl * 1.12);
        size();
        cut = !0;
        fps = 80;
      }
    }
  };
  G.test = {
    get D() {
      return D;
    },
    S,
    get R() {
      return R;
    },
    get scene() {
      return scene;
    },
    begin,
    tick,
    render,
    setCam,
    D,
    get step() {
      return step;
    },
    get mode() {
      return mode;
    },
    set cut(v) {
      cut = v;
    },
    K,
    stop() {
      window.requestAnimationFrame = () => 0;
    },
    panels,
    camOnly: camera,
    look,
    cc,
    get crashT() {
      return crashT;
    },
  };
  const hot = window.claude?.hot;
  /* a new version takes over: that is not a crash */
  const bye = () => {
    /* and what is still drawn until the page changes must not write the note again */
    byeT = performance.now();
    G.save('tk-cur', '');
    G.save('tk-try2', '');
    return 1;
  };
  hot?.snapshot?.(() =>
    bye() &&
    (mode === 'fly' && S.alive) || mode === 'pause'
      ? {
          game,
          step,
          wpI,
          cam: camI,
          sky: skyI,
          p: S.pos.toArray(),
          v: S.vel.toArray(),
          q: S.q.toArray(),
          s: { thr: S.thr, flap: S.flap, flapSet: S.flapSet, gear: S.gear, gearSet: S.gearSet, air: S.air },
        }
      : { sky: skyI },
  );
  const go = (d) =>
    boot(d).catch((e) => {
      console.error(e);
      $('loadT').textContent = String(e?.message || e);
    });
  hot?.ready ? hot.ready(go) : go(hot?.data);
}
