# 独立抽象渲染资源回滚边界检查

2026-12-26 下午5:08 PST｜Dot 独立云电脑，Node v24.24.0。

根据 Kevin 转交的最新复核，仅研究普通图形资源状态回滚，不读取/执行 0028 实际补丁或正式游戏。既有真实共享属性释放及上下文恢复证据保持不变，不重复当新结果。

本轮用纯 JavaScript 模型明确区分 WebGL2 逻辑读写目标：非默认写目标+另一个读目标，以及默认写目标+非默认读目标；检查 viewport、scissor、scissor enable、clearColor、texture binding、原始异常及临时资源主动清理。两种初始状态各包含正常、分配后异常、绑定后异常、视口变更后异常、清除后异常五种情况。

- 原始对照：简单的恢复 null 模型 0/10；正常结束虽释放了临时对象，但状态不一致，四种异常均没有调用临时对象清理。10组中原始共享目标和模拟像素未变，不据此判断真实画面。
- 候选模型：保存明确的原状态并进行独立回滚及清理，10/10；原始异常全部保留，每轮临时对象剩余0，全部测试结束后模型活对象0。
- [实际运行模型](https://github.com/shanxiangxiao99-del/tokyo-747/blob/dd7006f6fa1d3f7cc5699142bf5fe82b5f938666/reports/night/night-dot-tests/abstract-gl-state-model.cjs)；[原始20个案例JSON](https://github.com/shanxiangxiao99-del/tokyo-747/blob/decb129a4c422929df36918424f85552974c2090/reports/night/night-dot-tests/abstract-gl-state-model-1708.json)。
- [未来可运行的独立本机 WebGL2 fixture](https://github.com/shanxiangxiao99-del/tokyo-747/blob/68cafc08634c505501b4abb319393250937aadca/reports/night/night-dot-tests/abstract-webgl-rollback.cjs)：语法检查通过但这轮没有运行成功。云端 Chromium 启动时真实浏览器可执行文件缺失（exit127），云端浏览器禁止 data URL；未尝试绕过，未访问 Windows。不能将状态模拟当真实 WebGL 验收。

边界：模型不代表实际 WebGL 生命周期、显存、完整资源上传或上下文恢复；未验证 Three.js 内部缓存与原生状态交互。实际 0028 完整补丁没检查，不宣称改好或性能提升。只保存独立测试，不修改 main/正式游戏，不部署共享自动化。
