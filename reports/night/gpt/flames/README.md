# 东京747 火焰计算候选
基线 main 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。独立测试，以下命令在隔离副本内运行。
main 24.42 game/fx.js blob 21e5dc45d8b9c4fda97a0554f4068418485a9b24
仅在隔离副本根目录解压。combined.patch 包含两项优化。fire.patch 是仅固定火源的备选，二选一。
    
    cp game/fx.js base.js
    git apply --check combined.patch && git apply combined.patch
    node --check game/fx.js
    node test.cjs
    node pipeline.cjs

固定源预存默认风向与归一化结果。若将来风速常量、拉伸公式或风向受天气影响，应同步更新固定路径。第二项将三组实例属性直接写入 Float32 缓冲，保持排序和各档上限。极致档满载每帧少构造240个数组字面量，实际GC未测。
results.txt 为单项微基准，repeat.txt 为组合补丁复跑同一函数测试。每对旧、新各20万次调用，单位毫秒。pipeline.txt 和 repeat-pipeline.txt 对照原版与组合版，使用真实 fillF 和合成火源、相机、模拟上传对象，每对各600次，每次198个候选。逐帧比较三组完整缓冲、实例数及更新范围。负载分布仅供回归。未测试实机画面、GPU、正式关卡与长帧。
