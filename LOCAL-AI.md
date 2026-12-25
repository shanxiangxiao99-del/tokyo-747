# 给本地 AI 的活（gpt-oss-20b）

一次做一件，做完在这里打勾，并在 `local-ai` 分支提交。难的优化不是你的事。

- [ ] 1. 新闻：读 `game/news.js` 第 260 到 300 行，照同样的写法，在 `new-lines/news.md` 写 40 条新的坠机和天气标题，中英文都要。不写真实的人、公司和国家，不写血腥。
- [ ] 2. 塔台和机长：读 `game/lines.js` 第 1 到 40 行看格式，在 `new-lines/tower.md` 写 60 句：发动机起火、迷航、低油量、暴风雨。先英文后中文，每句不超过 15 个英文词。
- [ ] 3. 灾难中的绝望对话：在 `new-lines/disaster.md` 写 80 句，机长、副驾驶、乘务长、塔台各 20 句：海啸、地震、台风、陨石。要紧张、真实，不开玩笑。
- [ ] 4. 战斗机：在 `new-lines/fighter.md` 写 60 句：拦截、缠斗、躲导弹、放弃攻击。
- [ ] 5. 找错字：搜 `game/lines.js` 和 `game/news.js` 里的中文，把错字和不通顺的句子列在 `new-lines/typos.md`，写明行号，不要直接改。
- [ ] 6. 找没人用的语音：对 `game/lines.js` 里每个键，在其他 `game/*.js` 里搜一次，把一次都没出现的列在 `new-lines/unused.md`。写一个小的 node 脚本来做，不要一个个读。

全部做完后写一行：`local-ai 做完了`。Kevin 会告诉 Claude 来看。
