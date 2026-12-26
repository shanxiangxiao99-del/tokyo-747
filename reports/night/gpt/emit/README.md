# 747 建筑扬尘生成实验
基线 main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，game/fx.js blob 21e5dc45d8b9c4fda97a0554f4068418485a9b24。在干净隔离副本根目录放入文件执行

    cp game/fx.js base.js
    git apply --check emit.patch && git apply emit.patch
    node --check game/fx.js && node test.cjs

仅对 du 粒子在输出时计算透明度，保留普通烟雾路径。输入假设为游戏使用的普通数据对象，无 getter 或继承配置。用实际 emit、stepParts、fillParts，合成粒子、固定随机序列和模拟上传对象。100 批逐次核对随机状态与末粒子，逐批比较完整列表及四块渲染缓冲。包含缺省透明度异常输入，原有 NaN 也按一致处理，未修复。evictions 是每批淘汰60粒的触发次数。avoided 为按分支推算的对象展开次数，非实际堆分配。计时每对为旧、新各51200次生成的毫秒数，顺序交替。没有真实场景分布、浏览器GC、GPU或整帧结论。
首版同时改普通烟雾路径，普通组8对中6对变慢，撤回。另起干净副本改用 rejected.patch 和 rejected.cjs 可复现该方案。最终版扬尘5/8、混合4/8、普通3/8更快，计时波动大，仅保留内存候选，暂缓采用。原始结果见两个txt。
