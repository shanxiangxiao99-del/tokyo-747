# 东京 747 本地画面增强素材清单

本清单只涵盖这个工作副本新增的贴图。2026 年 12 月 23 日（本机日期）从 Poly Haven 下载。依据 [Poly Haven 素材许可](https://polyhaven.com/license)，下列四套素材均采用 [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)，允许复制、修改和再分发，无强制署名要求。这里列出作者便于追溯。未使用网站预览图、标志或第三方渲染图。

原游戏的代码、模型、声音等不随这些贴图改变许可。原 README 标注 ESC-50 对应录音为 CC BY-NC，限非商业使用。不能据本清单推断整款游戏可商用。

## 来源与用途

| 素材页 | 作者 | 本地用途 | 官方文件清单 |
| --- | --- | --- | --- |
| [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel | 跑道、滑行道、城市道路及高架桥面 | [1K 文件及校验值](https://api.polyhaven.com/files/asphalt_02) |
| [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02) | Rob Tuytel | 停机坪、硬质铺装、楼顶和外墙 | [1K 文件及校验值](https://api.polyhaven.com/files/concrete_floor_02) |
| [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni | 机场草坪、公园和城市绿地的明暗变化 | [1K 文件及校验值](https://api.polyhaven.com/files/grass_ground) |
| [Blue Metal Plate](https://polyhaven.com/a/blue_metal_plate) | Rob Tuytel | 机身及主翼的法线与粗糙度，保留原机身图案和配色 | [1K 文件及校验值](https://api.polyhaven.com/files/blue_metal_plate) |

## 本地文件与直接下载地址

文件保存在 `game/textures/`，共 9 张 1024 × 1024 的 JPEG，合计 4,900,995 字节，约 4.67 MiB。下载时已对照官方文件清单核验字节数和 MD5。下表列出本地文件的 SHA-256，运行游戏时不访问外部素材站。

| 文件及原始地址 | 字节 | SHA-256 |
| --- | ---: | --- |
| [asphalt_02_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_diff_1k.jpg) | 731707 | `1aa5ce99f58a625c71d48cfc3e68b65ca85ccb00f39e045c0a928608a0ea25ed` |
| [asphalt_02_nor_gl_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_nor_gl_1k.jpg) | 1240122 | `42a1c381b53204e83a982db2864479a30bc127bbdeebb1006f8ee51bff099df3` |
| [asphalt_02_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_arm_1k.jpg) | 296770 | `56bd8e591a3db579846fcb5185f60b0651e0bd4ea85c3529c339e6746243c9cf` |
| [concrete_floor_02_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_floor_02/concrete_floor_02_diff_1k.jpg) | 776097 | `6db84a6d87dc50508b9d134d6fbd2b7e876b8081a5f43a118a249ca18de73af5` |
| [concrete_floor_02_nor_gl_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_floor_02/concrete_floor_02_nor_gl_1k.jpg) | 192757 | `fcda391b57a816d646ae15544688be53790478da5cd48dbe514b3c6901415e61` |
| [concrete_floor_02_arm_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_floor_02/concrete_floor_02_arm_1k.jpg) | 146483 | `01d80e4cb4eb4605902d1c1362da1c309fdba5907039acddd9226d893bbd8946` |
| [grass_ground_diff_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grass_ground/grass_ground_diff_1k.jpg) | 876584 | `a79cc5ed65af0f80261b39a383b64a8c5272c5144d724deb43dbc29f0e4cd19b` |
| [blue_metal_plate_nor_gl_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/blue_metal_plate/blue_metal_plate_nor_gl_1k.jpg) | 238025 | `970f0273c9e2e3b4fc8338bfd58a28c413b70ac4d1734d9dc8a136724bde56e6` |
| [blue_metal_plate_rough_1k.jpg](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/blue_metal_plate/blue_metal_plate_rough_1k.jpg) | 402450 | `37168cf57144db28dd0743dab47fbebc09147fac919d5e2b5610b069c0b13a46` |

## 渲染与性能

- `diff` 是漫反射图，`nor_gl` 是 OpenGL 切线空间法线，`arm` 依次保存环境遮蔽、粗糙度和金属度，`rough` 是粗糙度。游戏只使用地面 ARM 的前两个通道。
- [surfaces.js](game/surfaces.js) 在加载时将漫反射图转换为线性亮度，合入环境遮蔽并归一化，保留游戏的地表配色。沥青和混凝土各用一张 RGBA 纹理存放亮度、法线 XY 及粗糙度。草地只取亮度。机身与主翼共享金属贴图数据，单独调整平铺比例和法线强度。
- 高画质在加载时把贴图降采样至 512 × 512，极致保留 1024 × 1024。两档读取相同的本地 JPEG。纹理使用多级渐远过滤，地面着色按像素覆盖的实际距离淡出细节。低画质和原版画面跳过加载。单组解码失败时使用中性纹理或原机体材质，性能面板显示成功加载的组数。
- 增强使用现有 Three.js / WebGL 2 管线，调整日照、云层散射、玻璃、湿地、海面反射和最终锐化。云倒影使用屏幕内可见的云层，在画面边缘淡出。没有接入 NVIDIA DLSS 5 或其他神经渲染模型。

## 第 22 版新增

| 内容 | 来源 | 许可 | 文件 |
| --- | --- | --- | --- |
| 机长、副驾驶和乘客假人的身体、衣服 | [MakeHuman](http://www.makehumancommunity.org/) 基础人体和系统素材包，经本项目的 `tools/people` 调整姿势、简化并改成碰撞假人 | CC0 | `crew.bin`、`crew.jpg`、`cabin.bin`、`people.webp` |
| 塔台、机长和驾驶舱语音 | [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) 语音模型离线合成，加无线电滤波 | Apache-2.0 | `atc.mp3`、`vox.mp3` |

## 多伦多机场布局（yyz.js）

跑道、滑行道、航站楼的位置参照 OpenStreetMap 数据（© OpenStreetMap contributors，[ODbL](https://www.openstreetmap.org/copyright)）量取后手工简化；跑道长度核对自 [OurAirports](https://ourairports.com/airports/CYYZ/runways.html)；一号航站楼屋顶尺寸参考 [Canadian Consulting Engineer](https://www.canadianconsultingengineer.com/features/pearson-international-new-terminal-1-building-structural-engineering/)。游戏文件中没有原始地图数据，旗上的枫叶图形为自绘。

## 第 24 版新增的实拍材质

八套材质来自 [Poly Haven](https://polyhaven.com/license)，全部 CC0，经 GitHub 镜像 [zuujis-cc0](https://github.com/zuujis-cc0/free-game-assets) 下载，逐个核对 SHA-256。`game/textures/mat0` 到 `mat7` 是重新打包后的颜色（除以平均亮度再开方）和法线加粗糙度，1024 × 1024。

| 编号 | 素材 | 用在 |
| --- | --- | --- |
| 0 | [Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02) | 陶瓦屋顶 |
| 1 | [Grey Roof 01](https://polyhaven.com/a/grey_roof_01) | 石板屋顶 |
| 2 | [Roof 09](https://polyhaven.com/a/roof_09) | 旧瓦屋顶 |
| 3 | [Box Profile Metal Sheet](https://polyhaven.com/a/box_profile_metal_sheet) | 金属屋顶 |
| 4 | [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) | 树干 |
| 5 | [Pavement 01](https://polyhaven.com/a/pavement_01) | 备用 |
| 6 | [Rock Face 03](https://polyhaven.com/a/rock_face_03) | 岸边石头 |
| 7 | [White Stucco 02](https://polyhaven.com/a/white_stucco_02) | 房屋外墙 |

- `game/bgm.mp3`：残血时放的曲子，Claude 为这个游戏写的原创曲（用程序合成，没有用任何现成录音或旋律）
