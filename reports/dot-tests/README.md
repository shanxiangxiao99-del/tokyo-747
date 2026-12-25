# Dot 24.38 → 24.48 局部回归（2026-12-25）

基线 main: c68b069089c6095e863e494209d58bf3cc848558。每种代码改动独立提交。这里的 .json 是各个 Node 脚本 stdout 原样保存，并不是 LAB 输出。
所有 game/*.js 的 node --check 都通过；box.js、main.js、index.html 的版本标记均为 24.48。

## 重跑
从 PR 分支的仓库根目录（需要 Node，使用仓库自带的 three.js 159）：
```sh
git worktree add --detach /tmp/tokyo-24.38 c68b069089c6095e863e494209d58bf3cc848558
export TOKYO_BASE=/tmp/tokyo-24.38
export TOKYO_DOT="$PWD"
for t in fall wreck bldg lab bugs grit; do
  node "reports/dot-tests/$t-compare.js"
done
```

- fall：取两版实际 make, weigh, refresh, solve，固定随机输入，测试楼层固定范围变化、质量更新、弯曲和断裂。对 P、ON、L0、w 的底层字节作比较，另比较诊断值。外部质量函数简化为固定输入。
- wreck：实际 joint、solve、sub、contact、lateral、crackAt；固定 15/6/4 子步，比较状态、旋转和事件。场景接触探测、裂开事件和渲染等外部副作用用测试回调代替。不是完整游戏。
- bldg：实际 smash、near9、supN、City.forget，模拟格子中心、重复楼和上下层。格块创建、渲染和空间查询用测试替身。比较状态、顺序、随机调用次数、缓存键值。
- lab：确定性虚拟时钟下 A→B→A 的递归，只有 all 计时去重；参数检查 47。不是 LAB 性能结果。
- bugs：实际代码片段，验证三项有意改变的结果。队列仍按原来的 pop 顺序和预算处理，不再清空。本次没有改暂停时 trim 或已有自动降级规则。
- grit：原有真实粒子生成 CPU 数据、数量和几何数据逐字节相同。原 20 面近处不变，远处不足 1 像素且距离>20 米时，原六角外轮廓的一个面保留 4 个三角形；其余 16 个三角形的所有顶点提前退出。仍提交相同数量的三角形，不承诺 GPU 性能提升。玻璃与细屑使用原池；未改细屑着色器。建筑 shader 的静态条件核对 48 例。实际 GPU shader 编译及画面没检查。

## 没检查 / 不可合并前提
本地 Chromium 启动器存在但实际二进制不存在，安装 Playwright Chromium headless shell 被 HTTP 403 拒绝。本地分支的 `?lab=1&q=0&run=steps` 没跑成；整个游戏相同输入的逐位对比、五个模式、47 个建筑、暂停、Shader 编译、近远前后对比图与 RTX 4080 帧数都没检查。不把 Node 局部通过当成完整回归，不报帧数。第 6 条是待 GPU 对比验证的实验性候选改法，不能直接合入 main；需要 Kevin/Claude 实机确认画面及 GPU 耗时，否则撤回该部分。

## 24.48 补充（Claude 1:10 am 更新的 solve 报告）
已按最新报告将提前门槛改成 0.0098（保守覆盖 0.022 × 0.45 的浮点舍入）。重新运行 fall-compare.js，stdout 与 fall.json 逐字节相同；全 game/*.js 的 node --check 再次通过。预计算改变双精度运算结合顺序，报告明确说明大量样本逐位相等并不是数学证明，完整游戏回归仍没检查。
