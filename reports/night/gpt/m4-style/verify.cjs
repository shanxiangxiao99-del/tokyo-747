const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const c=fs.readFileSync(process.argv[2],'utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(c)+'\0'+c).digest('hex'),'da96b5f899fbc69eb3ccefbbe0cc82bf33b99872')
const lines=c.split('\n')
for(const [name,start,end,index] of [['City.add',1,lines.length,7],['T',1124,1240,7],['add',1256,1600,7],['poly',1264,1600,7]]){
 let hits={}
 for(let i=start-1;i<end;i++){
  for(const m of lines[i].matchAll(new RegExp('\\b'+name.replace('.','\\.')+'\\s*\\(','g'))){
   if(name==='add'&&lines[i][m.index-1]==='.')continue
   let s=lines.slice(i,i+25).join('\n').slice(m.index+m[0].length),d=0,a=['']
   for(let ch of s){
    if(ch===')'&&!d)break
    if(ch===','&&!d){a.push('');continue}
    if('([{'.includes(ch))d++
    if(')]}'.includes(ch))d--
    a[a.length-1]+=ch
   }
   ;(hits[a[index]?.trim()||'default']??=[]).push(i+1)
  }
 }
 console.log(name,JSON.stringify(hits))
}
const pack=Function('a',c.slice(c.indexOf('    const n = a.length / 9,',c.indexOf('  const inst =')),c.indexOf('    const g = new THREE.InstancedBufferGeometry();',c.indexOf('  const inst =')))+'return B')
const a=[]
for(let i=0;i<56000;i++)a.push(0,0,1,1,i%322,0,.5,i%10,4)
const b=pack(a)
let ties=0
for(let i=3;i<b.length;i+=4){
 assert(Number.isInteger(b[i]))
 ties+=Number(!(b[i]<.5||b[i]>.5))
}
console.log(process.version,{slots:b.length/4,ties})
assert.equal(ties,0)
/*
M4/M7 样式来源复核，续 b723c39。main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。Kevin 指定，供 Claude 评审。
基线根目录 node reports/night/gpt/m4-style/verify.cjs game/city.js。解压可改脚本路径。
手工追踪此前七处。1125 的 T 默认样式来自1121整数表，覆盖值7或3/4。1258 的 add 默认来自1254及各造型整数赋值，1275转发 poly 第八参，默认 st 或3、4、7。1662 来自1661的整数分支。2145、2146、2187来自街区分支的整数常量、整数表或取整式，2201只把1换成2。City.proxy 的0.5为第七个字段种子，样式为8。
以正常随机数在[0,1)为前提，上述路径未发现0.5样式来源。抽取 inst 排序打包，56000条合成整数样式0至9无双类。撤下双类高频优化优先级，保留边界回归。不能据此宣称整仓不存在双类。未查外部调用、真实地图、GPU或帧耗。无游戏补丁。
本地缺少 acorn，改用固定版本逐行括号计数并人工核对。初稿 poly 误取第九参、add 重计 City.add，已改为第八参并排除成员调用。扫描仅用于列定位点，非通用解析器。
City.add {"0":[1962,1963,2156,2180],"1":[1831],"3":[1668,1761,1763],"4":[1866],"6":[1765,2017],"7":[1665,1832,1833,1968,2184,2218],"9":[2196],"q":[1125,1258],"st":[1662,2145,2146,2187],"st === 1 ? 2 : st":[2201]}
T {"7":[1140,1141,1142,1196,1224,1225],"R() < 0.5 ? 3 : 4":[1127],"default":[1151,1168,1181,1182,1183,1184,1185,1191,1203,1204,1205,1211,1221]}
add {"3":[1421],"7":[1301,1342,1364,1416,1419,1440,1473,1475,1487,1488,1545],"q":[1275],"default":[1284,1287,1288,1291,1292,1297,1309,1312,1315,1316,1317,1335,1338,1347,1351,1359,1360,1361,1367,1369,1397,1400,1401,1402,1415,1430,1436,1438,1468,1484,1486,1494,1499,1517,1540,1564,1565],"i % 3 === 2 ? 4 : 7":[1324]}
poly {"3":[1524],"7":[1448,1450,1457,1555,1569],"default":[1386,1453,1455,1552],"i % 2 ? 4 : 7":[1529]}
v24.24.0 { slots: 56000, ties: 0 }
*/
