东京747 24.42 · 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d
在该提交的临时副本根目录解压，执行
    cp game/fall.js original
    git apply --check span.patch && git apply span.patch
    node test.cjs
span 在刚体生成、分裂和移除时重建楼层归属。单次遍历保留次序，去掉每个刚体的 filter/map 和展开参数。测试抽取两版函数，weigh 用桩函数替代。每档固定一个合成场景，交替运行，预热三轮后取九轮中位数。未测整机帧时间。
