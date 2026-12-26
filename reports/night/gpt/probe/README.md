东京747 24.42 · 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d
在干净临时副本根目录解压，运行
    cp game/fall.js original
    git apply --check probe.patch && git apply probe.patch
    node probe.cjs
复现条件：刚体覆盖第 1、2 层（每层 4 格，层号从 0 起），首次查询为空或自身，触发 Bd.smash 后再次查询返回自身第 4 至 11 格。旧 probe 返回 2，可能导致自身受力或损坏。修复后返回 0。相同楼体的第 3 和 12 格仍允许碰撞。
测试抽取原版与修改版 mine、probe，模拟 Bd 和 City，枚举边界和查询结果。未证明真实地图能触发该查询序列，需实机验证。此补丁独立于 span.patch。
