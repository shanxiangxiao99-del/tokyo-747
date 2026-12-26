# 东京 747 接触点优化候选
基线 main 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。独立测试，以下命令在隔离副本内运行。
基于 24.42，game/wreck.js 的 Git blob 为 07554d61cefde4d471a4191d586529a9f30ef44f。未提交。与 Duet 0002 修改同一函数，请分开验证。
在隔离副本根目录放入解压内容，按顺序复测

    cp game/wreck.js orig.js
    git apply --check contact.patch
    git apply contact.patch
    node --check game/wreck.js
    node verify.cjs orig.js game/wreck.js

测试提取两版 contact 函数。向量为简化替身，旋转为单位旋转，碰撞探针固定命中，事件及冲量等外部函数模拟。仅比较这些输入的事件位置、顺序、引用共享和物体状态。构造次数不等于实际堆分配。未验证 Chrome、4080 帧时间和 GC。建议同一随机种子、航线和极致画质交替测两版，记录撞后十秒的 P99、长帧、GC 和实际事件比例。若无收益或状态有差异，暂不采用。
扩展测试命令为 node extended.cjs orig.js game/wreck.js，输出见 extended.txt。
