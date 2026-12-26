# 烟雾与爆炸粒子排序实验
基线 main 24.42 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d，game/fx.js blob 21e5dc45d8b9c4fda97a0554f4068418485a9b24。
仅留作实验。在隔离副本根目录放入本目录文件执行

    cp game/fx.js base.js
    git apply --check smoke.patch && git apply smoke.patch
    node --check game/fx.js && node test.cjs

用原版与候选版 stepParts 和 fillParts，模拟粒子、相机和上传对象。距离已降序时跳过排序，等距保留顺序，NaN 回退原排序。400帧比较粒子ID顺序、四块上传缓冲字节、实例数和更新范围。计时每对为原版与候选版各100帧总毫秒数，起始4200颗。静止组模拟重复绘制，运动组逐帧推进。运动时额外比较可能拖慢，首轮六对中两对变慢，未证实撞击收益，暂缓采用。没有实测真实有序比例、Chrome、显卡或GC。
