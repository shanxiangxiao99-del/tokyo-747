# Wr.step / Bd.smash 窄查（v24.38，q=0 真实 lab 数据）

只读代码，未改仓库。实测背景（steps，the usual tower）：most time Wr.step 1.5、Bd.step 1.44、Sh.step 0.81、Ft.kit 0.72；worst step Wr.step self 7.8 / all 22.5 ms，Bd.smash self 3.5 / all 15.4 ms、6x。buildingsteps 里 Bd.smash 还有 all 114.2 ms 99x、103.1 ms 99x、62.4 ms 64x。以下改法全部**没实测**。已核实报告（reports/2026-12-25-bugs-and-ideas-24.38.md）：第 2、3、8 条成立，第 4 条一半，第 1 条（远处碎块时间放大）不成立——不重提；Bd.act 衰减、opq>4000 丢弃、Bd.step(0) trim 已确认，不算新发现。

## 1. Wr.step 最慢段：子步 × 关节求解迭代，诊断量每轮白算（没实测）

`game/wreck.js:1680-1685`：dt=1/60、Wr.t<0.9 时子步 n=15（H=1/900，wreck.js:7），之后 6、再后 4；每子步 `sub()`（wreck.js:1532）里关节求解迭代 8 轮（t>0.9 后 6 轮，wreck.js:1586-1593），约 40 个关节 → 撞击初期约 4800 次 `solve()`/帧，外加每子步约 500 个接触点探测（wreck.js:1638-1650）。这是 Wr.step 居首的原因，结构本身没错（撞击需要细子步）。

白算的部分（改了逐位等价，不改画面不改撞击结果）：

- `solve()`（wreck.js:1189-1220）每轮都算 `j.sf/j.sm/j.dvl/j.dwl`（4 次 `length()` 开方），只有最后一轮的值被屈服循环读（wreck.js:1613-1616）。改 `solve(j,h,last)`，诊断量只在 `last` 时算。
- `F/M/0.16/h` 在迭代间不变（j.d、h 固定），提到 prep 阶段存 `j.Fh/j.Mh`。
- prep 里 `j.k/j.ki` 每子步重算，条件 `j.k===undefined||1` 是死条件（wreck.js:1575）；a.ii/b.ii 建体后不变，`j.ki` 只算一次（j.k 含 ra/rb 长度、会变，保留每子步算）。
- `crackAt`（wreck.js:1114-1124）每次对受力关节跑 `/1$/.test(j.b.k)` 正则，关节创建时预存 `j.crk` 标志。

推测省 Wr self 时间 10–25%（约 0.15–0.35 ms/step），没实测。内部改：sub/solve 是闭包，LAB.swap wrapper 表达不了，验证靠改前改后各跑 steps/buildingsteps 比 most time。

## 2. Wr.step 两个问题：contact 每命中克隆、静止体永不醒（没实测）

- `contact()`（wreck.js:1289 起，克隆在 :1309-1310 附近）每次探测命中都 `P=t1.clone()`，撞塔时每帧几百次；多数命中只是摩擦冲量，根本不用 P。改成用到时（ev/shatter/scar/gear 处）才克隆。逐位等价，减 GC 压力、压 worst step。没实测。
- 静止判定（wreck.js:1694）：`else if(b.rest<1.4) b.rest=0`——rest 超过 1.4 后该体被重力/接触/积分永久跳过（wreck.js:1534、1640、1652），但关节 solve 仍推它的速度。支撑塌了/关节断了/爆炸后，它可能悬在半空不动、速度非零，还反作用于伙伴体。改法：速度/角速度超阈值就醒（去掉 `<1.4` 守卫）——这是正确性修复、会改变结果，须 Kevin/Claude 拍板；保守版只在 solve 里把静止体的 v/w 清零。没实测。

## 3. Bd.smash 计时先纠正读法；级联重扫是放大器（没实测）

实验室计时只包装注册对象属性（game/lab.js:43-79），闭包函数（piece/hide/enter/near9/supN 本体，game/bldg.js:308、411、646、605、424）全算进 Bd.smash self；Fw.push、Bd.open 根本不在 smash 里（Bd.strike 先 smash :1568、再 open :1580、最后 Fw.push :1596；q=0 时 Fw.can 恒假、Fw.push 是 no-op）。递归使 all 重复计数，所以 all−self=11.9 ms 不是墙钟，99x 的 114.2 ms 同理被放大，真实步时更低（没实测拆分）。

6x/99x 的来源是级联（bldg.js:570-601）：每栋 smash 后扫 near9（3×3 个 1024m chunk 全部条目），满足 up（正上方层）或 same（同 seed/中心重叠且非 hou）就递归，传递闭包。三个放大器：

- 无 visited 标记：已砸同组楼在 :578 用 `Bd.L.find` 线性查（上限 q=0 LIM=110），几何满足就再递归，进去 :445 又 find 一次才 no-op 返回。99x 里可能混大量重复空调用（占比没实测）。
- 每栋重扫 near9，哪怕谓词只收 R+50 内（:575）；每栋一次 `City.forget` 全扫 cache（最多 5000 条，game/city.js:2769-2778）。
- Bd.fine=1（:1567-1569）整个递归期间有效，kin 也按细档切，递归路径不查 LIM。

改法（逐字等价，内部改，没实测）：near9 只遍历与 R+50 方形相交的 chunk（通常 1 个而非 9 个）；已砸栋建索引 `(r.bd ??= [])[k]=B`（:563 push 时），:445/:578/:903 改 O(1) 查、已砸直接 continue 不再递归空调用（up 时补 T.on/supN）；City.forget 按格范围 delete 代替全扫。

单塔时 self 大头是格子三重循环+piece（bldg.js:523-561，O(nx·nz·ny)，每格 6 次 put 字符串查表 :243-249/:314-326，OWN[n]=[B,c] 分配 :338）；G 大时级联扫描反超。定论需在两段加内部计数器，wrapper 看不见。

## 4. Bd.smash kin 分帧队列、原楼占位（TASKS.md 第 5 条落地，没实测）

root（被撞栋）同步建，same 的 kin 只登记入队不递归；未建 kin 不 hide，原城市实例就是占位，无空洞无闪烁。up 层保持同步建，避免 Fw 骨架 make 时 tier 重量缺失改变倒塌结果。Bd.step 顶部按 2 ms 预算排空（至少 1 栋、永不丢弃、近者先建，参照 crk 预算 bldg.js:2838-2848）；排队中的 kin 若被直接撞到，晋升同步建保结果；Bd.reset 清队列。队列不丢、不降画质、不改慢动作，代价只是 kin 破碎时刻推迟（任务单已接受）。99 栋排空要几帧没实测。

可用 LAB.swap(Bd,'smash',…) 做测量原型（递归带 grp、root 不带，wrapper 能拦 kin 入队），但 T.on/supN 是闭包补不回，结果不等价，只能量 worst-step 降幅，不能当成品。

## 5. Bd.smash piece/Rf.drop 分配与查表（最小一条，没实测）

Bd.init（bldg.js:188）后缓存 Bd.at 五个 array，piece 内联写、去掉每格 6 次 put 字符串查表；ov（:521）先按足迹距离预筛再进格子循环，grp 大时少做 cells×|ov| 次 mid；Rf.drop（game/roof.js:959-969）每件屋顶物分配 3 个对象，改复用 scratch——Sh.add 只读 p/v/o 不留引用（game/shards.js:697-768），逐字等价。内部改，没实测。

---
## Claude 对着代码核对的结果（12 月 25 日 12:50 am，只读，没有跑）
- **第 1 条成立**：`j.sf/sm/dvl/dwl` 只有最后一轮的值被用到（1613、1616 行）；`j.k===undefined||1` 确实永远为真；F、M 在一次子步里不变。
  - **注意一个陷阱**：1680 行，`Wr.ms > 3` 或一帧超过 22 ms 时，子步从 1/900 自动放粗到 1/480。所以 Wr 变快以后，游戏可能自己换回细子步，每帧时间看起来没省。比较时要同时记下子步数 n，或者固定 n。
- **第 2 条成立**：静止超过 1.4 秒的残骸，关节再推它也不会醒，重力也不再作用。`diag.js` 103 行正好在数「静止但离地 6 米以上」的残骸，和「残骸悬空」对得上。**要改**：速度超过门槛就醒，加一点滞后，避免在地上抖。这会改变结果，周一做，改完看画面。
- **第 3 条成立**：`near9` 每栋扫 9 格；已经砸过的楼还会再递归一次；`City.forget` 扫整个缓存。实验室的 all 把递归里外重复算（lab.js 的 `kids` 不区分同名函数），所以 114.2 ms 是夸大的。改的时候要保持遍历顺序不变，跳过已砸的楼时仍要补 `T.on` 和 `T.s0`。
- **第 4 条方向可以**，但不是逐位等价：`fall.js` 1720 会拿 `Bd.L` 里的楼互相碰，晚建几帧就可能少碰一次。要用 LAB.buildings 比坏楼数，并看画面。
- 第 5 条没有逐行核对，好处小，放最后。
