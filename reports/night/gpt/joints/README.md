# 747 残骸接头调度候选
基线 main 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。独立测试，以下命令在隔离副本内运行。
24.42 main，game/wreck.js blob 07554d61cefde4d471a4191d586529a9f30ef44f。仅针对原版 solve 循环，不能与其他改写该循环的补丁直接叠加。每个子步重新统计，完整列表直接使用，部分断裂时按原顺序收集，全断跳过；求解后清除对象引用。依赖 solve 期间不改变 on 和 Wr.J，不重入。
在隔离副本根目录解压并运行

    cp game/wreck.js base.js
    git apply --check joints.patch && git apply joints.patch
    node --check game/wreck.js
    node test.cjs

results.txt、repeat.txt 为最终版。initial.txt 和 second.txt 是撤回的全量收集和 every 预检方案，仅保留原始计时。各行表示128个接头中活跃数量，六组交替运行，每对为旧、新各20000子步的毫秒数。测试从源码提取调度循环，准备和求解算术以计数替代。5000组按顺序比较接头编号，覆盖0.9秒边界、全部断裂、部分断裂及完整状态。未验证真实受力、帧率、GC、接近全完好时的额外扫描成本。下一步在相同撞击中按活跃比例记录 Wr.step 与 P99。
