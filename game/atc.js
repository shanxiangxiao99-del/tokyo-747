/* The control tower. It sees what the aircraft does, says what a controller would say about it, and the captain answers.
   The voices are in atc.mp3 (one small recording after another), where each one begins is in atc.json; without them only the captions appear. */
const Atc = { on: G.load('tk-atc', '1') === '1', log: [], alt: 0 };
/* key: [who, English, Chinese]. T tower, D departure, C our captain, E emergency desk, P Q H other traffic */
Atc.T = {
  hi1: ['D', 'Sakura 747, Departure, radar contact. Climb and maintain five thousand', '樱花 747，雷达看到你了，爬升到 5000 英尺保持'],
  hi1r: ['C', 'Climb and maintain five thousand, Sakura 747', '爬升到 5000 保持，樱花 747'],
  hi2: ['D', 'Sakura 747, hello, radar contact over the bay. City tour approved, stay above 1,000 feet', '樱花 747，你好，看到你在海湾上空。可以游览市区，高度不要低于 1000 英尺'],
  hi2r: ['C', 'City tour approved, above one thousand. Thank you, Sakura 747', '可以游览，1000 以上，谢谢，樱花 747'],
  hi3: ['D', 'Sakura 747, identified. Traffic is light today. The sky is yours', '樱花 747，已经识别。今天飞机不多，天空是你的'],
  hi3r: ['C', 'Thank you. Sakura 747', '谢谢，樱花 747'],
  hi4: ['D', 'Sakura 747, good to see you. Wind is light, visibility more than ten miles', '樱花 747，很高兴见到你。风很小，能见度很好'],
  hi4r: ['C', 'Copied, thank you. Sakura 747', '收到，谢谢，樱花 747'],
  hw1: ['D', 'Sakura 747, radar contact. Heavy rain over the bay, runways are wet, expect turbulence', '樱花 747，雷达看到你了。海湾上空大雨，跑道湿滑，注意颠簸'],
  hw2: ['D', 'Sakura 747, thunderstorm over the city. Keep well clear of the cells', '樱花 747，市区上空有雷暴，离雷雨云远一点'],
  hwr: ['C', 'We have the weather, Sakura 747', '天气收到，樱花 747'],
  to1: ['T', 'Sakura 747, Tokyo Tower, runway 34 right, cleared for take-off. Wind 180 at 6', '樱花 747，东京塔台，34 右跑道，可以起飞，风向 180，6 节'],
  to1r: ['C', 'Cleared for take-off, 34 right, Sakura 747', '可以起飞，34 右，樱花 747'],
  ab1: ['T', 'Sakura 747, airborne. Contact Departure. Have a good flight', '樱花 747，已离地，联系离场台，一路顺风'],
  ab1r: ['C', 'Over to Departure. Good day', '转离场台，再见'],
  ab2: ['D', 'Sakura 747, Departure, radar contact. Direct Rainbow Bridge', '樱花 747，雷达看到你了，直飞彩虹大桥'],
  ab2r: ['C', 'Direct Rainbow Bridge, Sakura 747', '直飞彩虹大桥，樱花 747'],
  w1: ['D', 'Sakura 747, continue to Tokyo Tower, at or above 1,500', '樱花 747，继续飞往东京塔，高度 1500 英尺以上'],
  w2: ['D', 'Sakura 747, nice view up there. Continue to Shinjuku', '樱花 747，上面风景不错吧，继续飞往新宿'],
  w3: ['D', 'Sakura 747, proceed direct Skytree', '樱花 747，直飞晴空塔'],
  w4: ['D', 'Sakura 747, tour complete. Turn back to Haneda, expect runway 22', '樱花 747，游览结束，返回羽田，预计使用 22 跑道'],
  rg1: ['C', 'Roger, Sakura 747', '收到，樱花 747'],
  rg2: ['C', 'Wilco, Sakura 747', '照办，樱花 747'],
  rg3: ['C', 'Copied. Sakura 747', '明白，樱花 747'],
  ld1: ['T', 'Sakura 747, Tokyo Tower, runway 16 left, cleared to land. Wind 180 at 6', '樱花 747，东京塔台，16 左跑道，可以降落，风向 180，6 节'],
  ld1r: ['C', 'Cleared to land, 16 left, Sakura 747', '可以降落，16 左，樱花 747'],
  cl: ['T', 'Sakura 747,', '樱花 747，'],
  ctl: ['T', 'cleared to land', '可以降落'],
  ctm: ['T', 'cleared to land, you are number one', '可以降落，你是第一个'],
  ctr: ['C', 'Cleared to land, Sakura 747', '可以降落，樱花 747'],
  gu: ['T', 'Sakura 747, check your gear. The wheels are not down', '樱花 747，检查起落架，轮子没有放下来'],
  gur: ['C', 'Gear coming down', '正在放起落架'],
  ga1: ['T', 'Sakura 747, go around. I say again, go around', '樱花 747，复飞。重复，复飞'],
  ga2: ['T', 'Sakura 747, you are not lined up. Go around, climb straight ahead', '樱花 747，你没有对准跑道，复飞，直线爬升'],
  gar: ['C', 'Going around, Sakura 747', '复飞，樱花 747'],
  wb1: ['T', 'Sakura 747, nice landing. Take the next taxiway and contact Ground', '樱花 747，落得漂亮。下一个道口脱离，联系地面'],
  wb2: ['T', 'Welcome back, Sakura 747. That was textbook', '欢迎回来，樱花 747，教科书一样的降落'],
  wb3: ['T', 'Sakura 747, we felt that one up here. Vacate when able', '樱花 747，我们在塔台上都感觉到了，能动就脱离跑道'],
  wb4: ['T', 'Sakura 747, that is not a runway. Stay where you are, vehicles are coming', '樱花 747，那里不是跑道，原地别动，车马上到'],
  wbr: ['C', 'Thank you, Tower. Good to be down', '谢谢塔台，落地真好'],
  be1: ['T', 'Sakura 747, evacuate, evacuate. The fire trucks are with you', '樱花 747，马上疏散，消防车到你旁边了'],
  be2: ['T', 'Sakura 747, we have your position on the water. Boats are on the way. Get everyone out', '樱花 747，看到你在水面上的位置，救援船正在赶来，让所有人出来'],
  ber: ['C', 'Evacuating now', '正在疏散'],
  lo1a: ['T', 'Sakura 747, altitude alert. Check your altitude immediately', '樱花 747，高度警告，马上检查你的高度'],
  lo1b: ['T', 'Sakura 747, you are below minimum safe altitude. Climb', '樱花 747，你低于最低安全高度，请爬升'],
  lo1c: ['T', 'Sakura 747, you are very low over the city. Is everything normal?', '樱花 747，你在市区上空飞得很低，一切正常吗？'],
  lo2a: ['T', 'Sakura 747, climb now! You are down among the buildings!', '樱花 747，马上爬升！你飞到楼群里了！'],
  lo2b: ['T', 'Sakura 747, climb immediately! I say again, climb immediately!', '樱花 747，立即爬升！重复，立即爬升！'],
  lo2c: ['T', 'Sakura 747, there are tall buildings right ahead of you! Climb!', '樱花 747，你正前方就是高楼！爬升！'],
  lo3a: ['T', 'Sakura 747, this is an order. Climb, and leave the city', '樱花 747，这是命令：爬升，离开市区'],
  lo3b: ['T', 'Sakura 747, this is not a request. Climb to 2,000 feet and turn toward the bay', '樱花 747，这不是请求。爬升到 2000 英尺，转向海湾'],
  lo4a: ['T', 'Sakura 747, we can see you from the window. Please do not come any closer', '樱花 747，我们从窗户就看得到你，请不要再靠近了'],
  lo4b: ['T', 'Sakura 747, the whole city is calling us about you', '樱花 747，全城都在打电话投诉你'],
  lo4c: ['T', 'Sakura 747, my coffee is on the floor. Climb!', '樱花 747，我的咖啡都洒地上了，快爬升！'],
  lo4d: ['T', 'Sakura 747, the police helicopter has your number. Climb, please', '樱花 747，警用直升机已经记下你的机号了，请爬升'],
  lo4e: ['T', 'Sakura 747, people on the street are waving at you. They are not saying hello', '樱花 747，街上的人在朝你挥手，但不是在打招呼'],
  clr1: ['C', 'Climbing, Sakura 747', '正在爬升，樱花 747'],
  clr2: ['C', 'Sorry about that. Climbing', '不好意思，正在爬升'],
  lok1: ['T', 'Sakura 747, thank you. Stay above 1,000', '樱花 747，谢谢，保持 1000 英尺以上'],
  lok2: ['T', 'That is better, Sakura 747', '这样好多了，樱花 747'],
  bg1: ['T', 'Sakura 747, did you just fly under the bridge? In a 747?', '樱花 747，你刚才是从桥底下飞过去的？开着 747？'],
  bg2: ['T', 'Sakura 747, that bridge was not in your flight plan', '樱花 747，你的飞行计划里可没有钻桥这一项'],
  bgr: ['C', 'It looked higher on the map', '地图上看着挺高的'],
  gp1: ['T', 'Sakura 747, that was far too close. Say your intentions', '樱花 747，刚才太近了，说明你的意图'],
  gp2: ['T', 'Sakura 747, you just passed between two buildings! Climb, now!', '樱花 747，你刚从两栋楼中间穿过去！马上爬升！'],
  tt1: ['T', 'Sakura 747, this is Tokyo Tower. You are about to hit the other Tokyo Tower!', '樱花 747，这里是东京塔台。你快撞上那座真的东京塔了！'],
  tt2: ['T', 'Sakura 747, keep clear of the tower! Turn away!', '樱花 747，离那座塔远一点！快转开！'],
  sk1: ['T', 'Sakura 747, keep clear of the Skytree. There are people on the deck', '樱花 747，离晴空塔远一点，观景台上有人'],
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
  sp2: ['D', 'Sakura 747, radar shows you close to the speed of sound. That cannot be right', '樱花 747，雷达显示你快到音速了，这不可能吧'],
  spr: ['C', 'Slowing down, Sakura 747', '正在减速，樱花 747'],
  st1: ['T', 'Sakura 747, you are losing height fast! Pull up!', '樱花 747，你掉得很快！拉起来！'],
  st2: ['T', 'Sakura 747, your speed is very low! Nose down, full power!', '樱花 747，你的速度太低了！压机头，加满油门！'],
  pu: ['T', 'Pull up! Sakura 747, pull up!', '拉起来！樱花 747，拉起来！'],
  ht1: ['T', 'Sakura 747, we saw an impact! Say your condition', '樱花 747，我们看到你撞上东西了！报告情况'],
  ht2: ['T', 'Sakura 747, you hit something! Are you all right?', '樱花 747，你撞到东西了！没事吧？'],
  htr: ['C', 'Still flying. Checking the damage', '还在飞，正在检查损伤'],
  fiL: ['T', 'Sakura 747, we see flames from your left wing!', '樱花 747，我们看到你左边机翼在冒火！'],
  fiR: ['T', 'Sakura 747, we see flames from your right wing!', '樱花 747，我们看到你右边机翼在冒火！'],
  mf: ['C', 'Mayday, mayday, mayday. Sakura 747, engine fire', '求救，求救，求救。樱花 747，发动机起火'],
  rm1: ['T', 'Sakura 747, roger mayday. All runways are yours', '樱花 747，收到求救，所有跑道都给你'],
  rm2: ['T', 'Sakura 747, mayday received. Everyone else is holding. Take any runway', '樱花 747，收到求救。其他飞机都在等待，任何跑道都可以用'],
  fo: ['C', 'The fire is out. One engine is shut down', '火灭了，关掉了一台发动机'],
  fot: ['T', 'Copied, the fire is out. Good work', '收到，火灭了，干得好'],
  el1: ['C', 'Mayday, mayday, mayday. Sakura 747, we have lost an engine. It is gone', '求救，求救，求救。樱花 747，我们掉了一台发动机'],
  el2: ['C', 'Another engine is gone. We are losing power', '又掉了一台发动机，动力不够了'],
  es: ['C', 'Sakura 747, one engine has failed. We are all right on three', '樱花 747，一台发动机停了，三台还能飞'],
  est: ['T', 'Roger, Sakura 747. Tell us if you need anything', '收到，樱花 747，需要什么就说'],
  wgL: ['C', 'Mayday, mayday! We have lost part of the left wing!', '求救，求救！左边机翼断了一截！'],
  wgR: ['C', 'Mayday, mayday! We have lost part of the right wing!', '求救，求救！右边机翼断了一截！'],
  wgt: ['T', 'Sakura 747, we see it. Can you still control the aircraft?', '樱花 747，我们看到了。飞机还能控制吗？'],
  wgr: ['C', 'Barely', '勉强可以'],
  wi: ['C', 'The wing is gone! We are going down!', '机翼没了！我们在往下掉！'],
  tl: ['C', 'Mayday! The tail is damaged. We have no rudder', '求救！尾翼坏了，方向舵没有反应'],
  tlt: ['T', 'Understood. Steer with the engines. Everyone else is clear of you', '明白。用左右发动机转向，其他飞机都让开了'],
  gd: ['C', 'We are going down! We are going down!', '我们在往下掉！我们在往下掉！'],
  bp: ['C', 'This is the captain. Brace for impact! Brace! Brace! Brace!', '我是机长，抱头防撞！抱头！抱头！抱头！'],
  lk: ['C', 'We are losing fuel. Fast', '我们在漏油，漏得很快'],
  lkt: ['T', 'Sakura 747, roger. Straight to the runway, no delay', '樱花 747，收到，直接飞向跑道，不用等'],
  fl: ['C', 'Sakura 747, minimum fuel', '樱花 747，油量告急'],
  flt: ['T', 'Sakura 747, roger, minimum fuel. You are number one for any runway', '樱花 747，收到，油量告急，任何跑道你都优先'],
  dr: ['C', 'All four engines are out. We are a glider now', '四台发动机全停了，现在只能滑翔'],
  drt: ['T', 'Sakura 747, roger. If you cannot make a runway, put it down on the bay. It is clear', '樱花 747，收到。如果到不了跑道，就降在海湾里，水面已经清空'],
  byL: ['T', 'The bay is to your left', '海湾在你左边'],
  byR: ['T', 'The bay is to your right', '海湾在你右边'],
  byF: ['T', 'The bay is straight ahead', '海湾就在正前方'],
  byB: ['T', 'The bay is behind you', '海湾在你后面'],
  sl: ['T', 'Sakura 747, when you can, souls on board and fuel remaining', '樱花 747，方便的时候报告机上人数和剩余油量'],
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
  bst: ['T', 'Sakura 747, roger, bird strike. The runway is yours if you need it', '樱花 747，收到鸟撞，需要的话跑道随时给你'],
  x1: ['T', 'Sakura 747, Tokyo Tower, radio check', '樱花 747，东京塔台，听到请回答'],
  x2: ['T', 'Sakura 747, do you read?', '樱花 747，听得到吗？'],
  x3: ['T', 'Sakura 747, if you can hear me, answer on any frequency', '樱花 747，如果听得到，用任何频率回答'],
  x4: ['D', 'Tower, Departure. We have lost radar contact with Sakura 747', '塔台，雷达上已经看不到樱花 747 了'],
  x5: ['T', 'Understood', '明白'],
  x6c: ['E', 'Crash alarm, crash alarm. Aircraft down in the city. All fire and rescue units, respond', '紧急出动，紧急出动。飞机坠落在市区，所有消防和救援队立即出发'],
  x6b: ['E', 'Crash alarm, crash alarm. Aircraft down in the bay. Coast Guard, all boats, respond', '紧急出动，紧急出动。飞机坠入海湾，海上保安厅所有船只立即出发'],
  x6a: ['E', 'Crash alarm, crash alarm. Aircraft down on the airfield. All fire trucks, go now', '紧急出动，紧急出动。飞机坠毁在机场，所有消防车马上出发'],
  x7: ['P', 'Rescue One, on the way', '救援一号，正在赶过去'],
  x8: ['H', 'Helicopter Two, we see the smoke. It is bad', '直升机二号，看到烟了，情况很严重'],
  x9: ['T', 'All stations, the airport is closed. I say again, the airport is closed', '各机注意，机场关闭。重复，机场关闭'],
  tf: ['T', 'traffic,', '注意其他飞机，'],
  tfh: ['T', 'a helicopter, very close', '直升机，离你很近'],
  tfa: ['T', 'an airliner, very close', '客机，离你很近'],
  tfr: ['C', 'Traffic in sight', '看到了'],
  b1p: ['P', 'Tower, Blue Crane 216, six miles out, 34 left', '塔台，蓝鹤 216，还有 6 海里，34 左'],
  b1t: ['T', 'Blue Crane 216, cleared to land, 34 left', '蓝鹤 216，可以降落，34 左'],
  b2p: ['Q', 'Departure, Fuji Wing 801, passing 4,000', '离场，富士翼 801，通过 4000 英尺'],
  b2t: ['D', 'Fuji Wing 801, identified. Climb to 19,000', '富士翼 801，已经识别，爬升到 19000 英尺'],
  b3p: ['H', 'Tower, Helicopter Two, crossing the bay at 500 feet', '塔台，直升机二号，500 英尺穿越海湾'],
  b3t: ['T', 'Helicopter Two, approved. Caution, a heavy 747 is over the city', '直升机二号，同意。注意，市区上空有一架 747'],
  b4t: ['T', 'Harbor 33, line up and wait, 34 left', '海港 33，进跑道等待，34 左'],
  b4p: ['P', 'Line up and wait, 34 left, Harbor 33', '进跑道等待，34 左，海港 33'],
  b5t: ['D', 'All stations, keep the city clear. Heavy 747 on a sightseeing flight', '各机注意，请避开市区，有一架 747 在游览飞行'],
  b6p: ['Q', 'Tower, Blue Crane 505. What is that jumbo doing?', '塔台，蓝鹤 505，那架大飞机在干什么？'],
  b6t: ['T', 'We are asking ourselves the same thing', '我们也想知道'],
  b7p: ['H', 'Tower, Harbor 9, ready at 34 left', '塔台，海港 9，34 左准备好了'],
  b7t: ['T', 'Harbor 9, wind 170 at 7, cleared for take-off', '海港 9，风向 170，7 节，可以起飞'],
  b8p: ['P', 'Departure, Fuji Wing 31, we can see Mount Fuji from here. It is beautiful', '离场，富士翼 31，这里能看到富士山，太美了'],
  b8t: ['D', 'Enjoy it, Fuji Wing 31', '好好欣赏，富士翼 31'],
  R34R: ['T', 'runway 34 right,', '34 右跑道，'],
  R34L: ['T', 'runway 34 left,', '34 左跑道，'],
  R16L: ['T', 'runway 16 left,', '16 左跑道，'],
  R16R: ['T', 'runway 16 right,', '16 右跑道，'],
  R04: ['T', 'runway 04,', '04 跑道，'],
  R22: ['T', 'runway 22,', '22 跑道，'],
  R05: ['T', 'runway 05,', '05 跑道，'],
  R23: ['T', 'runway 23,', '23 跑道，'],
  K1: ['T', '1 o\'clock,', '在你 1 点钟方向，'],
  K2: ['T', '2 o\'clock,', '在你 2 点钟方向，'],
  K3: ['T', '3 o\'clock,', '在你 3 点钟方向，'],
  K4: ['T', '4 o\'clock,', '在你 4 点钟方向，'],
  K5: ['T', '5 o\'clock,', '在你 5 点钟方向，'],
  K6: ['T', '6 o\'clock,', '在你 6 点钟方向，'],
  K7: ['T', '7 o\'clock,', '在你 7 点钟方向，'],
  K8: ['T', '8 o\'clock,', '在你 8 点钟方向，'],
  K9: ['T', '9 o\'clock,', '在你 9 点钟方向，'],
  K10: ['T', '10 o\'clock,', '在你 10 点钟方向，'],
  K11: ['T', '11 o\'clock,', '在你 11 点钟方向，'],
  K12: ['T', '12 o\'clock,', '在你 12 点钟方向，'],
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
      C: ['机长', 'Captain', '#f0b13a'],
      E: ['救援', 'Rescue', '#e8324f'],
      P: ['其他', 'Traffic', '#8d9aa3'],
      Q: ['其他', 'Traffic', '#8d9aa3'],
      H: ['其他', 'Traffic', '#8d9aa3'],
    },
    MI = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20],
    zh = () => document.documentElement.lang[0] === 'z',
    pick = (a) => a[(Math.random() * a.length) | 0],
    rnd = (a, b) => a + Math.random() * (b - a);
  /* ---------- the recordings ---------- */
  let ix = null,
    raw = null,
    busy = 0;
  const mem = new Map();
  const load = async () => {
    if (raw || busy) return;
    busy = 1;
    try {
      const [a, b] = await Promise.all([fetch('atc.json'), fetch('atc.mp3')]);
      if (a.ok && b.ok) {
        ix = await a.json();
        raw = await b.arrayBuffer();
      }
    } catch {}
    busy = raw ? 0 : 2;
  };
  const dec = (k) => {
    const i = ix?.[k],
      b = Snd.bus?.();
    if (!i || !raw || !b) return Promise.resolve(null);
    let p = mem.get(k);
    if (p) {
      mem.delete(k);
      mem.set(k, p);
      return p;
    }
    p = b.ac.decodeAudioData(raw.slice(i[0], i[0] + i[1])).catch(() => null);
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
    st.textContent = `#atc{position:fixed;left:50%;bottom:30px;z-index:2;transform:translate(-50%,6px);display:flex;align-items:center;gap:9px;max-width:min(64vw,860px);padding:6px 14px 6px 7px;border-radius:10px;background:#0a1218b8;font-size:clamp(14px,1.02vw,18px);line-height:1.35;pointer-events:none;opacity:0;transition:opacity .22s,transform .22s,bottom .2s}#atc.on{opacity:1;transform:translate(-50%,0)}#atc b{flex:none;display:flex;align-items:center;gap:5px;padding:2px 8px;border-radius:6px;background:var(--c);color:#08121b;font-size:.86em;font-weight:700;white-space:nowrap}#atc b::before{content:"";width:9px;height:10px;background:linear-gradient(#08121b,#08121b) 0 50%/2px 40% no-repeat,linear-gradient(#08121b,#08121b) 50% 50%/2px 100% no-repeat,linear-gradient(#08121b,#08121b) 100% 50%/2px 60% no-repeat;animation:atcw .5s steps(3) infinite alternate}#atc.dim{opacity:.72}@keyframes atcw{to{background-size:2px 90%,2px 45%,2px 100%}}#atc span{text-wrap:balance;text-shadow:0 1px 3px #000a}@media(max-width:760px){#atc{max-width:94vw}}`;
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
    tag.textContent = q[zh() ? 0 : 1];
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
  const len = (k) => k.reduce((a, x) => a + (ix?.[x]?.[2] || 0.35 + (T[x]?.[1].length || 0) * 0.06), 0);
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
    Atc.log.push([+now.toFixed(1), k.join('+'), words(k)[1]]);
    if (Atc.log.length > 200) Atc.log.shift();
    show(k, it.v && it.v < 0.6);
    const b = Snd.bus?.();
    if (!b || !raw) return;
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
  /* how loud: lower while the aircraft itself is warning, or something explodes */
  const lvl = (c) => c.v * (Snd.busy?.() ? 0.34 : 1) * ((Bl.shake || 0) > 0.9 ? 0.5 : 1);
  /* list: transmissions that belong together, one after the other. pri: 9 mayday .. 1 chatter. wait: how long it may be held back, gap: silence before it */
  const talk = (list, o = {}) => {
    if (!Atc.on || !list[0]) return !1;
    const pri = o.pri ?? 4;
    if (cur && pri >= cur.pri + 3) {
      cutNow(1);
      q = q.filter((x) => x.pri >= pri);
      gap = 0.25;
    }
    let first = 1;
    const ch = { t: now };
    for (const x of list) {
      /* a runway whose number nobody has recorded is left out */
      if (!x || (typeof x === 'string' && x[0] === 'R' && !Atc.T[x])) continue;
      const [k, g] = Array.isArray(x) && typeof x[1] === 'number' ? x : [x, null];
      q.push({ k, pri, ch, g: first ? (o.delay ?? 0.2) : (g ?? rnd(0.35, 0.8)), w: now + (o.delay ?? 0) + (o.wait ?? 7), v: o.v, first, if: o.if, on: first ? o.on : 0 });
      first = 0;
    }
    return !0;
  };
  /* for other parts of the game: one line, or parts of a line, by key */
  Atc.play = (k, o = {}) => talk([k], { pri: 6, ...o });
  Atc.talk = talk;
  /* variants: not the one used last, nor one heard within the last minute or so */
  const one = (a, s = 70) => {
    const L = a.filter((k) => !(now - (last[k] ?? -1e9) < s));
    return L.length ? pick(L) : null;
  };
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
    cg: now + rnd(38, 60),
    ap: null,
    lost: 0,
    wp: 0,
  });
  Atc.reset = (g) => {
    Atc.cut();
    F = fresh();
    F.g = g;
    Atc.alt = 0;
    if (evac) Snd.loop('evac', (evac = 0));
    box();
    if (raw === null && busy !== 1) busy = 0;
  };
  const cd = (k, s) => {
    if (now < (F.cd[k] || 0)) return !1;
    F.cd[k] = now + s;
    return !0;
  };
  /* the eight runway ends: where they begin and which way they lead */
  let RE = null,
    RO = null;
  const ends = () => {
    if (RO !== Pl.RW) (RO = Pl.RW), (RE = null);
    return (RE ??= Pl.RW.flatMap((r) => [
      { n: r.n, x: r.a[0], z: r.a[1], ux: r.ux, uz: r.uz, h: r.h },
      { n: r.m, x: r.b[0], z: r.b[1], ux: -r.ux, uz: -r.uz, h: (r.h + 180) % 360 },
    ]));
  };
  const hnd = () =>
    Ax.all[0].RW.flatMap((r) => [
      { n: r.n, x: r.a[0], z: r.a[1], ux: r.ux, uz: r.uz, h: r.h },
      { n: r.m, x: r.b[0], z: r.b[1], ux: -r.ux, uz: -r.uz, h: (r.h + 180) % 360 },
    ]);
  const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180,
    brg = (x, z) => (Math.atan2(x - S.pos.x, -(z - S.pos.z)) / DEG + 360) % 360,
    clock = (b) => {
      const c = Math.round((((b - S.hdg()) % 360) + 360) % 360 / 30) % 12;
      return 'K' + (c || 12);
    };
  /* the runway that is easiest to reach from here, spoken with its direction and distance */
  const vector = () => {
    let b = null,
      bs = 1e9;
    /* he knows the runways of Haneda by name */
    for (const e of ends().some((e) => Atc.T['R' + e.n]) ? ends() : hnd()) {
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
    return ['cl', 'R' + b.e.n, clock(brg(b.e.x, b.e.z)), 'M' + k];
  };
  const bay = () => {
    const a = wrap(brg(4600, 4200) - S.hdg());
    return Math.abs(a) < 35 ? 'byF' : Math.abs(a) > 135 ? 'byB' : a < 0 ? 'byL' : 'byR';
  };
  const APT = [1250, 8400];
  const inApt = (x, z, r = 3100) => Math.hypot(x - APT[0], z - APT[1]) < r;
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
    o1.d = 1e9;
    const t = (x, y, z, vx, vz, k) => {
      const dx = x - S.pos.x,
        dy = y - S.pos.y,
        dz = z - S.pos.z,
        d = Math.hypot(dx, dy, dz);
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
    }
    talk([...first, ...(n ? [pick(['rm1', 'rm2'])] : []), ...extra], { pri: 8, wait: 14, delay: rnd(0.5, 1.1) });
  };
  /* they asked him to climb: see whether he does */
  const said = () => (F.cl = now);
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
      L = air ? lined() : null;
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
      if (!air) continue;
      if (a === 'wi') {
        F.p.woL = F.p.woR = 1;
        F.em = 1;
        if (cd('wi', 60)) talk(['wi'], { pri: 9, wait: 5, delay: 0.5 });
      } else if (a === 'tl') {
        if (cd('tl', 90)) mayday(['tl'], ['tlt']);
      } else if (cd(a, 90)) mayday([a], ['wgt', 'wgr']);
    }
    let lost = 0,
      nOff = 0;
    Jet.eng.forEach((e, i) => {
      const o = F.e[i],
        gone = !e.p.userData.on,
        fire = e.fire > 0.5 && !gone;
      if (gone) lost++;
      if (gone || !e.on) nOff++;
      if (fire && !o.f) {
        o.f = 1;
        if (cd('fire', 40)) {
          const s = i < 2 ? 'fiL' : 'fiR';
          mayday(Math.random() < 0.5 ? ['mf'] : [s, 'mf']);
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
            if (cd('el2', 12)) talk(['el2'], { pri: 8, wait: 8, delay: 0.7 });
          } else mayday(['el1']);
          F.eg = 1;
        }
        F.new = now;
      } else if (!gone && !e.on && !o.o && !o.f && !Fu.dry && air) {
        o.o = 1;
        if (cd('es', 30)) talk(['es', 'est'], { pri: 6, wait: 12, delay: 1.4 });
      }
    });
    if (air && (S.fail > 0.25 || (!P.wiL.userData.on || !P.wiR.userData.on)) && cd('gd', 45)) talk(['gd'], { pri: 9, wait: 8, delay: 2.2 });
    if (air && F.em && vs < -9 && ra < Math.max(170, -vs * 6) && !L && V > 45 && cd('bp', 60)) talk(['bp'], { pri: 9, wait: 3, delay: 0 });
    /* a knock that broke nothing off */
    if (air && S.shake > 0.93 && !(F.sh > 0.93) && now - (F.new || -9) > 0.7 && V > 50 && cd('hit', 60))
      talk([one(['ht1', 'ht2'], 40), 'htr'], { pri: 6, wait: 8, delay: 1.3, if: () => now - (F.new || -9) > 1.5 });
    F.sh = S.shake;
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
      talk(lost === 4 || Fu.dry || good() ? ['dr', 'drt', [bay, 0.05]] : ['gd'], { pri: 8, wait: 12, delay: 0.9 });
    }
    /* ===== things the game itself makes go wrong ===== */
    if (Tb.cur !== F.tb) {
      const o = F.tb;
      F.tb = Tb.cur;
      if (Tb.cur === 'hyd') talk(['hy', 'hyt'], { pri: 6, wait: 12, delay: 2 });
      if (Tb.cur === 'bolt') talk(['lt', 'ltt'], { pri: 5, wait: 12, delay: 2.4 });
      if (Tb.cur === 'wind') talk(['ws'], { pri: 6, wait: 5, delay: 0.4 });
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
        talk([vector, () => (F.vd < 7 && !F.rs ? ((F.rs = 1), 'ris') : one(['rg1', 'rg2', 'rg3'], 20))], { pri: 6, wait: 12 });
      }
      if (F.ask && now > F.ask) {
        F.ask = 0;
        const l = Fu.level();
        talk(['sl', [l < 0.1 || Fu.dry ? 'slc' : l < 0.4 ? 'slb' : 'sla', 1.1]], { pri: 5, wait: 25 });
      }
      if (F.sv && now > F.sv) {
        F.sv = 0;
        talk([pick(['sv1', 'sv2'])], { pri: 4, wait: 25 });
      }
    }
    /* ===== the first words, and the tour ===== */
    if (!F.hi) {
      const k = c.game;
      if (k === 'tour' && F.t > 0.7) {
        F.hi = 1;
        talk(['to1', 'to1r'], { pri: 5, wait: 12 });
      } else if (k === 'land' && F.t > 0.7) {
        F.hi = 1;
        F.ap = { n: '16L', cl: 1, t: now };
        talk(['ld1', 'ld1r'], { pri: 5, wait: 12 });
      } else if ((k === 'free' || k === 'fire') && F.t > 2.2) {
        F.hi = 1;
        /* started over again and again: no need to say hello every time */ if (now - lastHi < 40) return;
        lastHi = now;
        const r = G.skyP?.rain,
          a = r > 1.2 ? 'hw2' : r ? 'hw1' : k === 'fire' ? 'hi4' : one(['hi1', 'hi2', 'hi3', 'hi4'], 500) || 'hi1';
        if (a === 'hi1') Atc.alt = 5000;
        talk([a, r ? 'hwr' : a + 'r'], { pri: 4, wait: 12 });
      }
    }
    if (c.game === 'tour') {
      if (!F.ab && air && ra > 70) {
        F.ab = 1;
        talk(['ab1', 'ab1r', ['ab2', 4.5], 'ab2r'], { pri: 4, wait: 40, delay: 2.5 });
      }
      if ((c.wp || 0) > F.wp) {
        F.wp = c.wp;
        if (F.wp <= 4) talk(['w' + F.wp, one(['rg1', 'rg2', 'rg3'], 20)], { pri: 4, wait: 15, delay: 2 });
      }
    }
    /* ===== coming in to land ===== */
    if (L && L.al > 700 && S.gear > 0.5 && V < 125) {
      if (!F.ap || F.ap.n !== L.e.n) F.ap = { n: L.e.n, t: now };
      if (!F.ap.cl && now - F.ap.t > 1.6 && L.w < 120 + L.al * 0.06) {
        F.ap.cl = 1;
        talk([['cl', 'R' + L.e.n, pick(['ctl', 'ctm'])], 'ctr'], { pri: 6, wait: 8 });
      }
    } else if (F.ap && !L && air && !inApt(p.x, p.z, 6500) && now - F.ap.t > 60) F.ap = null;
    if (L && L.al < 2600 && L.al > 300 && S.gear < 0.4 && S.gearSet < 0.5 && agl < 210 && V < 118 && vs < 0 && cd('gu', 40)) {
      F.gu = now;
      talk(['gu'], { pri: 7, wait: 3 });
    }
    if (F.gu && now - F.gu < 9 && S.gearSet > 0.5) {
      F.gu = 0;
      talk(['gur'], { pri: 6, wait: 6 });
    }
    if (F.ap?.cl && !F.ap.ga && air && !F.em && L && L.e.n === F.ap.n && L.al < 1500 && L.al > 120 && ra > 22 && (L.w > 85 + L.al * 0.05 || agl > L.al * 0.13 + 95)) {
      F.ap.ga = 1;
      talk([L.w > 85 ? 'ga2' : 'ga1', 'gar'], { pri: 7, wait: 3 });
    }
    if (S.gnd && S.down && V < 48 && !F.dn) {
      F.dn = 1;
      const r = Pl.onRunway(p.x, p.z),
        f = S.down.fpm;
      if (r || inApt(p.x, p.z)) talk([!r ? 'wb4' : f > 620 ? 'wb3' : f < 280 ? pick(['wb2', 'wb1']) : 'wb1', !r || Math.random() < 0.4 ? null : 'wbr'], { pri: 5, wait: 14, delay: 0.8 });
      else talk(['wb4'], { pri: 5, wait: 14, delay: 1.2 });
    }
    if (air && ra > 60) F.dn = 0;
    if (S.belly && G.t - S.belly < 1.5 && V < 3 && !F.be) {
      F.be = 1;
      talk([S.wet ? 'be2' : 'be1', 'ber'], { pri: 8, wait: 12, delay: 0.8 });
      evac = 9;
    }
    if (!air) return;
    /* ===== too low over the city ===== */
    const city = City.ground(p.x, p.z) > 1 && !inApt(p.x, p.z) && !(L && S.gear > 0.4),
      dn = agl < 235 && V > 55 && city && !F.em;
    F.lt = dn ? F.lt + dt : Math.max(0, F.lt - dt * 0.6);
    if (dn) {
      F.up = 0;
      if (F.st === 0 && F.lt > 2.6 && now > (F.quiet || 0)) {
        F.st = 1;
        F.sT = now;
        talk([one(['lo1a', 'lo1b', 'lo1c']) || 'lo1b'], { pri: 4, wait: 6, on: said });
      } else if (F.st === 1 && now - F.sT > 10 && F.lt > 6) {
        F.st = 2;
        F.sT = now;
        talk([(D.ah < 11 && 'lo2c') || (ra < 110 ? one(['lo2a', 'lo2b']) : 'lo2b')], { pri: 5, wait: 6, on: said });
      } else if (F.st === 2 && now - F.sT > 15) {
        F.st = 3;
        F.sT = now + (gta ? rnd(6, 16) : 4);
        talk([one(['lo3a', 'lo3b'])], { pri: 5, wait: 6, on: said });
      } else if (F.st >= 3 && now - F.sT > 30) {
        F.sT = now + rnd(4, gta ? 34 : 16);
        F.st++;
        talk([gta ? one(['lo4a', 'lo4b', 'lo4c', 'lo4d', 'lo4e'], 260) : one(['lo2a', 'lo2b', 'lo3a', 'lo3b'], 55)], { pri: 4, wait: 6, on: said });
      }
    } else if (F.st && agl > 320) {
      F.up = (F.up || 0) + dt;
      if (F.up > 3.5) {
        if (F.st > 1) talk([one(['lok1', 'lok2'])], { pri: 3, wait: 6 });
        F.st = 0;
        F.quiet = now + 18;
      }
    }
    /* he only answers when he really climbs */
    if (F.cl && now - F.cl > 3.6 && !cur && !q.length) {
      if (vs > 5) {
        talk([F.st > 2 && gta && Math.random() < 0.5 ? 'clr2' : 'clr1'], { pri: 4, wait: 4, delay: 0 });
        F.cl = 0;
      } else if (now - F.cl > 9) F.cl = 0;
    }
    /* ===== landmarks ===== */
    if (!F.em)
      for (const [w, h, a] of [
        [Pl.TOWER, 500, F.tt ? ['tt2'] : ['tt1']],
        [Pl.TREE, 634, ['sk1']],
      ]) {
        const dx = w[0] - p.x,
          dz = w[1] - p.z,
          d = Math.hypot(dx, dz);
        if (d < 900 && d > 60 && p.y < h + 50 && (S.vel.x * dx + S.vel.z * dz) / (d * Math.max(V, 1)) > 0.965 && d / V < 6.5 && cd('lm' + h, 75)) {
          if (h === 333) F.tt = 1;
          talk([...a, Math.random() < 0.5 ? 'nmr' : null], { pri: 7, wait: 2 });
        }
      }
    /* ===== tricks ===== */
    if (Sk.n !== F.n) {
      F.n = Sk.n;
      const k = Sk.last;
      if (!F.em) {
        const say = (a, s, r) => a && cd(k, s) && talk([a, r && gta && Math.random() < 0.65 ? r : null], { pri: 5, wait: 6, delay: 0.7 });
        if (k === 'brg') say(one(['bg1', 'bg2']), 45, 'bgr');
        else if (k === 'gap') say(one(['gp2', 'gp1']), 45);
        else if (k === 'near' && (Sk.m || 99) < 11) say(one(['gp1'], 90), 80);
        else if (k === 'roll') say(one(gta ? ['ro1', 'ro2'] : ['ro2', 'ro1']), 60, 'ror');
        else if (k === 'inv') say(one(['iv1']), 70, 'ivr');
        else if (k === 'loop') say(one(['lp1'], 120), 100);
      }
    }
    /* ===== speed ===== */
    F.fs = V > (gta ? 232 : 196) ? (F.fs || 0) + dt : 0;
    if (V > 300 && F.fs > 2 && !F.em && cd('sp2', 200)) talk(['sp2'], { pri: 4, wait: 6 });
    else if (F.fs > 5 && !F.em && cd('sp1', 150)) talk(['sp1'], { pri: 4, wait: 6 });
    F.bo = (S.bo || 0) > 0.6 ? (F.bo || 0) + dt : 0;
    if (F.bo > 3.2 && gta && !F.b1 && !F.em) {
      F.b1 = 1;
      talk(['bo1', 'bor'], { pri: 4, wait: 8 });
    }
    F.sl = D.stall ? (F.sl || 0) + dt : 0;
    if (F.sl > 0.9 && ra > 110 && !S.bad && cd('st2', 70)) talk(['st2'], { pri: 6, wait: 4 });
    F.dv = vs < -48 && ra < 1500 && ra > 230 && !S.bad ? (F.dv || 0) + dt : 0;
    if (F.dv > 0.9 && cd('st1', 60)) talk(['st1'], { pri: 6, wait: 3 });
    /* ===== somebody else is close ===== */
    const o = Atc.near();
    F.nt = o && o.t < 11 && o.d < 1150 ? o : null;
    F.ntT = now;
    if (F.nt && !F.em && F.t > 9 && !F.st && cd('tf', 100)) talk([['cl', 'tf', clock(o.b), o.k === 'h' ? 'tfh' : 'tfa'], 'tfr'], { pri: 5, wait: 2.5, delay: 1.6 });
    /* ===== the frequency is never quite empty ===== */
    if (!F.em && !cur && !q.length && !F.st && now > F.cg) {
      F.cg = now + rnd(62, 95);
      const n = one(['b1', 'b2', 'b3', 'b4', 'b5', 'b7', 'b8', ...(gta && F.t > 90 ? ['b6'] : [])], 400);
      if (n) {
        last[n] = now;
        const a = { b4: ['b4t', 'b4p'], b5: ['b5t'] }[n] || [n + 'p', n + 't'];
        talk(a, { pri: 1, wait: 3, v: 0.42, delay: 0 });
      }
    }
  };
  /* ---------- after the crash: they call, nobody answers ---------- */
  const where = () => {
    let p = S.impact?.pt || S.pos;
    if (S.wreck && Wr.B?.length) {
      const h = Wr.B.find((b) => b.hull && b.on);
      if (h) p = h.p;
    }
    return inApt(p.x, p.z, 2300) ? 'x6a' : City.ground(p.x, p.z) < 1 ? 'x6b' : 'x6c';
  };
  Atc.lost = (o = {}) => {
    if (!Atc.on || (F.lost && !o.force) || F.g === 'test') return;
    F.lost = 1;
    /* whatever was being said breaks off */ Atc.cut();
    talk(
      [
        ['x1', 0],
        ['x2', rnd(2.4, 3)],
        ...(Math.random() < 0.6 ? [['x3', rnd(3, 3.8)]] : []),
        ['x4', rnd(3.2, 4.2)],
        ['x5', 1.1],
        [where, 1.8],
        ['x7', 0.7],
        ['x8', 2.6],
        ['x9', 2.4],
      ],
      { pri: 9, wait: HUSH, delay: o.delay ?? 2.8 },
    );
  };
  /* ---------- every frame. dt: real seconds; c: what the game is doing ---------- */
  Atc.step = (dt, c = {}) => {
    dt = Math.min(dt, 0.1);
    hid = !!c.hide;
    if ($a) $a.hidden = hid;
    if (!(dt > 0)) return;
    now += dt;
    if (!raw && !busy && Snd.bus?.()) load();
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
    if (c.mode === 'fly' && S.alive && !c.rep) {
      F.t += dt;
      chk += dt;
      if (chk > 0.11) {
        watch(chk, c);
        chk = 0;
      }
    }
    if (cur) {
      cur.t -= dt;
      cur.it.ch.t = now;
      const b = Snd.bus?.();
      if (cur.g && b) cur.g.gain.setTargetAtTime(lvl(cur), b.ac.currentTime, 0.06);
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
    for (const x of q.slice()) if (x.first ? now > x.w : x.ch.on && now - x.ch.t > x.g + 7) q = q.filter((y) => y.ch !== x.ch);
    let b = null;
    for (const x of q) if (!b || x.pri > b.pri) b = x;
    if (!b) return;
    b.g -= dt;
    if (b.g > 0) return;
    if (b.first && b.if && !b.if()) {
      q = q.filter((x) => x.ch !== b.ch);
      return;
    }
    /* never against a warning of the aircraft itself */ if (Snd.busy?.() && b.pri < 9) return;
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
    else if (k === 'warn') for (let i = 0; i < 4; i++) note(b, i & 1 ? 560 : 830, t + i * 0.24, 0.23, 0.075 * v, 'square');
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
