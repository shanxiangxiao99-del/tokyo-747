/* The control tower and everybody else on the radio and in the cockpit. It sees what the aircraft does, says what a controller would say about it,
   and the captain or his first officer answers by himself.
   Voices: atc.mp3 (the first ones), talk.mp3 (crew, other pilots, departure, ground), twh / twl / twy.mp3 (the towers of Haneda, Los Angeles, Toronto; only
   the one that is needed is loaded, see Ax.code). Every .mp3 is one small recording after another, its .json tells where each begins; without them only the
   captions appear. More lines: lines.js, made from tools/voice/lines.txt. */
const Atc = { on: G.load('tk-atc', '1') === '1', log: [], alt: 0 };
/* key: [who, English, Chinese]. T tower, G ground, D departure, A approach, C our captain, F first officer, N purser, E emergency desk, P Q U V W H other traffic */
Atc.T = {
  hi1: [
    'D',
    'Sakura 747, Departure, radar contact. Climb and maintain five thousand',
    '樱花 747，雷达看到你了，爬升到 5000 英尺保持',
  ],
  hi1r: ['C', 'Climb and maintain five thousand, Sakura 747', '爬升到 5000 保持，樱花 747'],
  hi2: [
    'D',
    'Sakura 747, hello, radar contact over the bay. City tour approved, stay above 1,000 feet',
    '樱花 747，你好，看到你在海湾上空。可以游览市区，高度不要低于 1000 英尺',
  ],
  hi2r: ['C', 'City tour approved, above one thousand. Thank you, Sakura 747', '可以游览，1000 以上，谢谢，樱花 747'],
  hi3: [
    'D',
    'Sakura 747, identified. Traffic is light today. The sky is yours',
    '樱花 747，已经识别。今天飞机不多，天空是你的',
  ],
  hi3r: ['C', 'Thank you. Sakura 747', '谢谢，樱花 747'],
  hi4: [
    'D',
    'Sakura 747, good to see you. Wind is light, visibility more than ten miles',
    '樱花 747，很高兴见到你。风很小，能见度很好',
  ],
  hi4r: ['C', 'Copied, thank you. Sakura 747', '收到，谢谢，樱花 747'],
  hw1: [
    'D',
    'Sakura 747, radar contact. Heavy rain over the bay, runways are wet, expect turbulence',
    '樱花 747，雷达看到你了。海湾上空大雨，跑道湿滑，注意颠簸',
  ],
  hw2: [
    'D',
    'Sakura 747, thunderstorm over the city. Keep well clear of the cells',
    '樱花 747，市区上空有雷暴，离雷雨云远一点',
  ],
  hwr: ['C', 'We have the weather, Sakura 747', '天气收到，樱花 747'],
  to1: [
    'T',
    'Sakura 747, Tokyo Tower, runway 34 right, cleared for take-off. Wind 180 at 6',
    '樱花 747，东京塔台，34 右跑道，可以起飞，风向 180，6 节',
  ],
  to1r: ['C', 'Cleared for take-off, 34 right, Sakura 747', '可以起飞，34 右，樱花 747'],
  ab1: ['T', 'Sakura 747, airborne. Contact Departure. Have a good flight', '樱花 747，已离地，联系离场台，一路顺风'],
  ab1r: ['C', 'Over to Departure. Good day', '转离场台，再见'],
  ab2: ['D', 'Sakura 747, Departure, radar contact. Direct Rainbow Bridge', '樱花 747，雷达看到你了，直飞彩虹大桥'],
  ab2r: ['C', 'Direct Rainbow Bridge, Sakura 747', '直飞彩虹大桥，樱花 747'],
  w1: ['D', 'Sakura 747, continue to Tokyo Tower, at or above 1,500', '樱花 747，继续飞往东京塔，高度 1500 英尺以上'],
  w2: ['D', 'Sakura 747, nice view up there. Continue to Shinjuku', '樱花 747，上面风景不错吧，继续飞往新宿'],
  w3: ['D', 'Sakura 747, proceed direct Skytree', '樱花 747，直飞晴空塔'],
  w4: [
    'D',
    'Sakura 747, tour complete. Turn back to Haneda, expect runway 22',
    '樱花 747，游览结束，返回羽田，预计使用 22 跑道',
  ],
  rg1: ['C', 'Roger, Sakura 747', '收到，樱花 747'],
  rg2: ['C', 'Wilco, Sakura 747', '照办，樱花 747'],
  rg3: ['C', 'Copied. Sakura 747', '明白，樱花 747'],
  ld1: [
    'T',
    'Sakura 747, Tokyo Tower, runway 16 left, cleared to land. Wind 180 at 6',
    '樱花 747，东京塔台，16 左跑道，可以降落，风向 180，6 节',
  ],
  ld1r: ['C', 'Cleared to land, 16 left, Sakura 747', '可以降落，16 左，樱花 747'],
  cl: ['T', 'Sakura 747,', '樱花 747，'],
  ctl: ['T', 'cleared to land', '可以降落'],
  ctm: ['T', 'cleared to land, you are number one', '可以降落，你是第一个'],
  ctr: ['C', 'Cleared to land, Sakura 747', '可以降落，樱花 747'],
  gu: ['T', 'Sakura 747, check your gear. The wheels are not down', '樱花 747，检查起落架，轮子没有放下来'],
  gur: ['C', 'Gear coming down', '正在放起落架'],
  ga1: ['T', 'Sakura 747, go around. I say again, go around', '樱花 747，复飞。重复，复飞'],
  ga2: [
    'T',
    'Sakura 747, you are not lined up. Go around, climb straight ahead',
    '樱花 747，你没有对准跑道，复飞，直线爬升',
  ],
  gar: ['C', 'Going around, Sakura 747', '复飞，樱花 747'],
  wb1: [
    'T',
    'Sakura 747, nice landing. Take the next taxiway and contact Ground',
    '樱花 747，落得漂亮。下一个道口脱离，联系地面',
  ],
  wb2: ['T', 'Welcome back, Sakura 747. That was textbook', '欢迎回来，樱花 747，教科书一样的降落'],
  wb3: [
    'T',
    'Sakura 747, we felt that one up here. Vacate when able',
    '樱花 747，我们在塔台上都感觉到了，能动就脱离跑道',
  ],
  wb4: [
    'T',
    'Sakura 747, that is not a runway. Stay where you are, vehicles are coming',
    '樱花 747，那里不是跑道，原地别动，车马上到',
  ],
  wbr: ['C', 'Thank you, Tower. Good to be down', '谢谢塔台，落地真好'],
  be1: ['T', 'Sakura 747, evacuate, evacuate. The fire trucks are with you', '樱花 747，马上疏散，消防车到你旁边了'],
  be2: [
    'T',
    'Sakura 747, we have your position on the water. Boats are on the way. Get everyone out',
    '樱花 747，看到你在水面上的位置，救援船正在赶来，让所有人出来',
  ],
  ber: ['C', 'Evacuating now', '正在疏散'],
  lo1a: ['T', 'Sakura 747, altitude alert. Check your altitude immediately', '樱花 747，高度警告，马上检查你的高度'],
  lo1b: ['T', 'Sakura 747, you are below minimum safe altitude. Climb', '樱花 747，你低于最低安全高度，请爬升'],
  lo1c: [
    'T',
    'Sakura 747, you are very low over the city. Is everything normal?',
    '樱花 747，你在市区上空飞得很低，一切正常吗？',
  ],
  lo2a: ['T', 'Sakura 747, climb now! You are down among the buildings!', '樱花 747，马上爬升！你飞到楼群里了！'],
  lo2b: ['T', 'Sakura 747, climb immediately! I say again, climb immediately!', '樱花 747，立即爬升！重复，立即爬升！'],
  lo2c: ['T', 'Sakura 747, there are tall buildings right ahead of you! Climb!', '樱花 747，你正前方就是高楼！爬升！'],
  lo3a: ['T', 'Sakura 747, this is an order. Climb, and leave the city', '樱花 747，这是命令：爬升，离开市区'],
  lo3b: [
    'T',
    'Sakura 747, this is not a request. Climb to 2,000 feet and turn toward the bay',
    '樱花 747，这不是请求。爬升到 2000 英尺，转向海湾',
  ],
  lo4a: [
    'T',
    'Sakura 747, we can see you from the window. Please do not come any closer',
    '樱花 747，我们从窗户就看得到你，请不要再靠近了',
  ],
  lo4b: ['T', 'Sakura 747, the whole city is calling us about you', '樱花 747，全城都在打电话投诉你'],
  lo4c: ['T', 'Sakura 747, my coffee is on the floor. Climb!', '樱花 747，我的咖啡都洒地上了，快爬升！'],
  lo4d: [
    'T',
    'Sakura 747, the police helicopter has your number. Climb, please',
    '樱花 747，警用直升机已经记下你的机号了，请爬升',
  ],
  lo4e: [
    'T',
    'Sakura 747, people on the street are waving at you. They are not saying hello',
    '樱花 747，街上的人在朝你挥手，但不是在打招呼',
  ],
  clr1: ['C', 'Climbing, Sakura 747', '正在爬升，樱花 747'],
  clr2: ['C', 'Sorry about that. Climbing', '不好意思，正在爬升'],
  lok1: ['T', 'Sakura 747, thank you. Stay above 1,000', '樱花 747，谢谢，保持 1000 英尺以上'],
  lok2: ['T', 'That is better, Sakura 747', '这样好多了，樱花 747'],
  bg1: [
    'T',
    'Sakura 747, did you just fly under the bridge? In a 747?',
    '樱花 747，你刚才是从桥底下飞过去的？开着 747？',
  ],
  bg2: ['T', 'Sakura 747, that bridge was not in your flight plan', '樱花 747，你的飞行计划里可没有钻桥这一项'],
  bgr: ['C', 'It looked higher on the map', '地图上看着挺高的'],
  gp1: ['T', 'Sakura 747, that was far too close. Say your intentions', '樱花 747，刚才太近了，说明你的意图'],
  gp2: [
    'T',
    'Sakura 747, you just passed between two buildings! Climb, now!',
    '樱花 747，你刚从两栋楼中间穿过去！马上爬升！',
  ],
  tt1: [
    'T',
    'Sakura 747, this is Tokyo Tower. You are about to hit the other Tokyo Tower!',
    '樱花 747，这里是东京塔台。你快撞上那座真的东京塔了！',
  ],
  tt2: ['T', 'Sakura 747, keep clear of the tower! Turn away!', '樱花 747，离那座塔远一点！快转开！'],
  sk1: [
    'T',
    'Sakura 747, keep clear of the Skytree. There are people on the deck',
    '樱花 747，离晴空塔远一点，观景台上有人',
  ],
  nmr: ['C', 'We have it in sight', '我们看到了'],
  ro1: ['T', 'Sakura 747, did you just roll that aircraft?', '樱花 747，你刚才是不是翻了一圈？'],
  ro2: ['T', 'Sakura 747, a jumbo is not supposed to do that. Please stop', '樱花 747，大型客机不是这么开的，请停下来'],
  ror: ['C', 'Just checking the seat belts', '只是检查一下安全带'],
  iv1: ['T', 'Sakura 747, you appear to be upside down', '樱花 747，你好像是倒着飞的'],
  ivr: ['C', 'That explains the coffee', '难怪咖啡在天花板上'],
  lp1: ['T', 'A loop, in a 747. Now I have seen everything', '747 翻筋斗……我算是什么都见过了'],
  bo1: ['T', 'Sakura 747, since when does a jumbo have afterburners?', '樱花 747，客机什么时候也装加力了？'],
  bor: ['C', 'Special order', '特别定制的'],
  sp1: ['D', 'Sakura 747, reduce speed. You are well over the limit', '樱花 747，减速，你超速很多了'],
  sp2: [
    'D',
    'Sakura 747, radar shows you close to the speed of sound. That cannot be right',
    '樱花 747，雷达显示你快到音速了，这不可能吧',
  ],
  spr: ['C', 'Slowing down, Sakura 747', '正在减速，樱花 747'],
  st1: ['T', 'Sakura 747, you are losing height fast! Pull up!', '樱花 747，你掉得很快！拉起来！'],
  st2: [
    'T',
    'Sakura 747, your speed is very low! Nose down, full power!',
    '樱花 747，你的速度太低了！压机头，加满油门！',
  ],
  pu: ['T', 'Pull up! Sakura 747, pull up!', '拉起来！樱花 747，拉起来！'],
  ht1: ['T', 'Sakura 747, we saw an impact! Say your condition', '樱花 747，我们看到你撞上东西了！报告情况'],
  ht2: ['T', 'Sakura 747, you hit something! Are you all right?', '樱花 747，你撞到东西了！没事吧？'],
  htr: ['C', 'Still flying. Checking the damage', '还在飞，正在检查损伤'],
  fiL: ['T', 'Sakura 747, we see flames from your left wing!', '樱花 747，我们看到你左边机翼在冒火！'],
  fiR: ['T', 'Sakura 747, we see flames from your right wing!', '樱花 747，我们看到你右边机翼在冒火！'],
  mf: ['C', 'Mayday, mayday, mayday. Sakura 747, engine fire', '求救，求救，求救。樱花 747，发动机起火'],
  rm1: ['T', 'Sakura 747, roger mayday. All runways are yours', '樱花 747，收到求救，所有跑道都给你'],
  rm2: [
    'T',
    'Sakura 747, mayday received. Everyone else is holding. Take any runway',
    '樱花 747，收到求救。其他飞机都在等待，任何跑道都可以用',
  ],
  fo: ['C', 'The fire is out. One engine is shut down', '火灭了，关掉了一台发动机'],
  fot: ['T', 'Copied, the fire is out. Good work', '收到，火灭了，干得好'],
  el1: [
    'C',
    'Mayday, mayday, mayday. Sakura 747, we have lost an engine. It is gone',
    '求救，求救，求救。樱花 747，我们掉了一台发动机',
  ],
  el2: ['C', 'Another engine is gone. We are losing power', '又掉了一台发动机，动力不够了'],
  es: ['C', 'Sakura 747, one engine has failed. We are all right on three', '樱花 747，一台发动机停了，三台还能飞'],
  est: ['T', 'Roger, Sakura 747. Tell us if you need anything', '收到，樱花 747，需要什么就说'],
  wgL: ['C', 'Mayday, mayday! We have lost part of the left wing!', '求救，求救！左边机翼断了一截！'],
  wgR: ['C', 'Mayday, mayday! We have lost part of the right wing!', '求救，求救！右边机翼断了一截！'],
  wgt: ['T', 'Sakura 747, we see it. Can you still control the aircraft?', '樱花 747，我们看到了。飞机还能控制吗？'],
  wgr: ['C', 'Barely', '勉强可以'],
  wi: ['C', 'The wing is gone! We are going down!', '机翼没了！我们在往下掉！'],
  tl: ['C', 'Mayday! The tail is damaged. We have no rudder', '求救！尾翼坏了，方向舵没有反应'],
  tlt: [
    'T',
    'Understood. Steer with the engines. Everyone else is clear of you',
    '明白。用左右发动机转向，其他飞机都让开了',
  ],
  gd: ['C', 'We are going down! We are going down!', '我们在往下掉！我们在往下掉！'],
  bp: ['C', 'This is the captain. Brace for impact! Brace! Brace! Brace!', '我是机长，抱头防撞！抱头！抱头！抱头！'],
  lk: ['C', 'We are losing fuel. Fast', '我们在漏油，漏得很快'],
  lkt: ['T', 'Sakura 747, roger. Straight to the runway, no delay', '樱花 747，收到，直接飞向跑道，不用等'],
  fl: ['C', 'Sakura 747, minimum fuel', '樱花 747，油量告急'],
  flt: [
    'T',
    'Sakura 747, roger, minimum fuel. You are number one for any runway',
    '樱花 747，收到，油量告急，任何跑道你都优先',
  ],
  dr: ['C', 'All four engines are out. We are a glider now', '四台发动机全停了，现在只能滑翔'],
  drt: [
    'T',
    'Sakura 747, roger. If you cannot make a runway, put it down on the bay. It is clear',
    '樱花 747，收到。如果到不了跑道，就降在海湾里，水面已经清空',
  ],
  byL: ['T', 'The bay is to your left', '海湾在你左边'],
  byR: ['T', 'The bay is to your right', '海湾在你右边'],
  byF: ['T', 'The bay is straight ahead', '海湾就在正前方'],
  byB: ['T', 'The bay is behind you', '海湾在你后面'],
  sl: [
    'T',
    'Sakura 747, when you can, souls on board and fuel remaining',
    '樱花 747，方便的时候报告机上人数和剩余油量',
  ],
  sla: ['C', 'Five hundred on board. Fuel for one hour', '机上 500 人，油还能飞一个小时'],
  slb: ['C', 'Five hundred on board. Fuel for twenty minutes', '机上 500 人，油还能飞 20 分钟'],
  slc: ['C', 'Five hundred on board. Almost no fuel', '机上 500 人，油快没了'],
  sv1: ['T', 'Sakura 747, fire trucks and ambulances are in position', '樱花 747，消防车和救护车已经就位'],
  sv2: ['T', 'Sakura 747, we are all with you down here. Take your time', '樱花 747，我们都在下面陪着你，慢慢来'],
  ris: ['C', 'Runway in sight', '看到跑道了'],
  gs: ['C', 'Sakura 747, our gear will not come down', '樱花 747，起落架放不下来'],
  gst: ['T', 'Roger. Fly past the tower, we will take a look', '收到，从塔台旁边飞过来，我们帮你看看'],
  gsk: ['C', 'Gear is down and locked', '起落架放下并锁好了'],
  gsl: ['T', 'Good news. The runway is yours', '好消息，跑道给你'],
  hy: ['C', 'Sakura 747, we have lost some hydraulics. The controls are heavy', '樱花 747，液压漏了，操纵很重'],
  hyt: ['T', 'Roger. Take all the room you need', '收到，需要多大空间都给你'],
  lt: ['C', 'We took a lightning strike. Everything looks normal', '被雷击中了，看起来一切正常'],
  ltt: ['T', 'Roger. Glad to hear it', '收到，没事就好'],
  ws: ['T', 'Sakura 747, wind shear alert! Full power!', '樱花 747，风切变警告！加满油门！'],
  bs: ['C', 'Bird strike. Bird strike', '鸟撞，鸟撞'],
  bst: [
    'T',
    'Sakura 747, roger, bird strike. The runway is yours if you need it',
    '樱花 747，收到鸟撞，需要的话跑道随时给你',
  ],
  x1: ['T', 'Sakura 747, Tokyo Tower, radio check', '樱花 747，东京塔台，听到请回答'],
  x2: ['T', 'Sakura 747, do you read?', '樱花 747，听得到吗？'],
  x3: ['T', 'Sakura 747, if you can hear me, answer on any frequency', '樱花 747，如果听得到，用任何频率回答'],
  x4: ['D', 'Tower, Departure. We have lost radar contact with Sakura 747', '塔台，雷达上已经看不到樱花 747 了'],
  x5: ['T', 'Understood', '明白'],
  x6c: [
    'E',
    'Crash alarm, crash alarm. Aircraft down in the city. All fire and rescue units, respond',
    '紧急出动，紧急出动。飞机坠落在市区，所有消防和救援队立即出发',
  ],
  x6b: [
    'E',
    'Crash alarm, crash alarm. Aircraft down in the bay. Coast Guard, all boats, respond',
    '紧急出动，紧急出动。飞机坠入海湾，海上保安厅所有船只立即出发',
  ],
  x6a: [
    'E',
    'Crash alarm, crash alarm. Aircraft down on the airfield. All fire trucks, go now',
    '紧急出动，紧急出动。飞机坠毁在机场，所有消防车马上出发',
  ],
  x7: ['P', 'Rescue One, on the way', '救援一号，正在赶过去'],
  x8: ['H', 'Helicopter Two, we see the smoke. It is bad', '直升机二号，看到烟了，情况很严重'],
  x9: [
    'T',
    'All stations, the airport is closed. I say again, the airport is closed',
    '各机注意，机场关闭。重复，机场关闭',
  ],
  tf: ['T', 'traffic,', '注意其他飞机，'],
  tfh: ['T', 'a helicopter, very close', '直升机，离你很近'],
  tfa: ['T', 'an airliner, very close', '客机，离你很近'],
  tfr: ['C', 'Traffic in sight', '看到了'],
  b1p: ['P', 'Tower, Blue Crane 216, six miles out, 34 left', '塔台，蓝鹤 216，还有 6 海里，34 左'],
  b1t: ['T', 'Blue Crane 216, cleared to land, 34 left', '蓝鹤 216，可以降落，34 左'],
  b2p: ['Q', 'Departure, Fuji Wing 801, passing 4,000', '离场，富士翼 801，通过 4000 英尺'],
  b2t: ['D', 'Fuji Wing 801, identified. Climb to 19,000', '富士翼 801，已经识别，爬升到 19000 英尺'],
  b3p: ['H', 'Tower, Helicopter Two, crossing the bay at 500 feet', '塔台，直升机二号，500 英尺穿越海湾'],
  b3t: [
    'T',
    'Helicopter Two, approved. Caution, a heavy 747 is over the city',
    '直升机二号，同意。注意，市区上空有一架 747',
  ],
  b4t: ['T', 'Harbor 33, line up and wait, 34 left', '海港 33，进跑道等待，34 左'],
  b4p: ['P', 'Line up and wait, 34 left, Harbor 33', '进跑道等待，34 左，海港 33'],
  b5t: [
    'D',
    'All stations, keep the city clear. Heavy 747 on a sightseeing flight',
    '各机注意，请避开市区，有一架 747 在游览飞行',
  ],
  b6p: ['Q', 'Tower, Blue Crane 505. What is that jumbo doing?', '塔台，蓝鹤 505，那架大飞机在干什么？'],
  b6t: ['T', 'We are asking ourselves the same thing', '我们也想知道'],
  b7p: ['H', 'Tower, Harbor 9, ready at 34 left', '塔台，海港 9，34 左准备好了'],
  b7t: ['T', 'Harbor 9, wind 170 at 7, cleared for take-off', '海港 9，风向 170，7 节，可以起飞'],
  b8p: [
    'P',
    'Departure, Fuji Wing 31, we can see Mount Fuji from here. It is beautiful',
    '离场，富士翼 31，这里能看到富士山，太美了',
  ],
  b8t: ['D', 'Enjoy it, Fuji Wing 31', '好好欣赏，富士翼 31'],
  R34R: ['T', 'runway 34 right,', '34 右跑道，'],
  R34L: ['T', 'runway 34 left,', '34 左跑道，'],
  R16L: ['T', 'runway 16 left,', '16 左跑道，'],
  R16R: ['T', 'runway 16 right,', '16 右跑道，'],
  R04: ['T', 'runway 04,', '04 跑道，'],
  R22: ['T', 'runway 22,', '22 跑道，'],
  R05: ['T', 'runway 05,', '05 跑道，'],
  R23: ['T', 'runway 23,', '23 跑道，'],
  K1: ['T', "1 o'clock,", '在你 1 点钟方向，'],
  K2: ['T', "2 o'clock,", '在你 2 点钟方向，'],
  K3: ['T', "3 o'clock,", '在你 3 点钟方向，'],
  K4: ['T', "4 o'clock,", '在你 4 点钟方向，'],
  K5: ['T', "5 o'clock,", '在你 5 点钟方向，'],
  K6: ['T', "6 o'clock,", '在你 6 点钟方向，'],
  K7: ['T', "7 o'clock,", '在你 7 点钟方向，'],
  K8: ['T', "8 o'clock,", '在你 8 点钟方向，'],
  K9: ['T', "9 o'clock,", '在你 9 点钟方向，'],
  K10: ['T', "10 o'clock,", '在你 10 点钟方向，'],
  K11: ['T', "11 o'clock,", '在你 11 点钟方向，'],
  K12: ['T', "12 o'clock,", '在你 12 点钟方向，'],
  M1: ['T', '1 mile', '2 公里'],
  M2: ['T', '2 miles', '4 公里'],
  M3: ['T', '3 miles', '6 公里'],
  M4: ['T', '4 miles', '7 公里'],
  M5: ['T', '5 miles', '9 公里'],
  M6: ['T', '6 miles', '11 公里'],
  M8: ['T', '8 miles', '15 公里'],
  M10: ['T', '10 miles', '19 公里'],
  M12: ['T', '12 miles', '22 公里'],
  M15: ['T', '15 miles', '28 公里'],
  M20: ['T', '20 miles', '37 公里'],
};
{
  const T = Atc.T,
    WHO = {
      T: ['塔台', 'Tower', '#2fb8a6'],
      D: ['空管', 'Departure', '#4a9be0'],
      A: ['进近', 'Approach', '#5b8fe8'],
      G: ['地面', 'Ground', '#7fb84a'],
      C: ['机长', 'Captain', '#f0b13a'],
      F: ['副驾驶', 'First officer', '#e8cf6a'],
      N: ['乘务长', 'Cabin', '#e79ac0'],
      E: ['救援', 'Rescue', '#e8324f'],
      P: ['其他', 'Traffic', '#8d9aa3'],
      Q: ['其他', 'Traffic', '#8d9aa3'],
      U: ['其他', 'Traffic', '#8d9aa3'],
      V: ['其他', 'Traffic', '#8d9aa3'],
      W: ['其他', 'Traffic', '#8d9aa3'],
      H: ['其他', 'Traffic', '#8d9aa3'],
      M: ['战斗机', 'Fighter', '#a9c0d4'],
      B: ['指挥中心', 'Control', '#8fa3b5'],
      X: ['二号机', 'Dawn Two', '#a9c0d4'],
      I: ['你', 'You', '#7fe3a4'],
      O: ['机载电脑', 'Aircraft', '#e8a04f'],
      Z: ['战斗机', 'Fighter', '#a9c0d4'],
    },
    MI = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20],
    zh = () => document.documentElement.lang[0] === 'z',
    pick = (a) => a[(Math.random() * a.length) | 0],
    rnd = (a, b) => a + Math.random() * (b - a);
  /* ---------- the recordings: packs that are fetched when they are needed ---------- */
  const PK = {}; /* name -> { ix, raw, st: 1 on its way, 2 there, 3 not to be had } */
  const mem = new Map();
  let want = [];
  const packs = () => ['tw' + AP.c.toLowerCase(), 'atc', 'talk'];
  const fetchP = async (n) => {
    const p = (PK[n] = { st: 1 });
    try {
      const [a, b] = await Promise.all([fetch(n + '.json'), fetch(n + '.mp3')]);
      if (a.ok && b.ok) {
        p.ix = await a.json();
        p.raw = await b.arrayBuffer();
      }
    } catch {}
    p.st = p.raw ? 2 : 3;
  };
  /* one after the other, so that the game does not stumble */
  const load = () => {
    if (want.some((n) => PK[n]?.st === 1)) return;
    const n = want.find((k) => !PK[k]);
    if (n) fetchP(n);
  };
  /* the airport may have changed: its tower is fetched too; what failed gets another chance */
  const again = () => {
    want = packs();
    for (const n in PK) if (PK[n].st === 3) delete PK[n];
    mem.clear();
  };
  /* where a line is: the tower of this airport first */
  const src = (k) => {
    for (const n of want) if (PK[n]?.st === 2 && PK[n].ix[k]) return PK[n];
    return null;
  };
  const dec = (k) => {
    const o = src(k),
      i = o?.ix[k],
      b = Snd.bus?.();
    if (!i || !b) return Promise.resolve(null);
    let p = mem.get(k);
    if (p) {
      mem.delete(k);
      mem.set(k, p);
      return p;
    }
    p = b.ac.decodeAudioData(o.raw.slice(i[0], i[0] + i[1])).catch(() => null);
    mem.set(k, p);
    if (mem.size > 28) mem.delete(mem.keys().next().value);
    return p;
  };
  /* ---------- the caption ---------- */
  let $a,
    tag,
    txt,
    hideT = 0;
  const box = () => {
    if ($a) return;
    const st = document.createElement('style');
    /* moved and faded by numbers of its own, like the news band (news.js): no stop of the browser when it comes and goes */
    st.textContent = `@property --aty{syntax:'<length>';inherits:false;initial-value:6px}@property --ato{syntax:'<number>';inherits:false;initial-value:0}#atc{position:fixed;left:50%;bottom:30px;z-index:2;transform:translate(-50%,var(--aty,6px));display:flex;align-items:center;gap:9px;max-width:min(64vw,860px);padding:6px 14px 6px 7px;border-radius:10px;background:#0a1218b8;font-size:clamp(14px,1.02vw,18px);line-height:1.35;pointer-events:none;opacity:var(--ato,0);transition:--ato .22s,--aty .22s,bottom .2s}#atc.on{--ato:1;--aty:0px}#atc b{flex:none;display:flex;align-items:center;gap:5px;padding:2px 8px;border-radius:6px;background:var(--c);color:#08121b;font-size:.86em;font-weight:700;white-space:nowrap}#atc b::before{content:"";width:9px;height:10px;background:linear-gradient(#08121b,#08121b) 0 50%/2px 40% no-repeat,linear-gradient(#08121b,#08121b) 50% 50%/2px 100% no-repeat,linear-gradient(#08121b,#08121b) 100% 50%/2px 60% no-repeat;animation:atcw .5s steps(3) infinite alternate}#atc.dim{--ato:.72}@keyframes atcw{to{background-size:2px 90%,2px 45%,2px 100%}}#atc span{text-wrap:balance;text-shadow:0 1px 3px #000a}@media(max-width:760px){#atc{max-width:94vw}}`;
    document.head.append(st);
    $a = document.createElement('div');
    $a.id = 'atc';
    $a.setAttribute('aria-live', 'polite');
    tag = document.createElement('b');
    txt = document.createElement('span');
    $a.append(tag, txt);
    document.body.append($a);
  };
  const vis = (e) => (e && !e.hidden && e.getClientRects().length ? e.getBoundingClientRect() : null);
  /* above whatever stands at the bottom in the middle; the trick counter moves up with it */
  const seat = () => {
    const g = (k) => document.getElementById(k),
      a = vis(g('task')),
      c = g('card')?.classList.contains('mini') ? vis(g('card').firstElementChild) : null,
      h = innerHeight,
      m = a && a.height > 4 && a.top > h * 0.5 ? h - a.top + 8 : 30,
      b = Math.max(m, c && c.height > 4 && c.top > h * 0.4 ? h - c.top + 10 : 0);
    $a.style.bottom = Math.round(b) + 'px';
    const s = g('sk');
    if (s) {
      const need = b + $a.offsetHeight + 8;
      s.style.bottom = need > 112 ? need + 'px' : '';
    }
  };
  const words = (k) => {
    const w = T[k[0]]?.[0] || 'T',
      s = k.map((q) => T[q]?.[zh() ? 2 : 1] || '').join(zh() ? '' : ' ');
    return [w, s];
  };
  const show = (k, dim) => {
    box();
    const [w, s] = words(k),
      q = WHO[w];
    tag.textContent = w === 'T' ? (zh() ? AP.zh : AP.en) : q[zh() ? 0 : 1];
    $a.style.setProperty('--c', q[2]);
    txt.textContent = s;
    $a.classList.toggle('dim', !!dim);
    $a.hidden = hid;
    seat();
    $a.classList.add('on');
    hideT = 0;
  };
  const off = () => {
    if (!$a) return;
    $a.classList.remove('on');
    const s = document.getElementById('sk');
    if (s) s.style.bottom = '';
  };
  /* ---------- one frequency: one voice at a time ---------- */
  let q = [],
    cur = null,
    gap = 0,
    hid = !1,
    sn = 0,
    seatT = 0;
  const last = {};
  const len = (k) => k.reduce((a, x) => a + (src(x)?.ix[x][2] || 0.35 + (T[x]?.[1].length || 0) * 0.06), 0);
  const cutNow = (soft) => {
    if (!cur) return;
    const b = Snd.bus?.();
    for (const s of cur.src || [])
      try {
        if (soft && b) cur.g.gain.setTargetAtTime(0, b.ac.currentTime, 0.02);
        s.stop(b ? b.ac.currentTime + (soft ? 0.08 : 0) : 0);
      } catch {}
    cur = null;
  };
  /* nothing more is said, nothing is waiting */
  Atc.cut = () => {
    q = [];
    cutNow(1);
    off();
    gap = 0;
  };
  const start = (it) => {
    let k = typeof it.k === 'function' ? it.k() : it.k;
    if (!k) return;
    if (!Array.isArray(k)) k = [k];
    k = k.filter((x) => T[x]);
    if (!k.length) return;
    const id = ++sn,
      multi = k.length > 1;
    for (const x of k) last[x] = now;
    cur = { it, k, t: len(k) + 0.25, id, pri: it.pri, v: it.v ?? 1 };
    it.ch.t = now;
    it.ch.on = 1;
    if (it.on) it.on();
    Atc.said = (Atc.said || 0) + 1;
    Atc.log.push([+now.toFixed(1), k.join('+'), words(k)[1]]);
    if (Atc.log.length > 200) Atc.log.shift();
    show(k, it.v && it.v < 0.6);
    const b = Snd.bus?.();
    if (!b) return;
    Promise.all((multi ? ['_on', ...k, '_off'] : k).map(dec)).then((L) => {
      if (!cur || cur.id !== id || !L.every((x) => x)) return;
      const g = b.ac.createGain(),
        t0 = b.ac.currentTime + 0.02;
      g.gain.value = lvl(cur);
      g.connect(b.mas);
      cur.g = g;
      cur.src = [];
      let t = t0;
      L.forEach((x) => {
        const s = b.ac.createBufferSource();
        s.buffer = x;
        s.connect(g);
        s.start(t);
        t += x.duration - (multi ? 0.02 : 0);
        cur.src.push(s);
      });
      cur.t = t - t0 + 0.12;
    });
  };
  /* how loud: almost gone while the aircraft reads out a height, lower when something explodes */
  const lvl = (c) => c.v * (Snd.busy?.() && c.pri < 9 ? 0.12 : 1) * ((Bl.shake || 0) > 0.9 ? 0.5 : 1);
  /* the captain is shouting to everybody: the warning computer holds its tongue */
  Atc.hot = () => !!cur && cur.pri >= 9 && cur.t > 0.2 && S.alive;
  /* list: transmissions that belong together, one after the other. pri: 9 mayday .. 1 chatter. wait: how long it may be held back, gap: silence before it */
  /* three ways to play, chosen with the three faces at the top right.
     calm: peace - whatever you do, nobody complains and nobody comes. normal: who does harm is told so, and in the end somebody comes for him.
     mad: rage - the captain answers back, and somebody comes in any case */
  Atc.mood = G.load('tk-mood', 'normal');
  if (!/^(calm|normal|mad)$/.test(Atc.mood)) Atc.mood = 'normal';
  const SCOLD = /^(lo\d|bg|k[A-Z]|km|bz|iv\d|ro\d|lp|sp\d|ci|wa|z[HLY]|nr|gp|lf[05]|bk\d|sn\d|bm|fa|hs2|gx|iP|iS)/,
    MAD = ['iM1', 'iM2', 'iM4', 'iM6'],
    keyOf = (x) => (Array.isArray(x) ? (typeof x[0] === 'string' ? x[0] : '') : x) || '',
    who = (x) => Atc.T[keyOf(x)]?.[0] || '';
  const mood = (L) => {
    const k = keyOf(L[0]),
      sc = SCOLD.test(k);
    if (Atc.mood === 'calm') return sc ? [] : L;
    if (Atc.mood !== 'mad') return L;
    if (sc && !/^i/.test(k) && L.length > 1 && who(L[1]) && 'CF'.includes(who(L[1])) && Math.random() < 0.5) return [L[0], MAD[(Math.random() * MAD.length) | 0], ...L.slice(2)];
    return L;
  };
  const talk = (list, o = {}) => {
    if (!Atc.on || !list[0]) return !1;
    list = mood(list, o);
    if (!list.length) return !1;
    const pri = o.pri ?? 4;
    /* only what is urgent cuts somebody short; everything else waits its turn */
    if (cur && pri > 5 && pri >= cur.pri + 3) {
      cutNow(1);
      q = q.filter((x) => x.pri >= pri);
      gap = 0.25;
    }
    let first = 1;
    const ch = { t: now };
    for (const x of list) {
      /* a runway whose number nobody has recorded is left out */
      if (!x || (typeof x === 'string' && (x[0] === 'R' || /^i[A-Z]/.test(x)) && !Atc.T[x])) continue;
      const [k, g] = Array.isArray(x) && typeof x[1] === 'number' ? x : [x, null];
      q.push({
        k,
        pri,
        ch,
        g: first ? (o.delay ?? 0.2) : (g ?? rnd(0.35, 0.8)),
        w: now + (o.delay ?? 0) + (o.wait ?? 7),
        v: o.v,
        first,
        if: o.if,
        on: first ? o.on : 0,
      });
      first = 0;
    }
    return !0;
  };
  /* for other parts of the game: one line, or parts of a line, by key */
  Atc.play = (k, o = {}) => talk([k], { pri: 6, ...o });
  Atc.talk = talk;
  /* ---------- which airport: every one has a tower of its own, with its own voice, runways and jokes ---------- */
  const AIR = {
    HND: { c: 'H', s: '', zh: '东京塔台', en: 'Tokyo Tower' },
    LAX: { c: 'L', s: 'L', zh: '洛杉矶塔台', en: 'Los Angeles Tower' },
    YYZ: { c: 'Y', s: 'Y', zh: '多伦多塔台', en: 'Toronto Tower' },
  };
  let AP = AIR.HND;
  const here = () => {
    const c = String((typeof Ax !== 'undefined' && (Ax.civ?.code || Ax.code)) || 'HND').toUpperCase();
    return AIR[c] || (/^(TOR|YYZ)/.test(c) ? AIR.YYZ : /^(LAX|LOS)/.test(c) ? AIR.LAX : AIR.HND);
  };
  const hnd = () => AP === AIR.HND;
  /* the same line as it is said here: with the letter of the airport, or W where the text says water instead of bay */
  const loc = (k) => (hnd() ? k : T[k + AP.s] ? k + AP.s : T[k + 'W'] ? k + 'W' : k);
  /* lines that only make sense at one airport */
  const ONLY = {
    H: /^(to[12]|ld[12]|tt1|sk1|x1|b[1478]|bgW|wx2|w\db?|kf1|hi2|zH\d)$/,
    L: /^(zL\d|c3[012])$/,
    Y: /^(zY\d|c3[345])$/,
  };
  /* the recording of a runway's number: 6L is spoken as 06 left */
  const rk = (n) => 'R' + (/^\d(?!\d)/.test(n) ? '0' : '') + n;
  const fits = (k) => {
    for (const c in ONLY) if (c !== AP.c && ONLY[c].test(k)) return !1;
    return !0;
  };
  /* variants: the one that was heard longest ago or never, and none that was heard within the last s seconds */
  const one = (a, s = 240) => {
    const L = a.filter((k) => k && T[k] && fits(k) && !(now - (last[k] ?? -1e9) < s));
    if (!L.length) return null;
    const n = L.filter((k) => last[k] === undefined);
    if (n.length) return pick(n);
    L.sort((x, y) => last[x] - last[y]);
    return L[(Math.random() * Math.ceil(L.length / 2)) | 0];
  };
  /* the same, but something has to be said in any case */
  const any = (a, s = 90) => one(a, s) || one(a, 0) || a[0];
  /* ---------- what it reacts to ---------- */
  let now = 0,
    F = {},
    chk = 0,
    evac = 0,
    lastHi = -1e9;
  const HUSH = 1e9;
  const fresh = () => ({
    t: 0,
    cd: {},
    e: [0, 1, 2, 3].map(() => ({ f: 0, l: 0, o: 0 })),
    p: {},
    low: 0,
    st: 0,
    lt: 0,
    hi: 0,
    ask: 0,
    em: 0,
    emT: 0,
    vec: 0,
    n: Sk.n,
    cg: now + rnd(20, 34) /* the others on the frequency */,
    sm: now + rnd(26, 42) /* small talk */,
    re: 0 /* the last remark */,
    ap: null,
    lost: 0,
    wp: 0,
    hd: null,
    tn: 0,
    q: {},
  });
  Atc.reset = (g) => {
    Atc.cut();
    AP = here();
    F = fresh();
    F.g = g;
    Atc.alt = 0;
    if (evac) Snd.loop('evac', (evac = 0));
    box();
    again();
  };
  const cd = (k, s) => {
    if (now < (F.cd[k] || 0)) return !1;
    F.cd[k] = now + s;
    return !0;
  };
  /* A remark. a: what may be said; r: answers (r[line] or a list), p: how often there is an answer, s: seconds until this subject may come up again.
     Remarks keep a distance from each other, and none is made while others are waiting */
  const rem = (id, s, a, r, o = {}) => {
    const pri = o.pri ?? 4;
    if (now < (F.cd[id] || 0) || (pri < 6 && (q.length > 1 || now - F.re < (pri > 4 ? 2.5 : 5)))) return !1;
    const k = o.must ? any(a) : one(a, o.old ?? 420);
    if (!k) return !1;
    const b = r && Math.random() < (o.p ?? 0.7) ? (Array.isArray(r) ? one(r, 45) : r) : null;
    if (!talk([k, b && [b, rnd(0.35, 0.9)]], { pri, wait: o.wait ?? 7, delay: o.delay ?? 0.4, on: o.on, if: o.if }))
      return !1;
    F.cd[id] = now + s;
    F.re = now;
    return !0;
  };
  /* a question and its answer that belong together: the answer has the same name with an r */
  const duo = (id, s, a, o = {}) => {
    const k = one(a, o.old ?? 600);
    return !!k && rem(id, s, [k], T[k + 'r'] ? k + 'r' : null, { p: 1, old: 0, ...o });
  };
  /* the runway ends: where they begin and which way they lead */
  let RE = null,
    RW0 = null;
  const ends = () => {
    if (RW0 !== Pl.RW) {
      RW0 = Pl.RW;
      RE = Pl.RW.flatMap((r) => [
        { n: r.n, x: r.a[0], z: r.a[1], ux: r.ux, uz: r.uz, h: r.h, L: r.L },
        { n: r.m, x: r.b[0], z: r.b[1], ux: -r.ux, uz: -r.uz, h: (r.h + 180) % 360, L: r.L },
      ]);
      const n = Pl.RW.length || 1;
      APT[0] = Pl.RW.reduce((a, r) => a + r.cx, 0) / n;
      APT[1] = Pl.RW.reduce((a, r) => a + r.cz, 0) / n;
      APT[2] = Math.max(3100, ...Pl.RW.map((r) => Math.hypot(r.cx - APT[0], r.cz - APT[1]) + r.L / 2));
    }
    return RE;
  };
  /* where the airport is, how far it reaches */
  const APT = [1250, 8400, 3100];
  const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180,
    brg = (x, z) => (Math.atan2(x - S.pos.x, -(z - S.pos.z)) / DEG + 360) % 360,
    clock = (b) => {
      const c = Math.round(((((b - S.hdg()) % 360) + 360) % 360) / 30) % 12;
      return 'K' + (c || 12);
    };
  /* the runway that is easiest to reach from here, spoken with its direction and distance */
  const vector = () => {
    let b = null,
      bs = 1e9;
    for (const e of ends()) {
      const d = Math.hypot(e.x - S.pos.x, e.z - S.pos.z),
        a = Math.abs(wrap(brg(e.x, e.z) - e.h)),
        s = d + a * 38 + Math.abs(wrap(brg(e.x, e.z) - S.hdg())) * 12;
      if (s < bs) {
        bs = s;
        b = { e, d };
      }
    }
    const m = b.d / 1852;
    F.vd = m;
    let k = MI[0];
    for (const q of MI) if (Math.abs(q - m) < Math.abs(k - m)) k = q;
    return ['cl', rk(b.e.n), clock(brg(b.e.x, b.e.z)), 'M' + k];
  };
  /* open water, looked for all around: the direction with the shortest way */
  const bay = () => {
    let b = 0,
      bd = 1e9;
    for (let i = 0; i < 12; i++) {
      const a = (S.hdg() + i * 30) * DEG;
      for (let d = 1200; d < 9000; d += 900)
        if (
          City.ground(S.pos.x + Math.sin(a) * d, S.pos.z - Math.cos(a) * d) < 1 &&
          City.ground(S.pos.x + Math.sin(a) * (d + 900), S.pos.z - Math.cos(a) * (d + 900)) < 1
        ) {
          const c = d + Math.min(i, 12 - i) * 500;
          if (c < bd) {
            bd = c;
            b = i;
          }
          break;
        }
    }
    return loc(b < 2 || b > 10 ? 'byF' : b > 4 && b < 8 ? 'byB' : b < 5 ? 'byR' : 'byL');
  };
  const inApt = (x, z, r = 0) => (ends(), Math.hypot(x - APT[0], z - APT[1]) < (r || APT[2]));
  /* is it lined up with some runway: al metres to its beginning, lat metres off its line */
  const lined = () => {
    let b = null;
    for (const e of ends()) {
      const dx = e.x - S.pos.x,
        dz = e.z - S.pos.z,
        al = dx * e.ux + dz * e.uz,
        lat = -dx * e.uz + dz * e.ux,
        hd = S.F.x * e.ux + S.F.z * e.uz;
      if (al < -200 || al > 12500 || hd < 0.94) continue;
      const w = Math.abs(lat);
      if (w > 140 + al * 0.07 || S.pos.y - GY > al * 0.105 + 260) continue;
      if (!b || w < b.w) b = { e, al, lat, w };
    }
    return b;
  };
  Atc.lined = lined;
  /* the nearest other aircraft that is coming closer: metres, clock, seconds until closest */
  const o1 = { d: 1e9 };
  Atc.near = () => {
    o1.d = o1.r = 1e9;
    const t = (x, y, z, vx, vz, k) => {
      const dx = x - S.pos.x,
        dy = y - S.pos.y,
        dz = z - S.pos.z,
        d = Math.hypot(dx, dy, dz);
      if (d < o1.r) {
        o1.r = d;
        o1.rk = k;
      }
      if (d > 2200 || Math.abs(dy) > 190 || d > o1.d) return;
      const c = -((vx - S.vel.x) * dx + (0 - S.vel.y) * dy + (vz - S.vel.z) * dz) / d;
      if (c < 15) return;
      o1.d = d;
      o1.t = d / c;
      o1.k = k;
      o1.y = dy;
      o1.b = brg(x, z);
    };
    for (const h of Lv.H || []) if (h.on && !h.fall) t(h.x, h.y, h.z, Math.cos(h.a) * h.v, Math.sin(h.a) * h.v, 'h');
    for (const p of Ax.P || []) if (p.on && !p.hit && p.y > GY + 60) t(p.x, p.y, p.z, p.vx, p.vz, 'a');
    for (const p of Lv.P || []) if (!(p.w > 0) && !p.o && p.y > GY + 60) t(p.x, p.y, p.z, p.vx, p.vz, 'a');
    return o1.d < 2200 ? o1 : null;
  };
  const good = () => S.alive && !(S.fail > 0.12) && Jet.parts.wiL.userData.on && Jet.parts.wiR.userData.on;
  /* a mayday opens everything else that goes with one: the tower takes it, tells the way, asks, and stays */
  const mayday = (first, extra = []) => {
    const n = !F.em;
    F.em = 1;
    F.new = now;
    q = q.filter((x) => x.pri > 4);
    if (n) {
      F.emT = now;
      F.vec = now + 7;
      F.ask = now + rnd(16, 24);
      F.sv = now + rnd(34, 46);
      F.crew = now + rnd(22, 30);
    }
    talk([...first, ...(n ? [any(['rm1', 'rm2'])] : []), ...extra], { pri: 8, wait: 14, delay: rnd(0.5, 1.1) });
  };
  /* ---------- the famous ones: x, z, how wide a berth, height; a: in the way, p: passed closely, f: how to ask whether it still stands ---------- */
  let LM = null;
  const stands = (o) => {
    if (!o || !o.hit || !o.st) return !0;
    let n = 0;
    for (let i = 0; i < o.st.length; i++) if (!o.st[i]) n++;
    return n > o.st.length * 0.6;
  };
  const marks = () => {
    if (LM) return LM;
    const V = (typeof Vs !== 'undefined' && Vs.P0) || {},
      m = (id, w, r, h, a, p) =>
        w && LM.push({ id, x: w[0], z: w[1], r: r * (1 + ((typeof Vs !== 'undefined' && Vs.UP?.[id]) || 1)) * 0.5, h: h * ((typeof Vs !== 'undefined' && Vs.UP?.[id]) || 1), a, p, f: () => stands(typeof Vs !== 'undefined' && Vs.O?.[id]) });
    LM = [];
    m('tower', Pl.TOWER, 190, 500, ['kTa', 'tt1', 'tt2'], ['kTp']);
    m('tree', Pl.TREE, 190, 634, ['kSa', 'sk1'], ['kGn']);
    m('liberty', V.liberty, 170, 110, ['kLa', 'kLb'], ['kLp', 'kGn']);
    m('castle', V.castle, 180, 75, ['kCa'], ['kCp', 'kGn']);
    m('eiffel', V.eiffel, 190, 330, ['kEa'], ['kEp', 'kGn']);
    m('clock', V.clock, 150, 110, ['kKa', 'kGa'], ['kKp', 'kGn']);
    m('pearl', V.pearl, 190, 470, ['kPa'], ['kPp']);
    m('twist', V.twist, 190, 630, ['kWa'], ['kWp']);
    m('opener', V.opener, 190, 490, ['kWa'], ['kWp']);
    m('needle', V.needle, 190, 836, ['kWa', 'kGa'], ['kWp']);
    m('bamboo', V.bamboo, 190, 520, ['kWa', 'kGa'], ['kWp']);
    m('bullet', V.bullet, 180, 266, ['kWa', 'kGa'], ['kWp']);
    m('sail', V.sail, 180, 330, ['kGa'], ['kWp']);
    m('orb', V.orb, 190, 116, ['kGa'], ['kGn']);
    m('twins', V.twins, 190, 450, ['kWa', 'kGa'], ['kWp']);
    m('towerbridge', V.towerbridge, 170, 75, ['kGa'], ['kDp']);
    m('opera', V.opera, 180, 75, ['kGa'], ['kOp']);
    m('arch', V.arch, 150, 60, ['kGa'], ['kGn']);
    m('tiananmen', V.tiananmen, 170, 45, ['kGa'], ['kGn']);
    m('cntower', V.cntower, 190, 553, ['kNa'], ['kNp']);
    m('ring', V.ring, 190, 283, ['kWa', 'kGa'], ['kWp']);
    m('sky', V.sky, 190, 336, ['kWa', 'kGa'], ['kWp']);
    m('loop', V.loop, 190, 311, ['kWa', 'kGa'], ['kWp']);
    m('wheel', V.wheel, 150, 120, ['kGa'], ['kBp']);
    return LM;
  };
  /* which bridge that was: the red-orange one, the one that opens, the white one in the bay */
  const bridge = () => {
    const p = S.pos,
      d = (a) => (a ? Math.hypot(a[0] - p.x, a[1] - p.z) : 1e9),
      seg = (a, b) => {
        if (!a || !b) return 1e9;
        const ux = b[0] - a[0],
          uz = b[1] - a[1],
          t = clamp(((p.x - a[0]) * ux + (p.z - a[1]) * uz) / (ux * ux + uz * uz), 0, 1);
        return Math.hypot(p.x - a[0] - ux * t, p.z - a[1] - uz * t);
      },
      V = typeof Vs !== 'undefined' ? Vs : {};
    return seg(V.A, V.B) < 260
      ? ['bgO']
      : d(V.P0?.towerbridge) < 260
        ? ['bgD']
        : seg(...Pl.RB) < 300
          ? ['bgW', 'bg1', 'bg4']
          : ['bg1', 'bg2', 'bg3', 'bg4'];
  };
  /* they asked him to climb: see whether he does */
  const said = () => (F.cl = now);
  const CLR = ['clr1', 'clr2', 'clr3', 'clr4', 'clr5'],
    RG = ['rg1', 'rg2', 'rg3'],
    CTR = ['ctr', 'lr2', 'lr3'];
  const local = () => [1, 2, 3, 4, 5].map((i) => 'z' + AP.c + i);
  const watch = (dt, c) => {
    const D = G.D,
      p = S.pos,
      air = !S.gnd,
      agl = p.y - GY,
      ra = D.ra,
      V = S.V,
      vs = S.vel.y,
      gta = S.gta,
      P = Jet.parts,
      L = air ? lined() : null,
      sky = G.skyP?.k,
      night = sky === 'night' || sky === 'blue',
      rain = G.skyP?.rain || 0,
      apt = inApt(p.x, p.z);
    /* flown over to another airport: one tower hands him to the next */
    if (here() !== AP) {
      AP = here();
      again();
      F.ap = null;
      if (F.t > 8) {
        F.hov = now + 3;
        F.hi = 1;
      }
    }
    if (F.hov && now > F.hov) {
      F.hov = 0;
      if (F.em) talk(['hi' + AP.c], { pri: 6, wait: 12 });
      else if (S.alive && !S.gnd)
        talk(['ho' + AP.c, any(['hor1', 'hor2'], 60), ['hi' + AP.c, 2.2]], { pri: 5, wait: 15 });
    }
    /* ===== what has broken ===== */
    for (const [k, a] of [
      ['wiL', 'wi'],
      ['wiR', 'wi'],
      ['woL', 'wgL'],
      ['woR', 'wgR'],
      ['fin', 'tl'],
      ['stL', 'tl'],
      ['stR', 'tl'],
    ]) {
      const tip = k[1] === 'o' && S.cut[k[2] === 'L' ? 0 : 1] < 31;
      if ((P[k].userData.on && !tip) || F.p[k]) continue;
      F.p[k] = 1;
      F.new = now;
      F.torn = (F.torn || 0) + 1;
      if (!air) continue;
      if (a === 'wi') {
        F.p.woL = F.p.woR = 1;
        F.em = 1;
        if (cd('wi', 60)) talk([any(['mW1', 'wi'], 30), any(['mW2', 'mW4'], 60)], { pri: 9, wait: 5, delay: 0.3 });
      } else if (a === 'tl') {
        if (cd('tl', 90)) mayday(['tl'], ['tlt']);
      } else if (cd(a, 90)) mayday([a], ['wgt', 'wgr']);
    }
    let lost = 0,
      nOff = 0,
      burn = 0;
    Jet.eng.forEach((e, i) => {
      const o = F.e[i],
        gone = !e.p.userData.on,
        fire = e.fire > 0.5 && !gone;
      if (gone) lost++;
      if (gone || !e.on) nOff++;
      if (fire) burn = 1;
      if (fire && !o.f) {
        o.f = 1;
        if (cd('fire', 40)) {
          const s = i < 2 ? 'fiL' : 'fiR';
          /* shot at, nobody says that he has trained for it */
          const sh = Ic.ph === 'strike' || (Ic.hurtT && G.t - Ic.hurtT < 6);
          talk([any(sh ? ['mF1', 'zC10', 'zC11', 'zC12'] : ['mF1', 'mF2'], 60)], { pri: 9, wait: 4, delay: 0.5 });
          if (!sh) mayday(Math.random() < 0.4 ? ['mf'] : Math.random() < 0.4 ? ['j38', 'mf'] : [s, 'mf']);
          F.fire = 1;
        }
      }
      if (o.f === 1 && !gone && e.fire <= 0.25) {
        o.f = 2;
        if (e.fire > 0 || e.out) talk(['fo', 'fot'], { pri: 7, wait: 10, delay: 1.2 });
      }
      if (gone && !o.l) {
        o.l = 1;
        o.f = 2;
        if (air && F.new === now) F.eg = 1; /* it went with the wing */
        else if (air) {
          if (lost > 1 || F.eg) {
            if (cd('el2', 12)) talk(['el2', any(['mE4', 'mE3'], 60)], { pri: 8, wait: 8, delay: 0.7 });
          } else {
            talk(['mE1'], { pri: 9, wait: 3, delay: 0.25 });
            if (Ic.ph !== 'strike') mayday(['el1']);
            if (Ic.ph !== 'strike') talk(['mE2', any(['mE3', 'mE5'], 60)], { pri: 6, wait: 16, delay: 7 });
          }
          F.eg = 1;
        }
        F.new = now;
      } else if (!gone && !e.on && !o.o && !o.f && !Fu.dry && air) {
        o.o = 1;
        if (cd('es', 30)) talk(['es', 'est'], { pri: 6, wait: 12, delay: 1.4 });
      }
    });
    /* it goes on burning: they see it from below, and so do the passengers */
    F.bu = burn && air ? (F.bu || 0) + dt : 0;
    if (F.bu > 7 && good()) {
      if (F.bu > 9 && !F.q.fr1) ((F.q.fr1 = 1), talk(['fr1', 'frr'], { pri: 7, wait: 6 }));
      if (F.bu > 14 && !F.q.mF3) ((F.q.mF3 = 1), talk(['mF3', any(['mF4', 'mF5'], 60)], { pri: 6, wait: 8 }));
      if (F.bu > 20 && !F.q.j14) ((F.q.j14 = 1), talk(['j14', 'j14r'], { pri: 6, wait: 8 }));
      if (F.bu > 32 && !F.q.fr2) ((F.q.fr2 = 1), talk(['fr2'], { pri: 7, wait: 6 }));
    }
    if (air && good() && nOff > 1 && nOff < 4 && F.nOff !== nOff && now - (F.new || -9) > 5) {
      F.nOff = nOff;
      if (cd('eng' + nOff, 300)) talk(nOff === 2 ? ['e31', 'e31t'] : ['e41', 'e41t'], { pri: 6, wait: 14, delay: 1 });
    }
    if (air && (S.fail > 0.25 || !P.wiL.userData.on || !P.wiR.userData.on) && cd('gd', 45))
      talk(['gd'], { pri: 9, wait: 8, delay: 2.2 });
    if (air && F.em && vs < -9 && ra < Math.max(170, -vs * 6) && !L && V > 45 && cd('bp', 60))
      talk(['bp'], { pri: 9, wait: 3, delay: 0 });
    feel(dt, air, vs, ra, V, L);
    /* a knock that broke nothing off */
    if (air && S.shake > 0.93 && !(F.sh > 0.93) && now - (F.new || -9) > 0.7 && V > 50 && cd('hit', 45)) {
      const b = City.top(p.x, p.z) > GY + 12 || ra < 120;
      talk([any(['ht1', 'ht2', ...(b ? ['hs3', 'hs2'] : [])], 60), any(['htr', 'hsr2'], 30)], {
        pri: 6,
        wait: 8,
        delay: 1.3,
        if: () => now - (F.new || -9) > 1.5,
      });
      F.bang = now;
    }
    F.sh = S.shake;
    if (F.bang && now - F.bang > 9) {
      F.bang = 0;
      if (good()) duo('bang', 200, ['j12'], { pri: 5, wait: 10 });
    }
    /* a hole in the hull */
    if (air && Dm.hole && !F.q.hole) {
      F.q.hole = 1;
      if (good()) talk(p.y > 3000 ? ['j13', 'j31'] : ['j13', 'j13r'], { pri: 7, wait: 12, delay: 2.4 });
    }
    /* she is damaged but flies: now they can joke again */
    if (air && good() && now - (F.new || now) > 24 && now - (F.new || now) < 150 && (F.torn || lost)) {
      if (L || F.hdn > 2 || Ic.ph === 'strike') void 0;
      else if (duo('hd', 38, ['hd1', 'hd2', 'hd4', 'hd3'], { pri: 4, wait: 10 })) F.hdn = (F.hdn || 0) + 1;
    }
    /* ===== fuel ===== */
    if (air && Fu.leak.some((x) => x > 0.003) && !F.lk) {
      F.lk = 1;
      F.lkT = now + 9;
    }
    if (F.lkT && now > F.lkT) {
      F.lkT = 0;
      if (good() && !Fu.dry) talk(['lk', 'lkt'], { pri: 7, wait: 20 });
    }
    if (air && Fu.level() < 0.12 && !F.fl && !Fu.dry) {
      F.fl = 1;
      talk(['fl', 'flt'], { pri: 7, wait: 20, delay: 1.5 });
    }
    if (air && nOff === 4 && !F.dr) {
      F.dr = 1;
      F.em = 1;
      F.vec = now + 14;
      talk(lost === 4 || Fu.dry || good() ? ['dr', loc('drt'), [bay, 0.05]] : ['gd'], { pri: 8, wait: 12, delay: 0.9 });
    }
    /* ===== things the game itself makes go wrong ===== */
    if (Tb.cur !== F.tb) {
      const o = F.tb;
      F.tb = Tb.cur;
      if (Tb.cur === 'hyd') talk(['hy', 'hyt'], { pri: 6, wait: 12, delay: 2 });
      if (Tb.cur === 'bolt') talk(['lt', 'ltt'], { pri: 5, wait: 12, delay: 2.4 });
      if (Tb.cur === 'wind') talk(['ws'], { pri: 6, wait: 5, delay: 0.4 });
      if (Tb.cur === 'surge') talk(['sg1', 'sg1t'], { pri: 6, wait: 10, delay: 2.2 });
      if (o === 'gear' && F.gs) talk(['gsk', 'gsl'], { pri: 6, wait: 15, delay: 1.4 });
      if (o === 'gear') F.gs = 0;
    }
    if (Tb.cur === 'gear' && Tb.said && !F.gs) {
      F.gs = 1;
      talk(['gs', 'gst'], { pri: 6, wait: 15, delay: 2.2 });
    }
    /* ===== an emergency goes on: the way to the runway, people and fuel, encouragement ===== */
    if (F.em && good() && now - (F.new || F.emT) > 170) F.em = 0; /* it holds together: back to an ordinary flight */
    if (F.em && air && good() && !L) {
      if (now > F.vec) {
        F.vn = (F.vn || 0) + 1;
        F.vec = now + (F.vn < 3 ? rnd(40, 56) : rnd(80, 110));
        talk([vector, () => (F.vd < 7 && !F.rs ? ((F.rs = 1), 'ris') : one(RG, 20))], { pri: 6, wait: 12 });
      }
      if (F.ask && now > F.ask) {
        F.ask = 0;
        const l = Fu.level();
        talk(['sl', [l < 0.1 || Fu.dry ? 'slc' : l < 0.4 ? 'slb' : 'sla', 1.1]], { pri: 5, wait: 25 });
      }
      if (F.sv && now > F.sv) {
        F.sv = 0;
        talk([any(['sv1', 'sv2'])], { pri: 4, wait: 25 });
      }
      if (F.crew && now > F.crew) {
        F.crew = now + rnd(38, 60);
        const k = one(['j15', 'j29', 'j30', 'j34'], 300);
        if (k) talk([k, T[k + 'r'] ? k + 'r' : null], { pri: 3, wait: 10 });
      }
    }
    if (F.em && L && L.al < 3500 && L.al > 1500 && good() && cd('j16', 400)) talk(['j16'], { pri: 5, wait: 6 });
    /* ===== the first words, and the tour ===== */
    if (!F.hi) {
      const k = c.game;
      if (k === 'tour' && F.t > 0.7 && rollOut()) {
        /* still between the stand and the runway */
      } else if (k === 'tour' && F.t > 0.7) {
        F.hi = 1;
        talk([any([loc('to1'), loc('to2')]), hnd() ? 'to1r' : 'to1' + AP.s + 'r'], { pri: 5, wait: 12 });
        F.tkl = now + 24;
      } else if (k === 'land' && F.t > 0.7) {
        F.hi = 1;
        F.ap = { n: hnd() ? '16L' : '24R', cl: 1, t: now };
        talk([any([loc('ld1'), loc('ld2')]), hnd() ? 'ld1r' : 'ld1Lr'], { pri: 5, wait: 12 });
      } else if ((k === 'free' || k === 'fire') && F.t > 2.2) {
        F.hi = 1;
        /* started over again and again: no need to say hello every time */ if (now - lastHi < 40) return;
        lastHi = now;
        const a =
          rain > 1.2
            ? 'hw2'
            : rain && hnd()
              ? 'hw1'
              : rain
                ? 'wx3'
                : k === 'fire'
                  ? 'hi4'
                  : any(['hi1', 'hi2', 'hi3', 'hi4', 'hi6', 'hi8', 'hi9', ...(night ? ['hi7', 'hi7'] : [])], 900);
        if (a === 'hi1') Atc.alt = 5000;
        talk([a, a[1] === 'w' ? 'hwr' : a === 'wx3' ? 'wxr1' : a + 'r'], { pri: 4, wait: 12 });
        F.re = now;
      }
    }
    if (c.game === 'tour') {
      if (!F.ab && air && ra > 70) {
        F.ab = 1;
        const k = any(['ab1', 'ab3', 'ab4'], 200);
        talk(hnd() ? [k, k + 'r', ['ab2', 4.5], 'ab2r'] : [k, k + 'r', ['dp1', 4.5], 'dp1r'], {
          pri: 4,
          wait: 40,
          delay: 2.5,
        });
      }
      if ((c.wp || 0) > F.wp) {
        F.wp = c.wp;
        if (F.wp <= 4 && hnd())
          talk([any(['w' + F.wp, 'w' + F.wp + 'b'], 60), one(RG, 20)], { pri: 4, wait: 15, delay: 2 });
      }
    }
    /* ===== coming in to land ===== */
    if (L && L.al > 700 && S.gear > 0.5 && V < 125) {
      if (!F.ap || F.ap.n !== L.e.n) F.ap = { n: L.e.n, t: now };
      if (!F.ap.cl && now - F.ap.t > 1.6 && L.w < 120 + L.al * 0.06) {
        F.ap.cl = 1;
        const w = rain ? ['lw3'] : ['ctl', 'ctm', 'lw2', 'lw4', loc('lw1'), ...(night ? ['lw5'] : [])],
          hand = L.al > 7000 && !F.em && T['ho' + AP.c];
        talk(
          [
            ...(hand ? ['ho' + AP.c, any(['hor1', 'hor2'], 60)] : []),
            [
              'cl',
              rk(L.e.n),
              any(
                w.filter((k) => T[k]),
                200,
              ),
            ],
            any(CTR, 60),
          ],
          { pri: 6, wait: 8 },
        );
      }
      /* the exercise was another runway */
      if (c.game === 'land' && F.t > 20 && L.al < 5000 && L.e.n !== (hnd() ? '16L' : '24R') && F.ap.cl && !F.ap.wr) {
        F.ap.wr = 1;
        talk(['wr2', 'gar'], { pri: 7, wait: 5 });
      }
      /* how he does it */
      if (F.ap.cl && !F.em && air && now - F.ap.t > 9) {
        const ga = Math.atan2(agl - 6, L.al + 300) / DEG;
        const nx =
          L.al > 2600 &&
          (Lv.P || []).some(
            (k) =>
              k.m === 'app' &&
              !(k.w > 0) &&
              (k.x - p.x) * S.F.x + (k.z - p.z) * S.F.z > 1500 &&
              Math.abs((k.x - L.e.x) * L.e.uz - (k.z - L.e.z) * L.e.ux) < 150 &&
              Math.hypot(k.x - L.e.x, k.z - L.e.z) < L.al,
          );
        if (nx) rem('at1', 240, ['at1'], 'at1r', { p: 1 });
        if (L.al > 2600 && L.al < 8000) {
          if (V > 98) rem('as1', 120, ['as1'], 'as1r', { p: 1 });
          else if (ga > 4.6) rem('ah1', 120, ['ah1'], 'ah1r', { p: 1 });
          else if (ga < 1.7) rem('al1', 90, ['al1'], 'al1r', { p: 1, pri: 6 });
          else if (cd('cab', 300) && Math.random() < 0.8) talk(['i6', 'i6r'], { pri: 3, wait: 10 });
        } else if (L.al > 900 && L.al <= 2600) {
          if (V > 92) rem('lf3', 90, ['lf3'], 'lf3r', { p: 1, pri: 5 });
          else if (S.gear > 0.9 && L.w < 25 && ga > 2 && ga < 4.2) rem('lf', 90, ['lf1', 'lf2'], null, { pri: 3 });
        }
      }
    } else if (F.ap && !L && air && !inApt(p.x, p.z, 6500) && now - F.ap.t > 60) F.ap = null;
    if (
      L &&
      L.al < 2600 &&
      L.al > 300 &&
      S.gear < 0.4 &&
      S.gearSet < 0.5 &&
      agl < 210 &&
      V < 118 &&
      vs < 0 &&
      cd('gu', 40)
    ) {
      F.gu = now;
      talk([Math.random() < 0.65 ? 'gu' : 'j27'], { pri: 7, wait: 3 });
    }
    if (F.gu && now - F.gu < 9 && S.gearSet > 0.5) {
      F.gu = 0;
      talk(['gur'], { pri: 6, wait: 6 });
    }
    if (
      F.ap?.cl &&
      !F.ap.ga &&
      air &&
      !F.em &&
      L &&
      L.e.n === F.ap.n &&
      L.al < 1500 &&
      L.al > 120 &&
      ra > 22 &&
      (L.w > 85 + L.al * 0.05 || agl > L.al * 0.13 + 95)
    ) {
      F.ap.ga = 1;
      const i = Pl.RW.findIndex((r) => r.n === L.e.n || r.m === L.e.n);
      talk([L.w > 85 ? 'ga2' : Ax.busy?.(i) ? 'ga3' : any(['ga1', 'ga4'], 200), any(['gar', 'gar2'], 60)], {
        pri: 7,
        wait: 3,
      });
    }
    /* he goes around by himself */
    if (air && F.ap?.cl && ra < 110) F.ap.lw = now;
    if (air && F.ap?.cl && !F.ap.ga && !F.tg && F.ap.lw && now - F.ap.lw < 30 && vs > 4 && ra > 120 && !F.em) {
      F.ap.ga = 1;
      const k = any(['go1', 'go2'], 60);
      talk([k, k + 't'], { pri: 6, wait: 8 });
    }
    /* wheels on the runway and off again */
    if (S.gnd && S.rw && V > 55 && F.up1) F.tg = F.tg || now;
    if (air && ra > 200) F.up1 = 1;
    if (S.gnd && V < 45) F.up1 = F.tg = 0;
    if (air && F.tg && ra > 45) {
      if (now - F.tg < 40) {
        const k = one(['tg1', 'tg2'], 100);
        if (k) talk([k, k === 'tg2' ? any(['tgr1', 'tgr2'], 60) : null], { pri: 5, wait: 8 });
      }
      F.tg = 0;
      F.ap = null;
    }
    if (S.gnd && S.down && V < 48 && !F.dn) {
      F.dn = 1;
      F.dnT = now;
      const r = Pl.onRunway(p.x, p.z),
        f = S.down.fpm;
      if (r || apt) {
        const a = !r
            ? ['wr3']
            : f > 620
              ? ['wb3', 'wh1', 'wh2']
              : f > 480
                ? ['wh1', 'wb1']
                : f < 190
                  ? ['ws1', 'ws2', 'ws3', 'wb2']
                  : f < 280
                    ? ['wb2', 'wb1']
                    : ['wb1', 'wl' + AP.c],
          k = any(a, 300);
        talk(
          [
            k,
            !r
              ? 'wrr2'
              : k === 'wh2'
                ? any(['whr1', 'whr2'], 60)
                : Math.random() < 0.65
                  ? any(['wbr', 'vr1', 'vr2'], 60)
                  : null,
          ],
          { pri: 5, wait: 14, delay: 0.8 },
        );
        if (r) F.joke = now + rnd(6, 9);
      } else talk(['wb4'], { pri: 5, wait: 14, delay: 1.2 });
    }
    if (F.joke && now > F.joke) {
      F.joke = 0;
      const f = S.down?.fpm || 300,
        k = f < 200 ? 'j17' : f > 560 ? 'j18' : 0;
      if (k && S.gnd && cd(k, 400)) talk([k, k + 'r'], { pri: 3, wait: 8 });
    }
    if (air && ra > 60) F.dn = 0;
    if (S.belly && G.t - S.belly < 1.5 && V < 3 && !F.be) {
      F.be = 1;
      talk([S.wet ? 'be2' : 'be1', 'ber'], { pri: 8, wait: 12, delay: 0.8 });
      evac = 9;
    }
    if (!air) return ground(c, V, apt);
    F.gx = 0;
    /* ===== too low over the city ===== */
    const city = City.ground(p.x, p.z) > 1 && !apt && !(L && S.gear > 0.4),
      dn = agl < 235 && V > 55 && city && !F.em;
    F.lt = dn ? F.lt + dt : Math.max(0, F.lt - dt * 0.6);
    if (dn) {
      F.up = 0;
      const o = { pri: 5, wait: 7, on: said };
      if (F.st === 0 && F.lt > 2.6 && now > (F.quiet || 0)) {
        F.st = 1;
        F.sT = now;
        talk([any(['lo1a', 'lo1b', 'lo1c', 'lo1d', 'lo1e', 'lo1f', 'lo1g'], 200)], { ...o, pri: 4 });
      } else if (F.st === 1 && now - F.sT > 10 && F.lt > 6) {
        F.st = 2;
        F.sT = now;
        talk(
          [
            (D.ah < 5 && one(['lo2c'], 100)) ||
              any(ra < 110 ? ['lo2a', 'lo2b', 'lo2d', 'lo2e', 'lo2f'] : ['lo2b', 'lo2f'], 150),
          ],
          o,
        );
      } else if (F.st === 2 && now - F.sT > 15) {
        F.st = 3;
        F.sT = now + (gta ? rnd(4, 10) : 4);
        talk([any(['lo3a', loc('lo3b'), 'lo3c', 'lo3d'], 200)], o);
      } else if (F.st >= 3 && now - F.sT > 21) {
        F.sT = now + rnd(2, gta ? 16 : 12);
        F.st++;
        const jk = [
            'lo4a',
            'lo4b',
            'lo4c',
            'lo4d',
            'lo4e',
            'lo4f',
            'lo4g',
            'lo4h',
            'lo4i',
            'lo4j',
            'lo4k',
            'lo4l',
            'lf4',
            'lf5',
            'lf6',
            ...local(),
          ],
          k = gta || F.st % 2 ? one(jk, 700) : any(['lo2a', 'lo2b', 'lo3a', 'lo2d', 'lo3c'], 80);
        if (k) talk([k], { ...o, pri: 4 });
      }
    } else if (F.st && agl > 320) {
      F.up = (F.up || 0) + dt;
      if (F.up > 3.5) {
        if (F.st > 1) talk([one(['lok1', 'lok2', 'lok3', 'lok4'], 100)], { pri: 3, wait: 6 });
        F.st = 0;
        F.quiet = now + 18;
      }
    }
    /* he only answers when he really climbs */
    if (F.cl && now - F.cl > 3.6 && !cur && !q.length) {
      if (vs > 5) {
        talk([F.st > 2 && gta && Math.random() < 0.4 ? any(['clr2', 'clr5'], 60) : any(CLR, 60)], {
          pri: 4,
          wait: 4,
          delay: 0,
        });
        F.cl = 0;
      } else if (now - F.cl > 9) F.cl = 0;
    }
    /* ===== landmarks: straight at one, or just past it ===== */
    if (!F.em)
      for (const m of marks()) {
        const dx = m.x - p.x,
          dz = m.z - p.z,
          d = Math.hypot(dx, dz);
        if (d > 1200) {
          m.n = 0;
          continue;
        }
        if (p.y > m.h + 70 || !m.f()) continue;
        const k = (S.vel.x * dx + S.vel.z * dz) / (d * Math.max(V, 1));
        if (d < 950 && d > 90 && k > 0.965 && d / V < 6.5 && cd('lm' + m.id, 80)) {
          talk([any(m.a.filter(fits), 60), Math.random() < 0.6 ? any(['nmr', 'kr1', 'kr2'], 40) : null], {
            pri: 7,
            wait: 1.8,
          });
          m.n = 1;
        } else if (d < m.r && k < 0 && !m.q && now > (F.cd['lp' + m.id] || 0)) {
          m.q = 1;
          if (rem('lp' + m.id, 150, m.p, ['kr3', 'kr4', 'nmr'], { pri: 5, old: 100 })) F.cd.sk = now + 8;
        }
        if (d > m.r * 1.6) m.q = 0;
      }
    /* a mountain, not a house */
    if (D.ah < 9 && !F.em && now > (F.cd.km || 0)) {
      const s = D.ah;
      if (City.ground(p.x + S.vel.x * s, p.z + S.vel.z * s) > GY + 40) {
        cd('km', 60);
        talk(Math.random() < 0.3 ? ['j21'] : ['km1', 'kmr'], { pri: 7, wait: 2 });
      } else if (D.ah < 5.5 && D.ah > 2.5 && now - F.re > 8 && cd('bld', 50)) {
        /* a house in the way: he calls the side that is free */
        const f = (o) => City.top(p.x + S.vel.x * s - S.vel.z * o, p.z + S.vel.z * s + S.vel.x * o) < p.y - 10;
        const r = f(0.7),
          l = f(-0.7);
        if (r !== l) talk([r ? 'j22' : 'j23'], { pri: 6, wait: 1, delay: 0 });
      }
    }
    const gr = City.ground(p.x, p.z);
    if (gr > 60 && !F.em)
      ra < 160
        ? rem('km2', 150, ['km2'], 'kmr', { pri: 4 })
        : hnd() && ra > 400 && !rain && rem('km3', 700, ['km3'], 'kf1r', { pri: 3, p: 1 });
    /* past the windows of the tower */
    if (Ax.tower && !F.em) {
      const d = Math.hypot(Ax.tower.x - p.x, Ax.tower.z - p.z);
      if (d < 170 && Math.abs(p.y - (Ax.tower.y || GY + 80)) < 70 && V > 50)
        rem('bz', 25, ['bz1', 'bz2', 'bz3'], ['bzr1', 'bzr2'], { pri: 6, wait: 4, delay: 1 });
    }
    /* along the runway, low and fast, without landing */
    if (apt && Pl.onRunway(p.x, p.z) && ra < 60 && ra > 8 && V > 105 && S.gear < 0.1 && !F.em)
      rem('lf0', 90, ['lf0'], 'lfr', { pri: 4, p: 1, delay: 2.5 });
    /* ===== tricks ===== */
    if (Sk.n !== F.n) {
      F.n = Sk.n;
      const k = Sk.last;
      F.tr = now;
      F.tn++;
      if (!F.em) {
        const o = { pri: 5, wait: 6, delay: 0.7, p: gta ? 0.7 : 0.3 };
        if (k === 'brg') rem('brg', 22, bridge(), ['bgr', 'bgr2', 'bgr3'], { ...o, old: 90, must: 1 });
        else if (k === 'gap') rem('gap', 26, ['gp2', 'gp1', 'gp3', 'gp4', 'kTh'], ['gpr1', 'gpr2'], o);
        else if (k === 'near' && (Sk.m || 99) < 14)
          rem('near', 34, ['gp1', 'nr1', 'nr2', 'hs2'], ['nrr', 'kr4', 'gpr2'], o);
        else if (k === 'roll')
          rem(
            'roll',
            24,
            gta ? ['ro1', 'ro2', 'ro4', ...(F.q.ro ? ['ro3'] : [])] : ['ro2', 'ro1'],
            ['ror', 'ror2', 'ror3'],
            o,
          ) && (F.q.ro = 1);
        else if (k === 'inv')
          rem('inv', 24, ['iv1', 'iv2', 'iv3'], ['ivr', 'ivr2', 'ivr3'], o) || duo('j39', 200, ['j39'], o);
        else if (k === 'loop') rem('loop', 30, ['lp1', 'lp2', 'lp3'], ['lpr'], o);
        /* a while later the cabin calls */
        if (k !== 'low' && k !== 'near' && !F.cab1) F.cab1 = now + rnd(7, 12);
      }
    }
    if (F.cab1 && now > F.cab1) {
      F.cab1 = 0;
      const k = Sk.last === 'inv' || Sk.last === 'loop' || Sk.last === 'roll';
      if (!F.em && !F.st)
        duo('cabin', 40, ['i4', 'i5', 'j9', 'j10', 'j11', ...(k ? ['i8', 'j8'] : [])], { pri: 3, wait: 9 });
    }
    /* steep turns, circles */
    const bk = Math.abs(D.bank) / DEG;
    F.bk = bk > 62 && bk < 110 && ra > 60 ? (F.bk || 0) + dt : 0;
    if (F.bk > 2.6 && !F.em) rem('bk', 60, ['bk1', 'bk2'], ['bkr1', 'bkr2'], { pri: 4 });
    if (bk > 55 && ra < 90 && !F.em && cd('j24', 70)) talk(['j24'], { pri: 6, wait: 1.5, delay: 0 });
    {
      const h = D.hdg;
      if (F.hd !== null) F.ci = (F.ci || 0) * Math.exp(-dt / 80) + clamp(wrap(h - F.hd), -12, 12);
      F.hd = h;
      if (Math.abs(F.ci) > 640 && !F.em && !F.st) {
        F.ci = 0;
        rem('ci', 120, ['ci1', 'ci2', 'ci3'], ['cir1', 'cir2'], { pri: 3 });
      }
    }
    /* ===== speed ===== */
    F.fs = V > (gta ? 215 : 190) ? (F.fs || 0) + dt : 0;
    if (V > 335 && !(F.v0 > 335) && !F.em) rem('bm', 240, ['bm1'], 'bmr', { pri: 5, delay: 2, p: 1 });
    F.v0 = V;
    if (V > 300 && F.fs > 4 && !F.em) rem('sp2', 200, ['sp2'], ['spr'], { pri: 4, p: 0.5 });
    else if (F.fs > 5 && !F.em)
      rem('sp1', 75, ['sp1', 'sp3', 'sp4'], ['spr', 'spr2'], { pri: 4 }) ||
        (!gta && cd('j25', 90) && talk(['j25'], { pri: 5, wait: 2 }));
    F.bo = (S.bo || 0) > 0.6 ? (F.bo || 0) + dt : 0;
    if (F.bo > 3.2 && gta && !F.em)
      rem('bo', 110, ['bo1', 'bo2'], 'bor', { pri: 4, p: 1 }) ||
        (F.bo > 6 && cd('j35', 200) && talk(['j35'], { pri: 3, wait: 3 }));
    F.sw = V < 78 && V > 45 && ra > 200 && !L && !D.stall && S.gear < 0.5 ? (F.sw || 0) + dt : 0;
    if (F.sw > 7 && !F.em) rem('sw', 150, ['sw1', 'sa2'], 'swr', { pri: 4 });
    F.sl = D.stall ? (F.sl || 0) + dt : Math.max(0, (F.sl || 0) - dt);
    if (F.sl > 0.9 && D.stall && ra > 110 && !S.bad && cd('st2', 45)) {
      talk([any(['st2', 'sa1', 'j20'], 100), 'sar'], { pri: 6, wait: 5 });
      F.rec = 1;
    }
    if (F.rec && !D.stall && F.sl <= 0 && V > 85) {
      F.rec = 0;
      if (cd('i11', 120)) talk(['i11'], { pri: 3, wait: 6 });
    }
    F.dv = vs < -42 && ra < 1500 && ra > 230 && !S.bad ? (F.dv || 0) + dt : 0;
    if (F.dv > 0.9 && cd('st1', 40))
      talk([any(['st1', 'sn1', 'sn2', 'sn3'], 100), any(['snr1', 'j28', 'snr2'], 60)], { pri: 6, wait: 3 });
    if (Math.abs(S.g) > 3.4 && cd('j32', 200)) talk([any(['j32', 'j4'], 60)], { pri: 3, wait: 4, delay: 1.2 });
    /* ===== somebody else is close ===== */
    const o = Atc.near();
    F.nt = o && o.t < 11 && o.d < 1150 ? o : null;
    F.ntT = now;
    if (F.nt && !F.em && F.t > 9 && !F.st && cd('tf', 60)) {
      if (F.nt.t < 3.5) talk(['j26'], { pri: 6, wait: 1.2, delay: 0 });
      else
        (talk([['cl', 'tf', clock(o.b), o.k === 'h' ? 'tfh' : 'tfa'], any(['tfr', 'ti1', 'ti2', 'ti3', 'ti4'], 60)], {
          pri: 5,
          wait: 2.5,
          delay: 0.8,
        }),
          (F.ti = now));
    }
    if (F.ti && now - F.ti > 9 && !F.nt) {
      if (now - F.ti < 25 && o1.r > 900) rem('ti5', 120, ['ti5'], null, { pri: 3 });
      F.ti = 0;
    }
    /* it was close, and it is over */
    if (o1.r < 190) {
      F.cls = Math.min(F.cls || 1e9, o1.r);
      F.clk = o1.rk;
    } else if (F.cls && o1.r > 260) {
      const k =
        F.clk === 'h'
          ? ['nm3', 'nm3t']
          : Math.random() < 0.6
            ? ['nm2', 'nm2t', 'nm2r']
            : [any(['nm1', 'nm4'], 200), any(['nmr2', 'nmr3'], 60)];
      if (F.cls < 150 && !F.em && cd('nm', 50)) talk(k, { pri: 6, wait: 6, delay: 0.4 });
      F.cls = 0;
    }
    /* ===== where he is ===== */
    F.wa = gr < 1 && agl < 34 && V > 70 && !L && !apt ? (F.wa || 0) + dt : 0;
    if (F.wa > 5 && !F.em)
      rem('wa', 90, ['wa1', 'wa2', ...(AP.c === 'Y' ? ['zY5'] : AP.c === 'H' ? ['zH1'] : ['zL1'])], ['war1', 'war2'], {
        pri: 4,
      });
    if (D.alt > 33000) rem('hi10', 500, ['hi10'], 'hi10r', { p: 1 });
    else if (D.alt > 9500 && !rain) rem('hi5', 500, ['hi5'], 'hi5r', { p: 1 });
    if (Math.hypot(p.x, p.z) > 20500 && Math.hypot(p.x - APT[0], p.z - APT[1]) > 11000 && !F.em)
      rem('fa', 240, ['fa1'], 'fa1r', { p: 1 });
    /* ===== weather ===== */
    if (!F.em && !F.st && F.t > 30) {
      if (Rn.fl > 0.7 && cd('wtx', 60))
        duo('wt', 90, ['wt1', 'wt2', ...(rain > 1.2 ? ['wx4'] : [])], { pri: 4, delay: 1.5 });
      else if (now > (F.wxT ??= now + rnd(30, 70))) {
        F.wxT = now + rnd(110, 170);
        const a = rain > 1.2 ? ['wx4', 'wx3'] : rain ? ['wx3', 'wx6'] : sky === 'night' ? ['wx5'] : ['wx1', 'wx2'];
        if (Math.random() < 0.65) rem('wx', 90, a, ['wxr1', 'wxr2'], { pri: 3, p: 1, old: 900 });
        else {
          const k = one(['tq1'], 400);
          if (k && rem('tq', 300, [k], S.buf > 0.15 || rain ? 'tqb' : 'tqa', { pri: 3, p: 1 })) void 0;
        }
      }
      if (rain && !F.rn0) ((F.rn0 = 1), cd('j37', 400) && talk(['j37'], { pri: 2, wait: 5 }));
      if (!rain) F.rn0 = 0;
    }
    /* ===== the frequency is never quite empty, and the crew talks too ===== */
    if (F.em || cur || q.length || F.st || Snd.busy?.() || L) return;
    if (now > F.sm && now - F.re > 9 && (c.game !== 'tour' || F.ab)) {
      F.sm = now + rnd(34, 58);
      const cockpit = Math.random() < 0.5,
        wild = F.tn > 3,
        a = cockpit
          ? [
              'i1',
              'i2',
              'i9',
              'j1',
              'j6',
              'j7',
              ...(F.t < 150 ? ['i3'] : []),
              ...(wild ? ['j33', 'j2', 'j3', 'j5', 'i10', 'j40'] : []),
              ...(ra < 200 && vs < 2 ? ['i7'] : []),
            ]
          : [
              's1',
              's2',
              's3',
              's4',
              's5',
              's6',
              's7',
              ...(sky === 'gold' ? ['s8', 's8'] : []),
              ...(night ? ['s9'] : []),
              ...(hnd() && !night && !rain && D.alt > 900 ? ['kf1'] : []),
            ];
      if (duo('small', 20, a, { pri: 2, old: 900, wait: 4 })) return;
    }
    if (now > F.cg && now - F.re > 6) {
      F.cg = now + rnd(24, 44);
      const seen = F.tn > 2 || F.torn,
        L = [
          'b1',
          'b2',
          'b3',
          'b4',
          'b5',
          'b7',
          'b8',
          ...Array.from({ length: 22 }, (_, i) => 'c' + (i + 1)),
          'c24',
          'c30',
          'c31',
          'c32',
          'c33',
          'c34',
          'c35',
        ],
        J = ['b6', 'c15', 'c16', 'c40', 'c41', 'c42', 'c43', 'c44', 'c45', 'c46', 'c47', 'c48'],
        odd = {
          c12: night,
          c42: rain || V > 250,
          c43: F.torn || (Bd.X?.size ?? 0) > 1,
          c45: F.torn,
          c48: F.torn || rain,
        };
      const free = (n) =>
        fits(n) &&
        (n in odd ? odd[n] : !0) &&
        !(/^c(15|16|4\d)$/.test(n) && !seen) &&
        !(now - (chat[n] ?? -1e9) < 1100);
      let a = (gta && seen && Math.random() < 0.5 ? J : L).filter(free);
      if (!a.length) a = L.filter(free);
      if (!a.length) return;
      const n = pick(a),
        t =
          { b4: ['b4t', 'b4p'], b5: ['b5t'] }[n] ||
          (T[n + 'p'] && !TF.has(n)
            ? [n + 'p', n + 't', n === 'c5' ? 'c5r' : null]
            : [n + 't', T[n + 'p'] ? n + 'p' : null]);
      chat[n] = now;
      talk(t, { pri: 1, wait: 3, v: 0.5, delay: 0 });
    }
  };
  /* from the stand to the runway (ride.js drives): every stage has its call. True as long as he is not on the runway */
  const rollOut = () => {
    if (typeof Rd === 'undefined' || !Rd.on) {
      /* skipped: nobody finishes a sentence about the push back */
      if (F.gk) Atc.cut();
      F.gk = 0;
      return !1;
    }
    const k = Rd.k === 'out' && Rd.w && Rd.w.out.L - Rd.s < 420 ? 'near' : Rd.k;
    if (k !== F.gk) {
      F.gk = k;
      const e = {
        board: 'push',
        wait: 'taxi',
        near: 'tower',
        hold: Ax.busy?.(Rd.w?.h.r) ? 'hold' : '',
        line: 'lineup',
      }[k];
      if (e) Atc.ev(e, { wait: 7, delay: k === 'board' ? 1 : 0.3, if: () => Rd.on });
    }
    return !0;
  };
  /* conversations of others: when each was heard; in these the controller speaks first */
  const chat = {},
    TF = new Set(['c3', 'c10', 'c18', 'c19', 'c20']);
  /* ================= on the ground ================= */
  const ground = (c, V, apt) => {
    const p = S.pos,
      rw = S.rw,
      cls = City.cls(p.x, p.z);
    if (S.down === null || !S.down) {
      /* cleared, but he does not go */
      if (F.tkl && now > F.tkl && V < 2 && rw) {
        F.tkl = 0;
        talk(['tkl', 'tklr'], { pri: 4, wait: 10 });
      }
      /* he changes his mind on the runway */
      if (rw && V > 32) F.gx = Math.max(F.gx || 0, V);
      if (F.gx > 32 && V < F.gx - 9 && S.thr < 0.25 && cd('rj', 120)) {
        const h = F.gx > 60;
        F.gx = 0;
        talk(['rj1', h ? 'rj2t' : 'rj1t', h ? null : 'rj1r'], { pri: 7, wait: 5, delay: 0.3 });
      }
    }
    /* the end of the runway comes closer */
    if (rw && V > 42) {
      const s = Math.sign(S.vel.x * rw.r.ux + S.vel.z * rw.r.uz) || 1,
        left = rw.r.L / 2 - s * rw.s;
      if (left < V * 7 && left > 60 && cd('re', 60)) talk(['re1'], { pri: 7, wait: 1.5, delay: 0 });
    }
    if (!apt || F.em || F.gk) return;
    if (!rw && cls === 3 && V > 19 && V < 60 && now - (F.dnT || -99) > 6)
      rem('gq', 45, ['gq1', 'gq2'], 'gqr', { pri: 4 });
    F.gg = !rw && cls > 0 && cls !== 3 && V > 3 ? (F.gg || 0) + dt1 : 0;
    if (F.gg > 1.2) rem('grass', 60, ['gs1', 'gs2'], 'gsr', { pri: 5 });
    /* landed, off the runway: ground control takes over */
    if (F.dn && !rw && V < 16 && !F.gn && now - F.dnT > 5) {
      F.gn = 1;
      talk([any(['gn1', 'gn2'], 100), ['gc2', 1.2], 'gc2r'], { pri: 4, wait: 14 });
    }
    if (!F.dn) F.gn = 0;
    /* waiting: the others go on talking */
    if (now > F.cg && !cur && !q.length) {
      F.cg = now + rnd(22, 38);
      const L = [
        'c2',
        'c5',
        'c6',
        'c7',
        'c11',
        'c12',
        'c13',
        'c20',
        'c22',
        'c30',
        'c31',
        'c33',
        'c34',
        'c35',
        'b1',
        'b4',
        'b7',
      ].filter((n) => fits(n) && !(now - (chat[n] ?? -1e9) < 1100) && (n !== 'c12' || G.skyP?.k === 'night'));
      if (!L.length) return;
      const n = pick(L);
      chat[n] = now;
      talk(
        n === 'b4' ? ['b4t', 'b4p'] : TF.has(n) ? [n + 't', n + 'p'] : [n + 'p', n + 't', n === 'c5' ? 'c5r' : null],
        { pri: 1, wait: 3, v: 0.5, delay: 0 },
      );
    }
  };
  let dt1 = 0.11,
    rp = !1; /* a replay is running */
  /* ---------- for the other parts of the game: something happened that only they know about ---------- */
  const depart = () => (hnd() ? '34R' : AP.c === 'L' ? '25R' : '23');
  const EV = {
    /* at the gate, taxiing, at the runway */
    push: () => {
      const k = any(['gk1', 'gk2'], 100);
      return [[k, k + 't', k === 'gk1' ? 'gkr1' : 'gkr2'], 5];
    },
    taxi: () => [['gtr', 'gc1', 'gc1r'], 5],
    hold: () => [[any(['hr1', 'hr2'], 100), 'hs1', 'hs1r'], 5],
    lineup: () => [[Math.random() < 0.5 ? 'gl1' : ['cl', 'R' + depart(), 'hl1'], any(['hl1r', 'hl2r'], 60)], 5],
    ready: () => {
      const n = depart(),
        w = G.skyP?.rain ? 'tk3' : any(['tk0', 'tk2', loc('tk1')], 200);
      return [[any(['hr1', 'hr2'], 100), ['cl', 'R' + n, w], any(['tkr1', 'tkr2'], 60)], 6];
    },
    clearLanding: () => [[any([loc('ld1'), loc('ld2')]), hnd() ? 'ld1r' : 'ld1Lr'], 6],
    tower: () => [['gw1', 'gw1r'], 4],
    gate: () => [[any(['gd1']), 'gdr'], 4],
    togate: () => [['gc2', 'gc2r'], 4],
    ramp: () => cd('ramp', 30) && [[any(['gx1', 'gx2'], 200), 'gxr3'], 6],
    /* he comes from another airport: one hands over, the next says hello */
    handover: () => [['ho' + AP.c, any(['hor1', 'hor2'], 60), ['hi' + AP.c, 2.2]], 5],
    welcome: () => [['wl' + AP.c, 'wbr'], 5],
    /* from the warning computer */
    ra: () => cd('ra', 40) && [['ra1', 'ra1t'], 7],
    clear: () => cd('ra3', 40) && [['ra3', 'ra3t'], 5],
    bird: () => cd('bird', 60) && [['j19', 'bs', 'bst'], 6],
  };
  Atc.ev = (n, o = {}) => {
    const e = Atc.on && !rp && EV[n]?.();
    return e ? talk(e[0], { pri: e[1], wait: 12, ...o }) : !1;
  };
  Atc.EV = EV;
  Atc.airport = () => AP;
  /* ---------- after the crash: they call, nobody answers ---------- */
  const where = () => {
    let p = S.impact?.pt || S.pos;
    if (S.wreck && Wr.B?.length) {
      const h = Wr.B.find((b) => b.hull && b.on);
      if (h) p = h.p;
    }
    return inApt(p.x, p.z, hnd() ? 2600 : 0) ? 'x6a' : City.ground(p.x, p.z) < 1 ? (hnd() ? 'x6b' : 'x6w') : 'x6c';
  };
  /* somebody sits in there: fear, comfort, last words, relief. Every line at most once in ten minutes, so that it never sounds like a machine */
  const feel = (dt, air, vs, ra, V, L) => {
    F.fk = (F.fk || 0) - dt;
    if (F.fk > 0) return;
    F.fk = 0.12;
    if (!air) {
      F.near = 0;
      if (F.em && S.gnd && V < 4 && !F.q.safe) {
        F.q.safe = 1;
        talk([any(['mS1', 'mS2'], 300), 'mS4', 'mS3'], { pri: 7, wait: 20, delay: 2 });
      }
      return;
    }
    const night = G.u.uNt.value > 0.5,
      T0 = V > 45 ? Math.min(S.ahead?.() ?? 99, vs < -8 ? ra / -vs : 99) : 99;
    /* the tower stays with them */
    if (F.em && now - (F.new || now) > 13 && good() && ra > 250 && T0 > 9) {
      if (!F.q.mT1) ((F.q.mT1 = 1), talk([any(['mT1', 'mT2'], 60), 'mT3'], { pri: 6, wait: 14 }));
      else if (!F.q.mT4 && now - F.new > 40) ((F.q.mT4 = 1), talk(['mT4', 'mT5'], { pri: 5, wait: 14 }));
      else if (!F.q.mW5 && now - F.new > 70) ((F.q.mW5 = 1), talk(['mW5', 'mW6'], { pri: 5, wait: 14 }));
    }
    /* going down and not coming out of it */
    if (F.em && vs < -14 && T0 > 4.5 && T0 < 16 && S.fail > 0.2 && cd('fall', 11)) {
      const P2 = [
        ['mL11', 'mL12'],
        ['mL3', 'mL4'],
        ['mL14', 'mL15'],
        ['mW3', 'mW4'],
        ['mL9'],
        ['mL2'],
        ['mL1'],
        ...(night ? [['mL10']] : []),
      ].filter((a) => !(now - (last[a[0]] ?? -1e9) < 600));
      if (P2.length) talk(pick(P2), { pri: 9, wait: 2, delay: 0 });
      return;
    }
    if (F.em && T0 < 5 && ra < 240 && vs < -9 && cd('mT6', 90))
      return void talk(['mT6', 'mT7'], { pri: 8, wait: 1.5, delay: 0 });
    /* the last two or three seconds */
    if (T0 < 2.9 && T0 > 0.5 && now - (F.lw ?? -99) > 9 && (S.ahead?.() ?? 99) < 3.2) {
      F.lw = now;
      F.near = now;
      const soft = F.em ? 0.45 : 0.16,
        k =
          Math.random() < soft
            ? one(['mL1', 'mL2', 'mL3'], 600)
            : one(['mB1', 'mB2', 'mB3', 'mB4', 'mL5', 'mL6', 'mL8', 'mL13'], 150);
      if (k && Math.random() < 0.85) talk([k], { pri: 9, wait: 0.6, delay: 0 });
    }
    /* that was close */
    if (F.near && T0 > 12 && now - F.near > 3.5) {
      F.near = 0;
      if (good() && cd('mR', 260)) talk(['mR1', 'mR2', 'mR3'], { pri: 5, wait: 6 });
    }
  };
  Atc.lost = (o = {}) => {
    if (!Atc.on || (F.lost && !o.force) || F.g === 'test') return;
    F.lost = 1;
    /* whatever was being said breaks off */ Atc.cut();
    talk(
      [
        [loc('x1'), 0],
        ['x2', rnd(2.4, 3)],
        ...(Math.random() < 0.6 ? [['x3', rnd(3, 3.8)]] : []),
        ['x4', rnd(3.2, 4.2)],
        ['x5', 1.1],
        [where, 1.8],
        ['x7', 0.7],
        ['x8', 2.6],
        ['x9', 2.4],
        ...(Math.random() < 0.6 ? [[any(['mT8', 'mT10'], 120), rnd(2.6, 3.6)]] : []),
      ],
      { pri: 9, wait: HUSH, delay: o.delay ?? 2.8 },
    );
  };
  /* ---------- every frame. dt: real seconds; c: what the game is doing ---------- */
  Atc.step = (dt, c = {}) => {
    dt = Math.min(dt, 0.1);
    hid = !!c.hide;
    rp = !!c.rep;
    if ($a) $a.hidden = hid;
    if (!(dt > 0)) return;
    now += dt;
    if (Snd.bus?.()) load();
    if (evac > 0) {
      evac -= dt;
      Snd.loop('evac', evac > 0.1 ? 0.11 : 0);
    }
    if (!Atc.on) {
      if (cur || q.length) Atc.cut();
      return;
    }
    if (c.game === 'test' || c.mode === 'menu' || c.mode === 'load') {
      if (cur || q.length) Atc.cut();
      return;
    }
    if (c.mode === 'fly' && S.alive && !c.rep && c.game !== 'jet' && c.game !== 'hero') {
      F.t += dt;
      chk += dt;
      if (chk > 0.11) {
        watch((dt1 = chk), c);
        chk = 0;
      }
    }
    if (cur) {
      cur.t -= dt;
      cur.it.ch.t = now;
      const b = Snd.bus?.();
      if (cur.g && b) cur.g.gain.setTargetAtTime(lvl(cur), b.ac.currentTime, 0.03);
      /* never over a warning: the radio breaks off; what was important is said again afterwards */
      const al = Snd.voice?.();
      if (al && cur.pri < 9 && !Warn.soft(al)) {
        const it = cur.it;
        cutNow(1);
        off();
        gap = 0.3;
        if (it.pri >= 6 && !it.re) q.unshift({ ...it, re: 1, g: 0.2, first: 1, w: now + 5, on: 0 });
        else q = q.filter((x) => x.ch !== it.ch);
        return;
      }
      if ((seatT -= dt) < 0) {
        seatT = 0.25;
        seat();
      }
      if (cur.t <= 0) {
        cur = null;
        gap = 0.12;
        hideT = 0.5;
      }
      return;
    }
    if (hideT > 0 && (hideT -= dt) <= 0) off();
    if (gap > 0) {
      gap -= dt;
      return;
    }
    if (!q.length) return;
    /* what waited too long is dropped with everything that hangs on it; then the most urgent one goes first */
    for (const x of q.slice())
      if (x.first ? now > x.w : x.ch.on && now - x.ch.t > x.g + 7) q = q.filter((y) => y.ch !== x.ch);
    let b = null;
    for (const x of q) if (!b || x.pri > b.pri) b = x;
    if (!b) return;
    b.g -= dt;
    if (b.g > 0) return;
    if (b.first && b.if && !b.if()) {
      q = q.filter((x) => x.ch !== b.ch);
      return;
    }
    /* never against a warning of the aircraft itself, and small talk not against a bell or a horn either */
    if (b.pri < 9 && (Snd.busy?.() || (Warn.loud && b.pri < 6))) return;
    q.splice(q.indexOf(b), 1);
    start(b);
  };
  Atc.set = (v) => {
    Atc.on = v;
    G.save('tk-atc', v ? 1 : 0);
    if (!v) Atc.cut();
  };
  Atc.busy = () => !!cur;
  /* another aircraft that is really close, for the traffic warning */
  Atc.tf = () => (F.nt && now - F.ntT < 0.5 ? F.nt : null);
  /* starting over or a replay cuts off whatever is being said */
  const h0 = Snd.hush;
  Snd.hush = () => {
    h0();
    Atc.cut();
  };
  F = fresh();
  again();
  /* ================= sounds of the flight deck that are not voices ================= */
  /* a short pattern that repeats without a seam. f(t): the wave, s: seconds */
  const mk = (n, s, f) => {
    const b = Snd.bus?.();
    if (!b || Snd.loops[n]) return;
    const r = b.ac.sampleRate,
      N = Math.round(r * s),
      u = b.ac.createBuffer(1, N, r),
      d = u.getChannelData(0);
    for (let i = 0; i < N; i++) d[i] = f(i / r);
    const a = b.ac.createBufferSource(),
      g = b.ac.createGain();
    a.buffer = u;
    a.loop = !0;
    g.gain.value = 0;
    a.connect(g).connect(b.mas);
    a.start();
    Snd.loops[n] = g.gain;
  };
  const gate = (t, on, per) => {
    const x = t % per;
    return Math.min(1, x * 250) * (x < on ? 1 : Math.max(0, 1 - (x - on) * 250));
  };
  const sq = (p) => Math.tanh(Math.sin(p) * 2.6) * 0.62;
  const loops = () => {
    /* autopilot disconnect: a wail that runs up, again and again. The phase is the integral of the pitch, whole turns per run */
    mk('apd', 0.7, (t) => {
      const u = t % 0.35;
      return sq(TAU * (430 * u + 0.5 * (820 / 0.35) * u * u)) * Math.min(1, u * 60, (0.35 - u) * 60);
    });
    /* cabin altitude, or the hull torn open */ mk('cabin', 1.4, (t) => sq(TAU * 310 * t) * gate(t, 0.36, 0.7) * 0.8);
    /* evacuation signal */ mk('evac', 0.72, (t) => Math.sin(TAU * 1900 * t) * gate(t, 0.16, 0.36) * 0.7);
  };
  const note = (b, f, t, d, v, ty = 'sine', f2 = 0) => {
    const o = b.ac.createOscillator(),
      g = b.ac.createGain();
    o.type = ty;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.linearRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.008);
    g.gain.setValueAtTime(v, t + d - 0.02);
    g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(b.mas);
    o.start(t);
    o.stop(t + d + 0.02);
  };
  /* caut: four quick beeps, something wants a look. warn: two-tone siren, act now. alt: the C chord of the altitude alert */
  Snd.tone = (k, v = 1) => {
    const b = Snd.bus?.();
    if (!b) return;
    const t = b.ac.currentTime + 0.01;
    if (k === 'caut') for (let i = 0; i < 4; i++) note(b, 988, t + i * 0.13, 0.075, 0.085 * v, 'triangle');
    else if (k === 'warn')
      for (let i = 0; i < 4; i++) note(b, i & 1 ? 560 : 830, t + i * 0.24, 0.23, 0.075 * v, 'square');
    else if (k === 'alt')
      for (const f of [523.25, 659.26, 783.99]) {
        const o = b.ac.createOscillator(),
          g = b.ac.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.075 * v, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 1.3);
        o.connect(g).connect(b.mas);
        o.start(t);
        o.stop(t + 1.35);
      }
  };
  const i0 = Snd.init;
  Snd.init = async () => {
    await i0();
    try {
      loops();
    } catch {}
  };
}
