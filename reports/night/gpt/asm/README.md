# 747 接头连通质量查询
基线 main 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。独立测试，以下命令在隔离副本内运行。
基线 main 24.42，wreck.js Git blob 07554d61cefde4d471a4191d586529a9f30ef44f。建筑碰撞使用 Wr.asm 查询仍连在一起的质量。按原顺序登记每个部件关联的接头，保留每次重算时的开关检查、遍历顺序及原有 Wr.t 缓存。未改解算或飞控。
隔离副本根目录执行

    cp game/wreck.js base.js
    git apply --check asm.patch && git apply asm.patch
    node --check game/wreck.js && node test.cjs

测试抽取 joint 与 Wr.asm，模拟部件、向量和四元数。250 张合成连接图各20次开关变化，逐项比较每个部件的质量、分组与组质量，含全断和恢复。results.txt 每对为原版和候选版分别强制重算两万次的 Node 毫秒数，非实飞。45 和 90 为部件数，各有额外4个接头。真实命中频率和长帧贡献未量。
代价为每个部件一个数组，每接头最多两个引用。假定所有部件和连接经 body、joint 构造，接头端点固定。若运行时直接追加、更换端点或删除接头，应同步维护索引。未改变同一 Wr.t 内断裂后缓存可能过期的行为。需检查翼根双接头先后断裂、重开、贴楼擦碰和实际 Wr.asm 调用耗时。
