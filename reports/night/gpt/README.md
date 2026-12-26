# 东京747 独立测试记录

基线 24.42 · 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d。补丁独立应用，未改游戏主线。Node 合成测试，不代表浏览器帧率或实际撞楼效果。

|目录|结论|
|---|---|
|span|5000 组楼层归属一致，减少临时数组|
|probe|1920 组模拟中有 24 组排除自身，其余 1896 组不变，实机可达性待查|
|tier|5000 组建筑承重与访问顺序一致，32 个分段时每万次中位数从 35.60 降到 26.65 毫秒|

在本分支根目录逐个执行 bash reports/night/gpt/run.sh span、bash reports/night/gpt/run.sh probe、bash reports/night/gpt/run.sh tier。每次都从基线提取源码，在临时目录验证。原始记录见各目录 results.txt。
