/* The news: a slim ticker at the foot of the picture that follows what the player has done, minute by minute, and tomorrow's front page.
   Nw.ev(kind, data) reports something; everything else it finds out by itself (houses, bridges, landmarks, damage). Every paper, company,
   airline and person in here is invented. */
const Nw = { on: 1, L: [] };
{
  const $ = (k) => document.getElementById(k),
    zh = () => document.documentElement.lang[0] === 'z',
    rn = (a, b) => a + Math.random() * (b - a),
    pick = (l) => l[(Math.random() * l.length) | 0],
    cm = (n) => Math.round(n).toLocaleString('en-US');
  /* money the way a paper prints it */
  const usd = (m) =>
    zh()
      ? m >= 1e8
        ? (m / 1e8).toFixed(m >= 1e10 ? 0 : 1) + ' 亿美元'
        : cm(m / 1e4) + ' 万美元'
      : m >= 1e9
        ? '$' + (m / 1e9).toFixed(m >= 1e10 ? 0 : 1) + ' billion'
        : '$' + (m / 1e6).toFixed(m >= 1e7 ? 0 : 1) + ' million';
  const NAME = {
    castle: ['天守阁', 'the castle'],
    liberty: ['自由女神像', 'the Statue of Liberty'],
    tiananmen: ['城门楼', 'the great gate'],
    opera: ['海边歌剧院', 'the harbour opera house'],
    clock: ['大钟楼', 'the clock tower'],
    torii: ['海上鸟居', 'the sea gate'],
    arch: ['凯旋门', 'the triumphal arch'],
    pearl: ['珠塔', 'the pearl tower'],
    twist: ['螺旋大厦', 'the Twisting Tower'],
    opener: ['开瓶器大厦', 'the Opener Tower'],
    needle: ['沙漠针塔', 'the Desert Needle'],
    bamboo: ['竹节塔', 'the Bamboo Tower'],
    bullet: ['子弹楼', 'the Bullet'],
    sail: ['风帆酒店', 'the Sail Hotel'],
    orb: ['大圆球剧场', 'the Ball'],
    cntower: ['加拿大塔', 'the great concrete tower'],
    ring: ['圆环大楼', 'the Ring House'],
    sky: ['天空船三塔', 'the Sky Ship towers'],
    loop: ['折环大楼', 'the Loop'],
    towerbridge: ['双塔桥', 'the bascule bridge'],
    pyramid: ['大金字塔', 'the great pyramid'],
    arena: ['罗马斗兽场', 'the Colosseum'],
    pisa: ['比萨斜塔', 'the leaning tower'],
    heaven: ['天坛祈年殿', 'the Temple of Heaven'],
    taj: ['泰姬陵', 'the Taj Mahal'],
    parthenon: ['帕特农神庙', 'the Parthenon'],
    mall: ['清风谷购物中心', 'Seifu Valley mall'],
  };
  /* ================= what is known ================= */
  let F = null;
  const fresh = () => ({
    t: 0,
    crash: 0,
    why: '',
    n: 0 /* houses */,
    cars: 0,
    loss: 0 /* dollars */,
    far: 0,
    folk: 0,
    v: 0,
    g: 0,
    can: 0 /* flights cancelled */,
    sh: 0 /* the airline's share price, per cent */,
    ix: 0,
    wx: '',
    marks: {},
    br: 0,
    air: 0,
    ph: [],
    said: new Set(),
    q: [],
  });
  /* ================= the ticker ================= */
  let bar = null,
    run = null,
    tag = null,
    clk = null,
    x = 0,
    w = 0,
    quiet = 0,
    items = [],
    up = !1;
  const build = () => {
    if (bar) return;
    const st = document.createElement('style');
    /* It slides by a number of its own (--nwy). A slide of transform or opacity itself is handed to the browser's compositor, and where another program
       keeps the graphics card busy, Chrome stood still for 0.3 s when one began (measured on an RTX 4080). Same curve, same look. */
    st.textContent = `@property --npr{syntax:'<angle>';inherits:false;initial-value:0deg}@property --nps{syntax:'<number>';inherits:false;initial-value:1}@property --npy{syntax:'<length>';inherits:false;initial-value:0px}@property --npo{syntax:'<number>';inherits:false;initial-value:1}@property --nwy{syntax:'<percentage>';inherits:false;initial-value:100%}#nw{position:fixed;left:0;right:0;bottom:0;z-index:4;height:30px;display:flex;align-items:stretch;background:linear-gradient(#0c1218f2,#070b0ff7);border-top:1px solid #ffffff1f;font-size:14.5px;line-height:30px;color:#eef2f4;overflow:hidden;transform:translateY(var(--nwy,100%));transition:--nwy .45s cubic-bezier(.2,.8,.2,1);pointer-events:none}
#nw.on{--nwy:0%}#nw .k{flex:none;padding:0 14px 0 16px;background:var(--red);font-weight:700;letter-spacing:.06em;clip-path:polygon(0 0,100% 0,calc(100% - 9px) 100%,0 100%);padding-right:22px}#nw .c{flex:none;padding:0 16px;font-variant-numeric:tabular-nums;color:#aebac2;border-left:1px solid #ffffff1c;background:#070b0f}
#nw .r{position:relative;flex:1;overflow:hidden;-webkit-mask:linear-gradient(90deg,#0000,#000 28px,#000 calc(100% - 28px),#0000);mask:linear-gradient(90deg,#0000,#000 28px,#000 calc(100% - 28px),#0000)}#nw .t{position:absolute;left:0;top:0;white-space:nowrap;will-change:transform}#nw .t span{padding-right:26px}#nw .t span::before{content:"";display:inline-block;width:5px;height:5px;margin:0 12px 3px 0;background:var(--red);transform:rotate(45deg)}#nw .t b{color:#ffd23f;font-weight:700}
body.nw #map,body.nw #dial,body.nw #inst,body.nw #task,body.nw #tb,body.nw #state,body.nw #tl,body.nw #wst,body.nw #sk,body.nw #card.mini h2,body.nw #card.mini #rows{margin-bottom:30px}body.nw #card.mini>div{margin-bottom:30px}
#np{position:fixed;inset:0;z-index:12;display:flex;justify-content:center;align-items:flex-start;gap:18px;padding:26px 20px 40px;overflow:auto;background:#05080be8;cursor:zoom-out}#np[hidden]{display:none}#np canvas{width:min(880px,calc(100vw - 250px));height:auto;flex:none;border-radius:2px;box-shadow:0 26px 90px #000c;cursor:default;transform:rotate(var(--npr)) scale(var(--nps)) translateY(var(--npy));opacity:var(--npo);animation:npi .5s cubic-bezier(.2,.8,.2,1) both}@keyframes npi{0%{--npr:-5deg;--nps:.6;--npy:80px;--npo:0}100%{--npr:0deg;--nps:1;--npy:0px;--npo:1}}
#np .b{position:sticky;top:0;display:grid;gap:8px;width:170px;cursor:default}#np button{min-height:44px;padding:0 14px;border-radius:9px;background:#24394a;font-weight:700;text-align:start;transition:background .15s}#np button:hover{background:#34506a}#np .p{background:var(--red)}#np .p:hover{background:#ff4561}#np small{color:#9fb0bb;font-size:12.5px;line-height:1.5}
@media(max-width:760px){#np{flex-direction:column;align-items:center}#np canvas{width:100%}#np .b{position:static;width:100%}}`;
    document.head.append(st);
    bar = document.createElement('div');
    bar.id = 'nw';
    bar.setAttribute('aria-live', 'off');
    bar.innerHTML = '<div class="k"></div><div class="r"><div class="t"></div></div><div class="c"></div>';
    document.body.append(bar);
    [tag, , clk] = bar.children;
    run = bar.querySelector('.t');
  };
  const show = (v) => {
    if (v === up) return;
    up = v;
    bar.classList.toggle('on', v);
    document.body.classList.toggle('nw', v);
  };
  /* one more headline at the end of the roll; [[...]] stands out. Late news jumps the queue */
  const say = (z, e, k = 0) => {
    /* he flies in the place of the fighter: the reporters see a man */
    if (Fj.hero) {
      z = z.replace(/一架 F-22/g, '实验体「零」').replace(/F-22/g, '实验体「零」');
      e = e.replace(/\b(An|The|the|an) F-22/g, 'Experiment Zero').replace(/F-22/g, 'Experiment Zero');
    }
    /* on the worst day nobody jokes */
    if (Nk.on && !F.gr) {
      if (!/增至|突发|最新|已不复存在|正在倒塌/.test(z)) return;
      if (/已不复存在/.test(z)) (z = z.split('，')[0]), (e = e.split('. Postcards')[0]);
    }
    const s = zh() ? z : e;
    if (!s || !bar) return;
    F.L.unshift({ s: s.replace(/\[\[|\]\]/g, ''), z: z.replace(/\[\[|\]\]/g, ''), e: e.replace(/\[\[|\]\]/g, ''), t: F.t, k });
    if (items.length > 9 && !k) return;
    const d = document.createElement('span');
    s.split(/(\[\[.*?\]\])/).forEach((p) => {
      if (p.startsWith('[[')) {
        const b = document.createElement('b');
        b.textContent = p.slice(2, -2);
        d.append(b);
      } else d.append(p);
    });
    if (!items.length) {
      x = up ? w * 0.6 : w * 0.35;
      run.textContent = '';
    }
    run.append(d);
    items.push({ d, w: 0 });
    quiet = 0;
    show(!0);
  };
  Nw.say = say;
  const once = (k, z, e, p) => {
    if (F.said.has(k)) return;
    F.said.add(k);
    say(z, e, p);
  };
  /* ================= what happens after what ================= */
  const M = (n) => (zh() ? '约 ' : 'about ') + n;
  const STORY = [
    /* seconds after the crash, Chinese, English; f gives the facts of that moment, a line that returns nothing is left out */
    [2, (f) => [`突发：樱花 747 航班${{ sea: '坠入海中', air: '在空中解体', hard: '着陆时折断', gnd: '坠毁' }[f.why] || '撞上市区建筑'}`, `BREAKING: Sakura 747 ${{ sea: 'comes down in the sea', air: 'breaks up in mid-air', hard: 'breaks its back on landing', gnd: 'crashes' }[f.why] || 'hits a building'}`]],
    [5, (f) => f.at && [`最新：坠机地点位于${f.at[0]}，撞击时速 [[${Math.round(f.v)} 公里]]，过载 [[${Math.round(f.g)} G]]`, `Latest: crash site is ${f.at[1]}. Speed at impact [[${Math.round(f.v)} km/h]], [[${Math.round(f.g)} g]]`]],
    [9, (f) => f.n > 0 && [`目击者：“先听到声音，再发现楼没了。”已确认 [[${f.n} 栋建筑]]受损`, `Witness: "First the noise, then no building." [[${f.n} building${f.n > 1 ? 's' : ''}]] confirmed damaged`]],
    [13, () => ['首批消防车抵达，队长表示“需要更长的水管”', 'First fire engines on scene. Captain asks for a longer hose']],
    [18, (f) => [`机场宣布暂停起降，[[${f.can} 个航班]]取消。候机厅拉面售罄`, `Airport suspends all movements, [[${f.can} flights]] cancelled. Terminal runs out of noodles`]],
    [24, (f) => f.folk + f.dum > 0 && [`医院收治 [[${f.folk + f.dum} 名碰撞假人]]，院方称“拧紧即可出院”`, `Hospitals admit [[${f.folk + f.dum} crash-test dummies]]. "Tighten and discharge," says ward`]],
    [30, (f) => [`樱花航空开盘跳水 [[${f.sh.toFixed(1)}%]]，发言人称“飞机仍在本市范围内”`, `Sakura Air shares fall [[${f.sh.toFixed(1)}%]]. "The aircraft remains within city limits," says spokesman`]],
    [37, (f) => f.cars > 2 && [`[[${f.cars} 辆汽车]]报废，车主协会提醒：残骸不属于有效停车凭证`, `[[${f.cars} vehicles]] written off. Drivers reminded that wreckage is not a valid parking permit`]],
    [44, (f) => [`初步估计损失 [[${usd(f.loss)}]]，保险公司枫叶海上“正在重新阅读合同”`, `First estimate of damage: [[${usd(f.loss)}]]. Insurer Kaede Marine is "reading the policy again"`]],
    [52, () => ['交通大臣中断午餐发表讲话：“我们对局势有充分的了解”，随后询问发生了什么', 'Transport minister leaves lunch to speak: "We are fully informed." He then asks what happened']],
    [61, () => ['事故调查委员会成立，第一次会议因会议室不复存在而推迟', 'Accident board convened. First meeting postponed as the meeting room no longer exists']],
    [70, (f) => f.far > 60 && [`距现场 [[${cm(f.far)} 米]]处发现机体碎片，居民用它修好了阳台`, `Debris found [[${cm(f.far)} m]] from the site. Resident has already used it to mend a balcony`]],
    [79, () => ['一只黑匣子找到，呈橙色，专家对此并不意外', 'One black box recovered. It is orange. Experts not surprised']],
    [89, (f) => [`大东综合指数下跌 [[${f.ix.toFixed(1)}%]]，水泥与玻璃板块逆势涨停`, `Daito Composite down [[${f.ix.toFixed(1)}%]]. Cement and glass makers hit limit up`]],
    [99, () => ['网络热词：“机长请就座”。相关表情包下载量超过航班时刻表', 'Trending: "Captain, please be seated". Downloads overtake the flight timetable']],
    [110, (f) => [`取消航班增至 [[${f.can} 班]]，旅客开始在行李转盘上组织乒乓球赛`, `Cancellations reach [[${f.can}]]. Passengers hold table-tennis league on the baggage belt`]],
    [122, () => ['调查人员听取塔台录音：管制员共说了 41 次“拉起来”，其中 3 次带哭腔', 'Board plays tower tapes: "pull up" said 41 times, three of them in tears']],
    [135, (f) => f.n > 2 && [`市政府公布重建方案：[[${f.n} 栋]]新楼将“稍微矮一点”`, `City presents rebuilding plan: [[${f.n} new buildings]], "slightly shorter this time"`]],
    [149, () => ['玩具商推出事故同款积木，说明书只有一页：随意', 'Toy maker launches matching building set. Instructions: one page, "any order"']],
    [164, (f) => [`最终账单 [[${usd(f.loss * 1.06)}]]，含一杯未付款的机场咖啡`, `Final bill: [[${usd(f.loss * 1.06)}]], including one unpaid airport coffee`]],
    [181, () => ['调查中期报告共 612 页，结论为：“飞得太低了”', 'Interim report runs to 612 pages. Conclusion: "too low"']],
    [200, () => ['机长接受采访：“下次我会从另一边试试”', 'Captain in interview: "Next time I will try from the other side"']],
  ];
  const WX = {
    rain: [
      ['气象厅发布特大暴雨警报，一小时降水 118 毫米，雨伞全城断货', 'Cloudburst warning: 118 mm in one hour. City sold out of umbrellas'],
      ['地铁三条线路停运，站长建议乘客“考虑蛙泳”', 'Three metro lines stopped. Station master suggests breaststroke'],
    ],
    snow: [
      ['十九年来最大降雪，市中心积雪已达 27 厘米', 'Heaviest snow in nineteen years: 27 cm in the centre'],
      ['扫雪车出动，其中两辆已被雪埋住', 'Snow ploughs sent out. Two of them already missing under the snow'],
      ['学校停课，孩子们的雪人数量首次超过居民', 'Schools closed. Snowmen outnumber residents for the first time'],
    ],
    typhoon: [
      ['超强台风登陆，中心附近最大风速每秒 62 米', 'Typhoon makes landfall with gusts of 62 metres a second'],
      ['一块拉面店招牌飞行 4 公里后平稳着陆，进近优于多数航班', 'Noodle shop sign flies 4 km and lands softly, a better approach than most airliners today'],
      ['多台塔吊倒塌，全市停止高空作业和放风筝', 'Several cranes down. Work at height and kite flying suspended'],
    ],
    tornado: [
      ['罕见：市区出现龙卷风，正以每小时 60 公里移动，方向随意', 'Rare tornado over the city, moving at 60 km/h in no particular direction'],
      ['一间屋顶被卷走后落在邻居家，尺寸竟然合适', 'Roof carried off by tornado comes down next door. It fits'],
    ],
    quake: [
      ['紧急地震速报：震级 [[8.3]]，震源深度 12 公里，请远离高楼', 'Earthquake alert: magnitude [[8.3]], depth 12 km. Keep away from tall buildings'],
      ['全市大面积停电，汽车警报器成为主要照明之外的一切', 'Widespread power cuts. Car alarms now the only thing still working'],
      ['地质学家：“我们预测过它。只是没说是哪一天”', 'Geologists: "We did predict it. We just never said which day"'],
    ],
    tsunami: [
      ['海啸大警报：预计浪高 [[15 米以上]]，请立即前往高处', 'Major tsunami warning: waves above [[15 metres]]. Go to high ground now'],
      ['海水退去 400 米，渔民拍照时被警察带离', 'Sea draws back 400 m. Police pull photographers off the mud'],
      ['一艘游船驶入商业街，未按规定缴纳停车费', 'Excursion boat arrives in shopping street without a valid parking ticket'],
    ],
    doom: [
      ['政府确认世界即将结束，明日垃圾回收照常', 'Government confirms end of the world. Rubbish collection tomorrow as usual'],
      ['天文台更正：不是流星雨，是流星', 'Observatory issues correction: not a meteor shower. Just meteors'],
      ['股市创历史新低，交易所地面同样如此', 'Stock market at record low. So is the floor of the exchange'],
      ['酒店推出末日套餐，概不退款', 'Hotel offers end-of-the-world package. No refunds'],
    ],
  };
  const plan = (t, f) => F.q.push([F.t + t, f]);
  /* ---------- where things happen: the nearest place somebody knows ---------- */
  const WAY = [
    ['北', 'north'],
    ['东北', 'north-east'],
    ['东', 'east'],
    ['东南', 'south-east'],
    ['南', 'south'],
    ['西南', 'south-west'],
    ['西', 'west'],
    ['西北', 'north-west'],
  ];
  const where = (x, z) => {
    let b = null,
      d = 1e9;
    for (const o of Br.L) {
      const N = NAME[String(o.id).startsWith('mall') ? 'mall' : o.id];
      if (!N || o.x === undefined) continue;
      const e = Math.hypot(o.x - x, o.z - z);
      if (e < d) {
        d = e;
        b = [N, o];
      }
    }
    if (typeof Pl !== 'undefined')
      for (const q of Pl.RW || []) {
        const e = Math.hypot(q.cx - x, q.cz - z);
        if (e < d) {
          d = e;
          b = [['机场跑道', 'the airport runway'], { x: q.cx, z: q.cz }];
        }
      }
    if (!b || d > 9000) return ['市区', 'the city'];
    const k = WAY[Math.round((Math.atan2(x - b[1].x, -(z - b[1].z)) / TAU) * 8 + 8) % 8],
      m = d < 950 ? Math.round(d / 50) * 50 : Math.round(d / 100) / 10;
    return d < 90
      ? [`${b[0][0]}脚下`, `the foot of ${b[0][1]}`]
      : [`${b[0][0]}${k[0]}侧 ${m} ${d < 950 ? '米' : '公里'}`, `${m} ${d < 950 ? 'm' : 'km'} ${k[1]} of ${b[0][1]}`];
  };
  Nw.where = where;
  /* ---------- live from the cockpit's point of view: what he is doing right now is news ---------- */
  const SKYN = { castle: 1 };
  void SKYN;
  const FLY = [
    ['j_low', 50, (c) => c.h < 110 && c.v > 120 && !c.gnd, (c) => [`一架 F-22 以 [[${c.k} 公里/时]]从${c.w[0]}低空掠过，高度 [[${c.m} 米]]，整条街的汽车警报都响了`, `An F-22 roared past ${c.w[1]} at [[${c.k} km/h]], [[${c.m} m]] up. Every car alarm in the street went off`]],
    ['j_fast', 90, (c) => c.v > 345 && c.h < 900, () => ['市区上空传来音爆，气象厅确认不是打雷', 'Sonic boom over the city. Weather agency confirms it was not thunder']],
    ['j_roll', 90, (c) => c.b > 2.4, () => ['居民拍到战斗机倒着飞过，飞行员似乎在挥手', 'Residents film a fighter flying upside down. The pilot seemed to wave']],
    /* key, how long until it may be said again, when, what */
    ['low', 55, (c) => c.h < 90 && c.v > 90 && !c.gnd, (c) => [`一架 747 正以 [[${c.k} 公里/时]]从${c.w[0]}低空掠过，高度只有 [[${c.m} 米]]`, `A 747 is passing ${c.w[1]} at [[${c.k} km/h]], only [[${c.m} m]] up`]],
    ['low2', 70, (c) => c.h < 60 && c.v > 110 && !c.gnd, () => ['市民来电：“我阳台上的衣服跟着飞机走了”', 'Caller: "My washing has left with the aircraft"']],
    ['fast', 80, (c) => c.v > 300, (c) => [`雷达显示一架客机时速 [[${c.k} 公里]]，航空公司称“乘客赶时间”`, `Radar shows an airliner doing [[${c.k} km/h]]. Airline: "The passengers are in a hurry"`]],
    ['mach', 90, (c) => c.v > 342, (c) => [`全城听到音爆，${c.w[0]}一带玻璃大面积破裂`, `Sonic boom heard across the city. Windows out around ${c.w[1]}`]],
    ['roll', 60, (c) => c.b > 1.35, () => ['目击者拍到客机侧着机身飞行，机上咖啡供应已暂停', 'Airliner filmed flying on its side. Coffee service suspended']],
    ['inv', 60, (c) => c.b > 2.3, () => ['快讯：747 正在倒着飞，行李舱门“自己开了”', 'BREAKING: 747 flying upside down. Overhead lockers "opened themselves"']],
    ['dive', 50, (c) => c.vy < -75, (c) => [`${c.w[0]}上空一架 747 正在急速下坠，塔台多次呼叫`, `A 747 is dropping fast above ${c.w[1]}. Tower keeps calling`]],
    ['high', 200, (c) => c.y > 3200, () => ['747 已爬升到云层之上，机场恢复正常，记者继续关注', '747 now above the clouds. Airport back to normal. We keep watching']],
    ['lose', 9999, (c) => c.bad, (c) => [`紧急：飞行中的 747 在${c.w[0]}掉落部件，警方封锁街道`, `URGENT: 747 in flight sheds parts over ${c.w[1]}. Police close streets`]],
    ['fire', 9999, (c) => c.fire, () => ['画面显示一架 747 拖着火焰飞行，消防队正在“追着它开”', 'Pictures show a 747 trailing fire. Fire brigade is "following by road"']],
  ];
  /* between the big stories: short notes, never the same twice in a row */
  const IDLE = [
    ['直播中：本台直升机正跟随樱花航空 747', 'LIVE: our helicopter is following the Sakura Air 747'],
    ['交通：环城高架车多缓行，抬头看飞机的司机请看前方', 'Traffic slow on the ring viaduct. Drivers looking up at the plane, please look ahead'],
    ['机场：今日准点率 71%，另外 29% 正在被本台直播', 'Airport: 71% of flights on time. The other 29% are on this channel'],
    ['本台调查：87% 的市民认为飞机“应该在天上”', 'Our poll: 87% of residents think aircraft "belong in the sky"'],
    ['玻璃厂宣布招聘 400 人，称“对未来很有信心”', 'Glassworks hires 400, "very confident about the future"'],
    ['观景台门票售罄，纪念望远镜每人限购两副', 'Observation decks sold out. Souvenir binoculars limited to two each'],
    ['保险公司枫叶海上今日第三次修改“天空”一词的定义', 'Kaede Marine changes its definition of "sky" for the third time today'],
    ['天气：市区微风，局部地区有飞机', 'Weather: light wind, local aircraft'],
    ['摩天楼管理员提醒：高层会议请拉上窗帘，看了也没用', 'Tower managers advise top floors to close the blinds. Looking does not help'],
    ['拉面协会：连续九小时直播期间外卖增长 [[34%]]', 'Noodle association: deliveries up [[34%]] during nine hours of live coverage'],
  ];
  /* a disaster goes on: reports from the street, with numbers that grow */
  const MORE = {
    rain: [
      (f) => [`积水深度已达 [[${20 + Math.round(f.wt * 0.35)} 厘米]]，出租车改收船费`, `Water now [[${20 + Math.round(f.wt * 0.35)} cm]] deep. Taxis charge ferry rates`],
      () => ['机场：跑道积水，建议飞行员“像打水漂一样降落”', 'Airport: water on the runway. Pilots told to "land like a skipping stone"'],
      () => ['闪电击中观光塔避雷针，围观群众鼓掌', 'Lightning strikes the tower rod. Crowd applauds'],
    ],
    snow: [
      (f) => [`积雪厚度更新：[[${27 + Math.round(f.wt * 0.12)} 厘米]]，暖宝宝断货`, `Snow depth now [[${27 + Math.round(f.wt * 0.12)} cm]]. Hand warmers sold out`],
      () => ['跑道除冰车结冰，正在等待另一辆除冰车', 'De-icing truck frozen. Waiting for another de-icing truck'],
    ],
    typhoon: [
      () => ['记者在海边连线时被吹走，已在邻区找到，仍在连线', 'Reporter blown off the sea front. Found in the next ward, still live'],
      (f) => [`风速升至每秒 [[${62 + Math.min(18, Math.round(f.wt * 0.05))} 米]]，[[${f.n} 栋建筑]]受损`, `Gusts up to [[${62 + Math.min(18, Math.round(f.wt * 0.05))} m/s]]. [[${f.n} buildings]] damaged`],
      () => ['空中飞行物统计：招牌 312 块，雨伞 4,870 把，747 一架', 'Objects in the air: 312 signs, 4,870 umbrellas, one 747'],
    ],
    tornado: [
      (f) => [`龙卷风正经过${f.tw[0]}，所有人请立即进入地下室`, `Tornado now passing ${f.tw[1]}. Everybody to the basement, now`],
      (f) => [`龙卷风已卷走 [[${f.n} 栋建筑]]的一部分，气象厅：“它没有申报路线”`, `Tornado has taken parts of [[${f.n} buildings]]. Weather office: "It filed no route"`],
      () => ['一辆巴士在空中转了三圈后落地，乘客要求按里程退票', 'Bus makes three turns in the air and lands. Passengers want a refund by distance'],
    ],
    quake: [
      (f) => [`主震持续，倒塌建筑已达 [[${f.n} 栋]]，地面仍在开裂`, `Shaking goes on. [[${f.n} buildings]] down, ground still opening`],
      () => ['道路出现巨大裂缝，导航提示“前方道路已更新”', 'Huge cracks across the roads. Navigation says "the road ahead has been updated"'],
      () => ['余震警报：请远离玻璃幕墙和自称专家的人', 'Aftershocks expected. Stay away from glass fronts and self-made experts'],
      () => ['本台演播室吊灯掉落，主播继续播报，声音略高', 'Studio lamp has come down. Presenter carries on, slightly higher in pitch'],
    ],
    tsunami: [
      (f) => [`海水已涌入市区，[[${f.n} 栋建筑]]被淹或冲毁，请继续往高处走`, `The sea is in the city. [[${f.n} buildings]] flooded or gone. Keep going up`],
      () => ['直升机画面：汽车、集装箱和一座报刊亭正一起向北移动', 'From the air: cars, containers and one news-stand are moving north together'],
      () => ['机场跑道进水，下一班船何时起飞另行通知', 'Runway under water. Departure of the next boat to be announced'],
      () => ['高楼天台挤满避难市民，本台直升机正在接人', 'Rooftops full of people. Our helicopter is taking some on board'],
    ],
    doom: [
      (f) => [`陨石击中${f.tw[0]}附近，冲击波震碎数公里内的玻璃`, `Meteor strikes near ${f.tw[1]}. Blast breaks windows for kilometres`],
      () => ['请和家人待在一起。如果你正在天上，请留在天上', 'Stay with your family. If you are in the air, stay in the air'],
      (f) => [`城市南部失去联系。已知 [[${f.n} 栋建筑]]倒塌，实际数字远高于此`, `No word from the south of the city. [[${f.n} buildings]] known to be down. The real figure is far higher`],
      () => ['全球航班停飞。雷达上只剩一架客机：樱花 747', 'All flights grounded worldwide. One airliner left on the radar: Sakura 747'],
      () => ['主播：“我们会一直播到信号中断。如果您还在看，谢谢您。”', 'Presenter: "We stay on until the signal goes. If you are still watching, thank you."'],
      () => ['海岸线发回最后画面：海水正在退去', 'Last pictures from the coast: the sea is drawing back'],
      () => ['天空变成红色。天文台已停止更新网站', 'The sky has turned red. The observatory no longer updates its page'],
    ],
  };
  let iT = 9,
    wT = 26,
    lastI = -1,
    fT = {};
  /* called twice a second */
  const live = (d) => {
    const now = F.t;
    if (S.alive && !S.wreck && !F.crash) {
      const c = {
        h: S.pos.y - Math.max(City.top(S.pos.x, S.pos.z), 0),
        y: S.pos.y,
        v: S.V,
        vy: S.vel.y,
        k: Math.round(S.V * 3.6),
        gnd: S.gnd,
        b: Math.abs(S.bank()),
        bad: S.bad,
        fire: Jet.eng.some((e) => e.fire > 0) || S.hot[0] > 0 || S.hot[1] > 0,
      };
      c.m = Math.max(5, Math.round(c.h / 5) * 5);
      if (items.length < 3)
        for (const [k, gap, when, what] of FLY) {
          /* what is said about an airliner does not fit a fighter */
          if (!!Fj.on !== /^j_/.test(k)) continue;
          if (now < (fT[k] || 0) || !when(c)) continue;
          fT[k] = now + gap;
          c.w = where(S.pos.x, S.pos.z);
          const q = what(c);
          say(q[0], q[1], 1);
          break;
        }
    }
    /* the disaster */
    const wx = Wd.on;
    if (wx && MORE[wx]) {
      F.wt = (F.wt || 0) + d;
      if ((wT -= d) < 0 && items.length < 4) {
        wT = wx === 'doom' ? 9 + Math.random() * 6 : 12 + Math.random() * 9;
        const L = MORE[wx],
          i = (F.wi = ((F.wi ?? -1) + 1) % L.length),
          p = wx === 'tornado' && Wd.TO ? [Wd.TO.x, Wd.TO.y] : [S.pos.x + rn(-900, 900), S.pos.z + rn(-900, 900)],
          q = L[i]({ ...F, tw: where(...p) });
        say(q[0], q[1], i ? 0 : 1);
      }
    } else F.wt = 0;
    /* nothing going on: small talk, so that the station is always on air */
    if (!items.length && !(wx && wx !== 'rain' && wx !== 'snow')) {
      if ((iT -= d) < 0) {
        iT = 16 + Math.random() * 14;
        let i = lastI;
        while (i === lastI) i = (Math.random() * IDLE.length) | 0;
        lastI = i;
        say(...IDLE[i]);
      }
    } else iT = Math.max(iT, 9);
  };
  /* ---------- somebody reports something ---------- */
  /* one headline from another part of the game, told once a flight */
  Nw.tell = (k, z, e, p = 0) => {
    if (!F || !bar) return;
    F.gr = 1;
    once(k, z, e, p);
    F.gr = 0;
  };
  Nw.ev = (k, o = {}) => {
    if (!F || !bar) return;
    if (WX[k]) {
      if (k !== 'tsunami' || F.wx !== 'doom') F.wx = k;
      WX[k].forEach(([z, e], i) => plan([2, 21, 46, 80][i], () => (Wd.on === k || (k === 'tsunami' && Wd.SE.on)) && say(z, e, i ? 0 : 1)));
      if (k !== 'rain' && k !== 'snow')
        plan(62, () => {
          F.can += Math.round(rn(60, 140));
          say(`受天气影响，全国已取消 [[${F.can} 个航班]]`, `Weather: [[${F.can} flights]] cancelled nationwide`);
        });
      plan(12, () => photo('wx'));
    } else if (k === 'clear') {
      const n = Wd.felled?.() || 0;
      plan(4, () => n > 2 && say(`警报解除。本轮灾害共损毁 [[${n} 栋建筑]]`, `All clear. The disaster has cost the city [[${n} buildings]]`));
    } else if (k === 'crash') {
      F.crash = F.t || 0.01;
      F.why = o.why;
      F.v = o.v || 0;
      F.g = o.g || 0;
      F.lm = o.b || '';
      F.at = S.impact ? where(S.impact.pt.x, S.impact.pt.z) : null;
      F.can += Math.round(rn(70, 130));
      F.sh = -rn(9, 22);
      F.ix = -rn(1.4, 5.8);
      for (const [t, f] of STORY)
        plan(t, () => {
          const r = f(facts());
          if (r) say(r[0], r[1], t < 3 ? 1 : 0);
        });
    } else if (k === 'midair') {
      F.air++;
      once('air' + F.air, '两架飞机在空中相撞，管制员：“我说的是左边”', 'Two aircraft collide in mid-air. Controller: "I said your other left"', 1);
    }
  };
  /* ================= the figures ================= */
  /* without a crash nobody counts for us: houses that have lost a fifth */
  const count = () => {
    let n = 0,
      v = 0;
    const gs = new Set();
    for (const B of Bd.L) {
      if (gs.has(B.grp)) continue;
      gs.add(B.grp);
      let a = 0,
        l = 0;
      for (const T of B.grp) {
        const q = T.w * T.d * T.h;
        a += q;
        l += q * (1 - T.left / Math.max(1, T.n0));
      }
      v += l;
      if (l > a * 0.22) n++;
    }
    return { n, loss: v * 0.0011 };
  };
  const facts = () => {
    const f = { ...F, dum: 0 };
    for (const e of Gu.L || []) for (const g of e.G || []) if (g.st === 9) f.dum++;
    return f;
  };
  const look = () => {
    const c = F.crash && G.cost?.(),
      q = c || count();
    F.n = Math.max(F.n, q.n);
    F.loss = Math.max(F.loss, q.loss * 666667);
    if (c) {
      F.cars = Math.max(F.cars, c.cars);
      F.far = Math.max(F.far, c.far);
      F.folk = Math.max(F.folk, Str.count());
    }
    for (const s of [3, 10, 25, 60])
      if (F.n >= s && (F.crash ? F.t - F.crash > 12 : 1))
        once('n' + s, `倒塌或严重受损的建筑增至 [[${F.n} 栋]]`, `Buildings destroyed or badly damaged: [[${F.n}]] and rising`);
    /* landmarks */
    for (const o of Br.L) {
      const k = String(o.id).startsWith('mall') ? 'mall' : o.id,
        N = NAME[k];
      if (!N || !o.hit || !o.st) continue;
      let l = 0,
        down = 0;
      for (let i = 0; i < o.st.length; i += 3) if (o.st[i]) (l++, o.st[i] > 1 && down++);
      l /= Math.ceil(o.st.length / 3);
      down /= Math.ceil(o.st.length / 3);
      const m = F.marks[k] || 0;
      if (l > 0.02 && m < 1) {
        F.marks[k] = 1;
        say(`[[${N[0]}]]遭撞击受损，纪念品商店照常营业`, `[[${N[1][0].toUpperCase() + N[1].slice(1)}]] hit and damaged. Gift shop remains open`, 1);
      } else if (l > 0.38 && m < 2) {
        F.marks[k] = 2;
        say(`[[${N[0]}正在倒塌]]，请附近市民立即离开`, `[[${N[1][0].toUpperCase() + N[1].slice(1)} is coming down]]. Leave the area at once`, 1);
      } else if (down > 0.38 && m < 3) {
        F.marks[k] = 3;
        say(`[[${N[0]}]]已不复存在，明信片价格上涨三倍`, `[[${N[1][0].toUpperCase() + N[1].slice(1)}]] is no more. Postcards triple in price`, 1);
      }
    }
    /* a span that is gone: over water it is a bridge, on land a viaduct */
    let wet = 0,
      dry = 0;
    for (const W of St.D) for (const q of W.sp) if (q.st) City.cls((q.a.x + q.b.x) / 2, (q.a.z + q.b.z) / 2) < 1 ? wet++ : dry++;
    if (wet) once('br', '一座桥梁垮塌，导航软件仍建议直行', 'Bridge down. Navigation apps still recommend straight ahead', 1);
    if (dry) once('vi', '高架路段断裂，交警建议改走地面，地面建议改天再来', 'Viaduct collapsed. Police advise the street below. The street below advises tomorrow', 1);
  };
  /* ================= pictures ================= */
  const PW = 1280;
  let want = '';
  const photo = (k) => {
    want = k;
  };
  const grab = () => {
    const c = Fx.R?.domElement;
    if (!c || !c.width) return null;
    const o = document.createElement('canvas');
    o.width = PW;
    o.height = Math.round((PW * 9) / 16);
    /* the middle of the picture in 16 to 9 */
    const r = Math.min(c.width / 16, c.height / 9),
      w = r * 16,
      h = r * 9;
    o.getContext('2d').drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, o.width, o.height);
    return o;
  };
  /* right after the picture has been drawn */
  Nw.shot = () => {
    if (!want || !F) return;
    const p = grab();
    if (p) F.ph.push({ k: want, c: p });
    if (F.ph.length > 5) F.ph.splice(1, 1);
    want = '';
  };
  /* ================= every picture ================= */
  let lt = 0,
    bT = 0,
    w0 = 0,
    vT = 3,
    seen = null;
  Nw.step = (dt) => {
    if (!F || !bar) return;
    const c = G.ctx?.() || {};
    if (c.mode === 'menu' || c.mode === 'load' || c.game === 'test') return show(!1);
    F.t += dt;
    if (S.wreck && !c.rep && S.impact && seen !== S.impact) {
      seen = S.impact;
      if (!F.crash) Nw.ev('crash', { why: S.why, v: S.impact.v * 3.6, g: S.impact.g });
      plan(0.7, () => photo('a'));
      plan(2.6, () => photo('b'));
      plan(9, () => photo('c'));
    }
    for (let i = F.q.length - 1; i >= 0; i--)
      if (F.q[i][0] <= F.t) {
        const f = F.q[i][1];
        F.q.splice(i, 1);
        f();
      }
    if ((vT -= dt) < 0) {
      live(0.5 - vT);
      vT = 0.5;
    }
    if ((lt -= dt) < 0) {
      lt = 2;
      if (S.wreck || Wd.on || Bd.L.length || Br.L.some((o) => o.hit)) look();
      if (F.crash) {
        F.can += Math.random() < 0.3 ? Math.round(rn(1, 6)) : 0;
        F.sh = Math.max(-64, F.sh - Math.random() * 0.4);
      }
    }
  };
  /* the roll itself runs in real time, also in slow motion, and stands still in a pause */
  Nw.view = (dt) => {
    if (!bar) return;
    const c = G.ctx?.() || {};
    if (up && (c.hide || c.mode === 'menu')) show(!1);
    if (!items.length) {
      if (up && (quiet += dt) > 5) show(!1);
      return;
    }
    if (!up) show(!0);
    if ((bT -= dt) < 0) {
      bT = 1;
      w = run.parentNode.clientWidth || 900;
      const z = zh(),
        d = new Date();
      tag.textContent = z ? '汐风快讯' : 'SHIOKAZE LIVE';
      const h = d.getHours();
      clk.textContent = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
    }
    x -= dt * Math.min(170, 74 + 13 * items.length);
    const a = items[0];
    if (!a.w) a.w = a.d.offsetWidth;
    if (x < -a.w) {
      x += a.w;
      a.d.remove();
      items.shift();
      if (!items.length) quiet = 0;
    }
    run.style.transform = `translateX(${x.toFixed(1)}px)`;
    /* the button on the crash card */
    if (S.wreck !== w0) {
      w0 = S.wreck;
    }
  };
  Nw.reset = () => {
    F = fresh();
    F.L = Nw.L = [];
    items.length = 0;
    want = '';
    seen = null;
    x = quiet = lt = 0;
    iT = 9;
    wT = 26;
    vT = 3;
    fT = {};
    if (run) run.textContent = '';
    if (bar) show(!1);
    if ($('np')) $('np').hidden = !0;
  };
  /* ================= the paper ================= */
  const W = 1500,
    H = 2120,
    INK = '#1b1814',
    SF = '"Noto Serif SC","Songti SC","STSong","Noto Serif CJK SC",SimSun,"Times New Roman",Georgia,serif',
    LF = 'Georgia,"Times New Roman","Songti SC","Noto Serif CJK SC",SimSun,serif',
    NO = '，。、；：？！”’）》…,.;:?!)';
  /* lines of a text, justified; returns y after the last one */
  const lines = (g, s, w) => {
    const L = [];
    for (const p of s.split('\n')) {
      const T = zh() ? p.match(/[A-Za-z0-9.,%$+-]+|\s|./gu) || [] : p.split(/(?<=\s)/);
      let l = [],
        n = 0,
        ind = 1;
      const mx = () => w - (ind ? (zh() ? 2 : 1.2) * parseFloat(g.font.match(/([\d.]+)px/)[1]) : 0);
      for (const t of T) {
        const q = g.measureText(t.trimEnd() || t).width,
          f = g.measureText(t).width;
        if (n + q > mx() && l.length && !NO.includes(t)) {
          /* no line begins with a stop or ends with an opening quote */
          const c = /[“‘（《]/.test(l.at(-1)) ? l.pop() : '';
          L.push({ l, n: g.measureText(l.join('').trimEnd()).width, ind, full: 1 });
          l = c ? [c] : [];
          n = c ? g.measureText(c).width : 0;
          ind = 0;
          if (!t.trim()) continue;
        }
        l.push(t);
        n += f;
      }
      if (l.length) L.push({ l, n, ind, full: 0 });
    }
    return L;
  };
  const put = (g, q, x, y, w, sz) => {
    const o = q.ind ? (zh() ? 2 : 1.2) * sz : 0;
    if (!q.full) return g.fillText(q.l.join(''), x + o, y);
    const l = q.l.slice();
    while (l.length && !l.at(-1).trim()) l.pop();
    const tot = l.reduce((a, t, i) => a + g.measureText(i === l.length - 1 ? t.trimEnd() : t).width, 0),
      gap = (w - o - tot) / Math.max(1, l.length - 1);
    let X = x + o;
    l.forEach((t, i) => {
      g.fillText(t, X, y);
      X += g.measureText(t).width + Math.min(gap, sz * 0.6);
      void i;
    });
  };
  /* a story poured into columns: [x, y, w, h] each */
  const pour = (g, s, cols, sz, lh = 1.52, font = LF, wt = '') => {
    g.font = `${wt} ${sz}px ${font}`;
    g.fillStyle = INK;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    let c = 0,
      y = cols[0][1] + sz;
    const L = lines(g, s, cols[0][2]);
    for (const q of L) {
      if (y > cols[c][1] + cols[c][3]) {
        if (++c >= cols.length) return null;
        y = cols[c][1] + sz;
      }
      put(g, q, cols[c][0], y, cols[c][2], sz);
      y += sz * lh;
    }
    return y;
  };
  /* a headline as large as its place allows, one or two lines */
  const head = (g, s, x, y, w, mx, two = 1, al = 'left') => {
    const f = (z) => (g.font = `900 ${z}px ${SF}`);
    let z = mx,
      A = [s];
    f(z);
    if (g.measureText(s).width > w) {
      const cut = () => {
        /* at a comma, else in the middle */
        const c = [...s.matchAll(zh() ? /[，：]/g : /\s/g)].map((m) => m.index + 1);
        let b = 0,
          e = 1e9;
        for (const i of c) {
          const q = Math.abs(g.measureText(s.slice(0, i)).width - g.measureText(s.slice(i)).width);
          if (q < e) {
            e = q;
            b = i;
          }
        }
        if (!b || (zh() && e > g.measureText(s).width * 0.5)) b = Math.ceil(s.length / 2);
        return [s.slice(0, b).trim().replace(/，$/, ''), s.slice(b).trim()];
      };
      if (two && g.measureText(s).width > w * 1.25) A = cut();
      while (z > 18 && Math.max(...A.map((t) => g.measureText(t).width)) > w) f(--z);
    }
    g.fillStyle = INK;
    g.textBaseline = 'alphabetic';
    g.textAlign = al;
    for (const t of A) {
      y += z * 1.06;
      g.fillText(t, al === 'center' ? x + w / 2 : x, y);
      y += z * 0.08;
    }
    return y + z * 0.12;
  };
  const rule = (g, x0, y, x1, t = 1.5) => {
    g.fillStyle = INK;
    g.fillRect(x0, y - t / 2, x1 - x0, t);
  };
  /* a photograph as newsprint takes it: a little flat, warm, with the grain of the screen */
  const print = (g, c, x, y, w, h) => {
    const r = Math.min(c.width / w, c.height / h),
      sw = w * r,
      sh = h * r;
    g.save();
    g.filter = 'saturate(.82) contrast(1.06) sepia(.13) brightness(1.04)';
    g.drawImage(c, (c.width - sw) / 2, (c.height - sh) / 2, sw, sh, x, y, w, h);
    g.restore();
    g.save();
    g.globalAlpha = 0.09;
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = (print.p ??= (() => {
      const d = document.createElement('canvas');
      d.width = d.height = 6;
      const q = d.getContext('2d');
      q.fillStyle = '#2a2018';
      for (const [a, b] of [
        [1.5, 1.5],
        [4.5, 4.5],
      ]) {
        q.beginPath();
        q.arc(a, b, 1.15, 0, 7);
        q.fill();
      }
      return g.createPattern(d, 'repeat');
    })());
    g.fillRect(x, y, w, h);
    g.restore();
    g.strokeStyle = '#1b181466';
    g.lineWidth = 1;
    g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  };
  const cap = (g, s, x, y, w) => {
    g.font = `italic 21px ${LF}`;
    g.fillStyle = '#4a443c';
    g.textAlign = 'left';
    let yy = y;
    for (const q of lines(g, s, w)) {
      q.ind = 0;
      g.fillText(q.l.join('').trim(), x, yy);
      yy += 27;
    }
    return yy;
  };
  const words = () => {
    const f = facts(),
      z = zh(),
      wx = f.wx,
      lost = Object.keys(f.marks).filter((k) => f.marks[k] > 1),
      N = lost.length ? NAME[lost[0]] : null,
      kmh = cm(f.v || S.V * 3.6),
      T = (a, b) => (z ? a : b);
    let h, d, b;
    if (f.crash) {
      if (N) h = T(`747 撞毁${N[0]}`, `747 brings down ${N[1]}`);
      else if (wx === 'doom') h = T('世界末日，仍有航班准点', 'World ends; one flight still on time');
      else if (f.n >= 12) h = T(`一架 747，${f.n} 栋楼`, `One 747, ${f.n} buildings`);
      else
        h = pick(
          {
            sea: [T('747 坠海，潮水上涨', '747 falls into the sea, tide rises')],
            air: [T('747 在空中散架', '747 comes apart in the sky')],
            hard: [T('落地过猛，747 一折为二', 'Hard landing breaks 747 in two')],
            gnd: [T('747 坠落市区，全城震动', '747 falls on the city'), T('最后一程：747 停在了街上', '747 parks in the street')],
          }[f.why] || [T('747 撞楼，天际线改写', '747 redraws the skyline'), T('747 与高楼互不相让', '747 and tower fail to agree')],
        );
      d = T(
        `时速 ${kmh} 公里撞击，${f.n} 栋建筑、${f.cars} 辆汽车受损；损失估计 ${usd(f.loss)}`,
        `Impact at ${kmh} km/h; ${f.n} building${f.n === 1 ? '' : 's'} and ${f.cars} vehicles damaged; bill put at ${usd(f.loss)}`,
      );
    } else {
      h = T('全城灾后清点损失', 'City counts the cost');
      d = T(`${f.n} 栋建筑受损，损失估计 ${usd(f.loss)}`, `${f.n} buildings damaged, bill put at ${usd(f.loss)}`);
    }
    const G0 = Math.round(f.g || 0);
    b = T(
      `本报讯　昨天，一架执行观光任务的樱花航空 747 客机${{ sea: '坠入海湾', air: '在城市上空解体', hard: '在跑道上折断', gnd: '坠落在市区' }[f.why] || '撞入市区建筑'}，撞击时速 ${kmh} 公里${G0 ? `，机体瞬间承受 ${G0} 个 G` : ''}。调查人员说，这一数字“远高于说明书上的建议”。\n${f.n ? `截至本报付印，已有 ${f.n} 栋建筑倒塌或严重受损。` : '奇迹般地，没有建筑倒塌。'}${f.cars ? `${f.cars} 辆汽车报废，其中多数当时正在合法停放。` : ''}${f.far > 50 ? `最远的一块碎片落在 ${cm(f.far)} 米外。` : ''}\n${f.folk + f.dum ? `共有 ${f.folk + f.dum} 名碰撞假人受伤，全部情绪稳定，部分需要更换膝关节。` : '机上与地面的碰撞假人均无大碍。'}医院发言人提醒市民不要自行拧紧亲友。\n樱花航空股价下跌 ${Math.abs(f.sh).toFixed(1)}%。公司在一份只有一句话的声明中表示：“飞机已经抵达。”\n一名目击者说，他先看到飞机的影子，然后看到飞机，最后看到自己的早餐。“我以为它会拉起来，”他说，“它也许也是这么以为的。”\n交通大臣承诺彻查，并要求相关部门“在下班之前”找出责任人。`,
      `A Sakura Air 747 on a sightseeing flight ${{ sea: 'came down in the bay', air: 'broke up above the city', hard: 'broke its back on the runway', gnd: 'fell on the city' }[f.why] || 'flew into the city centre'} yesterday at ${kmh} km/h${G0 ? `, loading the airframe with ${G0} g` : ''}. Investigators called the figure "well above what the manual suggests".\n${f.n ? `By the time this paper went to press ${f.n} building${f.n === 1 ? ' was' : 's were'} down or badly damaged.` : 'By some miracle no building came down.'} ${f.cars ? `${f.cars} vehicles were written off, most of them legally parked.` : ''} ${f.far > 50 ? `The farthest piece was picked up ${cm(f.far)} metres away.` : ''}\n${f.folk + f.dum ? `${f.folk + f.dum} crash-test dummies were hurt. All are in good spirits; some need new knees.` : 'None of the crash-test dummies on board or on the ground came to harm.'} A hospital spokesman asked the public not to tighten relatives at home.\nShares in Sakura Air lost ${Math.abs(f.sh).toFixed(1)} per cent. In a statement of one sentence the company said: "The aircraft has arrived."\nOne witness saw the shadow first, then the aircraft, then his breakfast. "I thought it would pull up," he said. "Perhaps it thought so too."\nThe transport minister promised a full inquiry and asked for somebody to be found responsible "before the end of office hours".`,
    );
    const w2 = {
      rain: [T('暴雨如注，地铁站变泳池', 'Metro stations turn into pools'), T('气象厅测得一小时降水 118 毫米。雨伞店主表示这是他一生中最好的一天，也是最后一天有货的一天。', 'The weather office measured 118 mm in an hour. An umbrella dealer called it the best day of his life, and the last with anything in stock.')],
      snow: [T('大雪封城，雪人超过居民', 'Snowmen outnumber residents'), T('市中心积雪 27 厘米。扫雪车全部出动，两辆至今未归。市民被要求在寻找汽车前先确认挖的是自己的车。', 'The centre lies under 27 cm. All ploughs are out; two have not come back. Residents are asked to make sure the car they dig out is their own.')],
      typhoon: [T('台风过境，招牌飞行四公里', 'Shop sign flies four kilometres'), T('最大阵风每秒 62 米。多台塔吊倒塌。一块拉面店招牌在邻市平稳着陆，管制员称赞其进近“教科书一般”。', 'Gusts reached 62 metres a second and brought down several cranes. A noodle shop sign landed softly in the next town; controllers praised a "textbook approach".')],
      tornado: [T('龙卷风穿城，屋顶互换', 'Tornado swaps roofs'), T('龙卷风以每小时 60 公里穿过市区。两户邻居的屋顶互相交换，双方都表示比原来的好看。', 'A tornado crossed the city at 60 km/h. Two neighbours found their roofs exchanged. Both prefer the new one.')],
      quake: [T('8.3 级强震，大地开裂', 'Magnitude 8.3 opens the ground'), T('震源深度 12 公里。地质学家说他们早已预测到这次地震，只是没有说是哪一天。余震可能持续数周，家具请靠墙放平。', 'The quake struck at a depth of 12 km. Geologists say they had predicted it, only without a date. Aftershocks may go on for weeks; keep furniture lying down.')],
      tsunami: [T('海啸登陆，游船驶入商业街', 'Excursion boat in high street'), T('十五米高的巨浪越过海堤，把船只、汽车和一座售票亭带进市区。售票亭继续营业，票价不变。', 'A wave of fifteen metres crossed the sea wall and carried boats, cars and a ticket booth into town. The booth stayed open. Prices unchanged.')],
      doom: [T('末日专版见第 2 至 48 页', 'End of the world: pages 2 to 48'), T('流星、地裂与巨浪同日到来。政府呼吁市民保持冷静，并按时缴纳本季度的水费。订阅用户可申请按比例退款。', 'Meteors, chasms and a great wave arrived on the same day. The government asks for calm and for the water bill to be paid on time. Subscribers may apply for a partial refund.')],
    }[wx] || [T('调查委员会找不到会议室', 'Board of inquiry has no room'), T('事故调查委员会昨天成立，首次会议因为会议室已不存在而推迟。委员们在停车场宣读了议程，随后发现停车场也在调查范围之内。', 'The board of inquiry was formed yesterday. Its first meeting was put off because the meeting room no longer exists. Members read the agenda in the car park, then learned that the car park is part of the inquiry.')];
    return { f, h, d, b, w2 };
  };
  const ADS = () =>
    zh()
      ? [
          ['二手飞机', '747 一架，里程少，左翼需自取。价格面议，概不退换。', '电话打不通即为售出'],
          ['枫叶海上保险', '什么都保，飞机除外。\n现在也不保楼。', '第 3 条款另行通知'],
          ['碰撞假人招聘', '包吃住（无需吃），无需经验，关节齐全者优先。', '面试请自带安全带'],
          ['高桥玻璃行', '本周特惠：整栋起订。二十四小时上门。', '我们看着您长大，也看着它碎'],
        ]
      : [
          ['FOR SALE', '747, low mileage, left wing to be collected by buyer. No returns.', 'If nobody answers, it is sold'],
          ['KAEDE MARINE', 'We insure everything except aircraft.\nAnd, as of today, buildings.', 'See clause 3, to follow'],
          ['DUMMIES WANTED', 'Board and lodging (no board needed). No experience. All joints preferred.', 'Interviews: bring your own seat belt'],
          ['TAKAHASHI GLASS', 'This week only: whole buildings. Fitted day and night.', 'We have seen it all break'],
        ];
  const press = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d'),
      z = zh(),
      T = (a, b) => (z ? a : b),
      Q = words(),
      f = Q.f,
      X0 = 70,
      X1 = W - 70,
      cw = X1 - X0;
    /* the sheet: warm, a little uneven, folded once across */
    g.fillStyle = '#f1ebdc';
    g.fillRect(0, 0, W, H);
    const r = RNG(77);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.5 ? '#8c7a5a10' : '#ffffff1e';
      g.fillRect(r() * W, r() * H, 1 + r() * 26, 1 + r() * 1.5);
    }
    for (const [a, b, q] of [
      [0, 90, '#6b573822'],
      [W, W - 90, '#6b573822'],
    ]) {
      const l = g.createLinearGradient(a, 0, b, 0);
      l.addColorStop(0, q);
      l.addColorStop(1, '#6b573800');
      g.fillStyle = l;
      g.fillRect(0, 0, W, H);
    }
    /* masthead */
    const now = new Date(),
      D0 = z ? `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日　星期${'日一二三四五六'[now.getDay()]}` : now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    g.fillStyle = INK;
    g.textBaseline = 'alphabetic';
    const sm = (s, x, y, al, sz = 22, it = '') => {
      g.font = `${it} ${sz}px ${LF}`;
      g.textAlign = al;
      g.fillStyle = INK;
      g.fillText(s, x, y);
    };
    sm(T('第 74,700 号', 'No. 74,700'), X0, 66, 'left');
    sm(D0, W / 2, 66, 'center');
    sm(T('售价 200 日元，今日免费', '200 yen, free today'), X1, 66, 'right');
    rule(g, X0, 82, X1, 1.5);
    g.textAlign = 'center';
    g.font = z ? `900 158px ${SF}` : `900 126px "Times New Roman",Georgia,serif`;
    if (z) {
      const s = '汐风日报',
        st = 214;
      [...s].forEach((q, i) => g.fillText(q, W / 2 + (i - 1.5) * st, 226));
    } else g.fillText('The Shiokaze Times', W / 2, 210, cw);
    /* ears on both sides */
    if (z) {
      const e = (x, a, b, q) => {
        g.lineWidth = 2;
        g.strokeStyle = INK;
        g.strokeRect(x, 112, 206, 118);
        g.textAlign = 'center';
        g.font = `900 25px ${SF}`;
        g.fillText(a, x + 103, 148);
        g.font = `21px ${LF}`;
        g.fillText(b, x + 103, 181);
        g.fillText(q, x + 103, 211);
      };
      const WN = { rain: '特大暴雨', snow: '大雪', typhoon: '超强台风', tornado: '龙卷风', quake: '晴，有震', tsunami: '晴，转水', doom: '末日' };
      e(X0, '今日天气', WN[f.wx] || '多云', { doom: '最高 1200℃' }[f.wx] || '7℃ 到 14℃');
      e(X1 - 206, '飞行指数', f.crash ? '不宜' : '一般', T('宜地铁', ''));
    }
    rule(g, X0, 250, X1, 5);
    rule(g, X0, 258, X1, 1.5);
    /* headline and deck */
    let y = head(g, Q.h, X0, 262, cw, z ? 168 : 150, 1, 'center');
    g.font = `${z ? '' : 'italic '}${z ? 33 : 34}px ${LF}`;
    let dz = z ? 33 : 34;
    while (g.measureText(Q.d).width > cw && dz > 18) g.font = `${z ? '' : 'italic '}${--dz}px ${LF}`;
    g.textAlign = 'center';
    g.fillText(Q.d, W / 2, y + (z ? 32 : 44));
    y += z ? 56 : 68;
    rule(g, X0, y, X1, 1.5);
    y += 18;
    /* the picture, and beside it the figures */
    const P = f.ph,
      main = P.find((p) => p.k === 'now') || P.find((p) => p.k === 'b') || P.at(-1),
      sec = P.filter((p) => p !== main).at(-1),
      side = 322,
      pw = cw - side - 28,
      ph = Math.round(pw * 0.6);
    if (main) print(g, main.c, X0, y, pw, ph);
    const yc = cap(g, f.crash ? T(`撞击后几秒的现场。图／本报摄影记者，站得太近`, 'The scene seconds after impact. Photo: staff, standing too close') : T('灾害中的市区。图／本报记者', 'The city during the disaster. Photo: staff'), X0, y + ph + 27, pw);
    {
      const x = X0 + pw + 28,
        R = [
          [T('受损建筑', 'Buildings'), cm(f.n)],
          [T('报废车辆', 'Vehicles'), cm(f.cars)],
          [T('受伤假人', 'Dummies hurt'), cm(f.folk + f.dum)],
          f.crash && [T('撞击速度', 'Impact speed'), cm(f.v) + ' km/h'],
          f.far > 1 && [T('最远碎片', 'Farthest piece'), cm(f.far) + ' m'],
          [T('取消航班', 'Flights cancelled'), cm(f.can)],
          f.crash && [T('樱花航空股价', 'Sakura Air shares'), f.sh.toFixed(1) + '%'],
        ].filter(Boolean);
      g.fillStyle = INK;
      g.fillRect(x, y, side, 46);
      g.fillStyle = '#f1ebdc';
      g.font = `900 25px ${SF}`;
      g.textAlign = 'center';
      g.fillText(T('数字看事故', 'THE FIGURES'), x + side / 2, y + 32);
      const st = (ph - 46 - 150) / R.length;
      let yy = y + 46;
      for (const [a, b] of R) {
        g.fillStyle = INK;
        g.textAlign = 'left';
        g.font = `22px ${LF}`;
        g.fillText(a, x, yy + st * 0.62);
        g.textAlign = 'right';
        g.font = `900 ${b.length > 9 ? 28 : 36}px ${SF}`;
        g.fillText(b, x + side, yy + st * 0.66);
        yy += st;
        rule(g, x, yy, x + side, 1);
      }
      g.textAlign = 'left';
      g.font = `22px ${LF}`;
      g.fillText(T('估计损失', 'Estimated damage'), x, yy + 38);
      g.fillStyle = '#9c1c22';
      let s = 58;
      const t = usd(f.loss);
      do g.font = `900 ${s--}px ${SF}`;
      while (g.measureText(t).width > side);
      g.fillText(t, x, yy + 106);
    }
    y = Math.max(yc, y + ph + 40) + 4;
    rule(g, X0, y, X1, 1.5);
    y += 20;
    /* the story in three columns, the second story in the fourth */
    const n = 4,
      gp = 30,
      co = (cw - gp * (n - 1)) / n,
      ad = 208,
      yb = H - 64 - ad - 34,
      hh = yb - y,
      bx = (i) => X0 + i * (co + gp);
    for (let i = 1; i < n; i++) {
      g.fillStyle = '#1b181455';
      g.fillRect(bx(i) - gp / 2, y, 1, hh);
    }
    let sz = z ? 25 : 24;
    /* measured first, so that the three columns end together */
    for (; sz > 15; sz -= 0.5) {
      g.font = `${sz}px ${LF}`;
      const l = lines(g, Q.b, co).length * sz * 1.5;
      if (l < hh * 3 - sz * 5) break;
    }
    g.font = `${sz}px ${LF}`;
    const lh = Math.min(1.56, (hh * 3 - sz * 4) / (lines(g, Q.b, co).length * sz)),
      hc = Math.min(hh, (Math.ceil(lines(g, Q.b, co).length / 3) + 0.2) * sz * lh);
    pour(g, Q.b, [0, 1, 2].map((i) => [bx(i), y, co, hc]), sz, lh);
    {
      const x = bx(3);
      let yy = y - 8;
      yy = head(g, Q.w2[0], x, yy, co, z ? 44 : 38, 1);
      if (sec) {
        const h2 = Math.round(co * 0.62);
        print(g, sec.c, x, yy + 6, co, h2);
        yy += h2 + 20;
      }
      yy = (pour(g, Q.w2[1], [[x, yy, co, yb - yy]], z ? 23 : 22, 1.5) || yb) + 4;
      /* what the shares did, drawn by hand as papers do */
      if (f.crash && yb - yy > 170) {
        const gh = Math.min(210, yb - yy - 12),
          y0 = yb - gh;
        g.fillStyle = '#e6dec9';
        g.fillRect(x, y0, co, gh);
        g.fillStyle = INK;
        g.textAlign = 'left';
        g.font = `900 22px ${SF}`;
        g.fillText(T('樱花航空股价', 'Sakura Air shares'), x + 12, y0 + 30);
        g.textAlign = 'right';
        g.fillStyle = '#9c1c22';
        g.fillText(f.sh.toFixed(1) + '%', x + co - 12, y0 + 30);
        g.strokeStyle = '#1b181433';
        g.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
          g.beginPath();
          g.moveTo(x + 12, y0 + 52 + ((gh - 82) * i) / 3);
          g.lineTo(x + co - 12, y0 + 52 + ((gh - 82) * i) / 3);
          g.stroke();
        }
        g.strokeStyle = '#9c1c22';
        g.lineWidth = 3.5;
        g.lineJoin = 'round';
        g.beginPath();
        const R2 = RNG(9);
        for (let i = 0; i <= 40; i++) {
          const t = i / 40,
            v = t < 0.42 ? 0.06 + 0.05 * Math.sin(i * 0.9) * R2() : mix(0.1, 0.93, 1 - Math.exp(-(t - 0.42) * 9)) + (R2() - 0.5) * 0.09;
          g[i ? 'lineTo' : 'moveTo'](x + 12 + (co - 24) * t, y0 + 52 + (gh - 82) * clamp(v, 0, 1));
        }
        g.stroke();
        g.font = `17px ${LF}`;
        g.fillStyle = '#4a443c';
        g.textAlign = 'left';
        g.fillText(T('开盘', 'open'), x + 12, yb - 9);
        g.textAlign = 'right';
        g.fillText(T('现在', 'now'), x + co - 12, yb - 9);
      }
    }
    /* what is left under the story: the ticker of the day */
    if (hh - hc > 120) {
      const x0 = bx(0),
        w3 = co * 3 + gp * 2;
      let yy = y + hc + 22;
      g.fillStyle = '#f1ebdc';
      g.fillRect(x0, yy - 10, w3, yb - yy + 10);
      rule(g, x0, yy, x0 + w3, 4);
      g.fillStyle = INK;
      g.textAlign = 'left';
      g.font = `900 27px ${SF}`;
      g.fillText(T('昨日快讯', 'As it happened'), x0, yy + 36);
      yy += 50;
      const w1 = (w3 - gp) / 2,
        L = f.L.slice()
          .reverse()
          .filter((q) => (z ? q.z : q.e).length > 8);
      let c = 0,
        q = yy;
      for (const it of L) {
        g.font = `${z ? 21 : 20}px ${LF}`;
        const s = z ? it.z : it.e,
          m = lines(g, s, w1 - 24);
        if (q + m.length * 29 + 8 > yb) {
          if (++c > 1) break;
          q = yy;
          if (q + m.length * 29 + 8 > yb) break;
        }
        const x = x0 + c * (w1 + gp);
        g.fillStyle = '#9c1c22';
        g.fillRect(x, q + 9, 8, 8);
        g.fillStyle = INK;
        g.textAlign = 'left';
        for (const k of m) {
          k.ind = 0;
          g.fillText(k.l.join('').trim(), x + 22, q + 20);
          q += 29;
        }
        q += 9;
      }
    }
    /* small ads */
    const ay = H - 64 - ad,
      A = ADS(),
      aw = (cw - 3 * 18) / 4;
    A.forEach(([a, b, q], i) => {
      const x = X0 + i * (aw + 18);
      g.lineWidth = i % 2 ? 1.5 : 4;
      g.strokeStyle = INK;
      g.strokeRect(x + 1, ay, aw - 2, ad);
      if (i % 2) g.strokeRect(x + 6, ay + 5, aw - 12, ad - 10);
      if (i === 2) {
        g.fillStyle = INK;
        g.fillRect(x + 1, ay, aw - 2, 52);
      }
      g.fillStyle = i === 2 ? '#f1ebdc' : INK;
      g.textAlign = 'center';
      let s = 31;
      do g.font = `900 ${s--}px ${SF}`;
      while (g.measureText(a).width > aw - 26);
      g.fillText(a, x + aw / 2, ay + 38);
      pour(g, b, [[x + 18, ay + 58, aw - 36, 98]], 21, 1.36);
      g.font = `italic 18px ${LF}`;
      g.textAlign = 'center';
      g.fillStyle = '#4a443c';
      let k = 18;
      while (g.measureText(q).width > aw - 24 && k > 11) g.font = `italic ${--k}px ${LF}`;
      g.fillText(q, x + aw / 2, ay + ad - 16);
    });
    rule(g, X0, H - 46, X1, 1.5);
    sm(T('汐风日报社印行　本报所有人物、公司和飞机均属虚构，损失除外', 'Printed by the Shiokaze Press. All persons, companies and aircraft are invented. The damage is not'), W / 2, H - 20, 'center', 18);
    /* the fold */
    const l = g.createLinearGradient(0, H / 2 - 26, 0, H / 2 + 26);
    l.addColorStop(0, '#5a472a00');
    l.addColorStop(0.48, '#5a472a1c');
    l.addColorStop(0.52, '#ffffff30');
    l.addColorStop(1, '#ffffff00');
    g.fillStyle = l;
    g.fillRect(0, H / 2 - 26, W, 52);
    return c;
  };
  Nw.press = press;
  /* ---------- the page over the game ---------- */
  let sheet = null;
  const open = () => {
    if (!F) return;
    if (!F.ph.length) return now(open);
    look();
    sheet = press();
    let b = $('np');
    if (!b) {
      b = document.createElement('div');
      b.id = 'np';
      document.body.append(b);
      b.onclick = (e) => {
        if (e.target === b) b.hidden = !0;
      };
      addEventListener(
        'keydown',
        (e) => {
          if (b.hidden) return;
          if (e.key === 'Escape' || e.key === 'Enter') b.hidden = !0;
          e.stopImmediatePropagation();
          e.preventDefault();
        },
        !0,
      );
    }
    const z = zh(),
      s = document.createElement('div');
    s.className = 'b';
    for (const [k, t, f] of [
      ['p', z ? '保存图片' : 'Save picture', save],
      ['', z ? '换成现在的画面' : 'Use this view', () => now(open)],
      ['', z ? '关闭' : 'Close', () => (b.hidden = !0)],
    ]) {
      const q = document.createElement('button');
      if (k) q.className = k;
      q.textContent = t;
      q.onclick = f;
      s.append(q);
    }
    const m = document.createElement('small');
    m.textContent = z ? '先把镜头转到满意的角度，再点“换成现在的画面”，头版照片就会换掉。' : 'Turn the camera to the best angle first, then use it for the front page.';
    s.append(m);
    b.replaceChildren(sheet, s);
    b.hidden = !1;
    b.scrollTop = 0;
  };
  Nw.open = open;
  /* the picture that is on the screen at this moment */
  const now = (f) => {
    F.ph = F.ph.filter((p) => p.k !== 'now');
    want = 'now';
    const t = performance.now(),
      w = () => {
        if (!want || performance.now() - t > 1500) {
          want = '';
          if (F.ph.length) f();
        } else requestAnimationFrame(w);
      };
    requestAnimationFrame(w);
  };
  const save = () =>
    sheet?.toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a'),
        u = URL.createObjectURL(b);
      a.href = u;
      a.download = (zh() ? '汐风日报' : 'Shiokaze-Times') + '-' + new Date().toISOString().slice(0, 10) + '.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
      Snd.click?.();
    }, 'image/png');
  Nw.init = () => {
    build();
    Nw.reset();
    /* one more button on the crash card */
    const h = $('home');
    if (h && !$('paper')) {
      const b = document.createElement('button');
      b.id = 'paper';
      b.hidden = !0;
      b.onclick = () => {
        b.blur();
        open();
      };
      h.before(b);
      new MutationObserver(() => {
        b.hidden = !S.wreck || G.ctx?.().game === 'test';
        b.textContent = zh() ? '看报纸' : 'Front page';
      }).observe($('card'), { attributes: !0 });
    }
  };
}
