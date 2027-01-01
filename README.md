# REBEL RUSH · SHIBUYA RUN

东京单地图的 3D 街机赛车。站上涩谷起跑线，穿过斜向斑马线和新宿连续弯，在湾岸的桥顶腾空，再经港区、隧道和樱花大道回到起点。单圈约 3.945 km。街区经过压缩和重排，方便连续竞速。

![Tokyo — Shibuya Crossing](docs/shibuya.jpg)

## 开始跑

使用支持 WebGL 2 的浏览器，建议横屏。开发和测试使用 Node.js 24。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址。主菜单用左右键切换三圈竞速和单人计时，进入 GARAGE 可拖动视角、滚轮缩放、左右选车。SETTINGS 里可调对手难度、画质、速度线、最佳成绩幽灵车、音效和音乐。音频在首次操作后开启。

| 按键 | 操作 |
| --- | --- |
| W / ↑ | 加速 |
| S / ↓ | 制动，停车后继续按住可倒车 |
| A、D / ←、→ | 横向转向 |
| 空格 + 方向 | 手刹漂移。出弯松开手刹和方向，或轻点反向修正 |
| Shift | 消耗氮气。有效漂移和高速巡航可以补充 |
| R | 复位到当前进度附近的空车道 |
| C | 追车、低位、驾驶位、远景 |
| Esc / P | 暂停，Esc 返回或继续 |
| H | 在主菜单打开设置和按键说明 |

三圈竞速从第八位起步。新手可先选 ROOKIE，注意入弯前提前收油，靠墙会丢速度。单人计时以一次发车到完赛为总时间，圈速从首次通过计时线起算。各车成绩与回放按浏览器本地存储分开保存。更换网址、浏览器或移动离线文件后，记录可能不共享。

| 车型 | 风格与特性 |
| --- | --- |
| KAZE-86 | 青粉 07 号宽体，方向响应快 |
| VULCAN-GT-R | 橙黑双条纹肌肉车，起步强，漂移角度大 |
| APEX-V12 | 紫色楔形超跑，极速和抓地力高 |

## 构建、分发与测试

```sh
npm test
npm run build
npm run preview
npm run portable
```

普通部署用 `dist/` 整个目录，通过 HTTP(S) 运行。离线分发用 `artifacts/REBEL-RUSH.html`，将字体、模型、纹理、音乐和运行时代码内联，下载后可用桌面浏览器直接打开，无需 CDN。

```sh
npx playwright install chromium
npm run test:browser
npm run test:victory
```

- 单元与集成测试覆盖排名、反向过线、检查点、复位、漂移回正、三辆车的跳跃落地、计时记录及八车完赛。
- 场景检查加载游戏所用的地标 GLB 和程序生成的街区网格，沿路每米在五个高度横向检测，边缘保留 26 cm 余量。这是抽样回归，窄小或低于采样点的网格仍需视觉复查。
- 排名回归测试用单独的模拟器生成按键序列，在离线成品中只注入按键并控制时间，检查第二圈 HUD、冠军标题和结算第一行是否一致。
- 浏览器测试从离线成品开始，断网运行，在页面发出键盘操作并保存实机截图至 `artifacts/screens/`。测试控制动画时钟，在采样间隔跳过 GPU 绘制，不修改比赛数据。用于验证功能，不代表实际帧率。可用 `CHROMIUM_PATH` 指定 Chromium 可执行文件。

## 工程布局

| 文件 | 职责 |
| --- | --- |
| `src/track.js` | 闭合样条、弧长采样、宽度、坡度和曲率 |
| `src/race.js` | 每秒 120 个固定步长，AI 跟车与超车、接触、累计里程、顺序检查点、过线计时和幽灵记录 |
| `src/city.js`、`src/blocks.js` | 街区、地标摆放、立面图集、道路与桥梁、分区合批 |
| `src/models.js`、`src/view.js`、`src/traction.js` | GLB 与车漆、车库、相机、灯光、轮迹与氮气 |
| `src/main.js`、`src/hud.js`、`src/cockpit.js`、`src/audio.js` | 菜单状态、输入、记录、仪表和声音 |
| `tools/` | Blender 工程、建模脚本、UV 数据、离线打包 |
| `public/` | 运行所需本地资产 |

这是辅助转向的街机驾驶。车辆以沿路距离和车道偏移定位，使用弯道外推、抓地力恢复与侧滑控制。车辆碰撞使用简化包围范围，车道边界约束与护栏共用道路数据。驾驶位使用动态仪表图层。当前没有开放世界、联网对战或跨设备存档。

## 修改资产

使用 Blender 4.3.2 制作。工程依赖相邻的 `public/art/` 目录。游戏使用轻量 GLB，导入后按材质名 Livery 和 Atlas 关联外置贴图。单独打开 GLB 时可能看不到车贴和广告立面。若要直接改模型，先保存一份自己的副本，以下重建命令会覆盖同名输出。

```sh
blender -b -t 4 --python-exit-code 1 -P tools/coachwork.py
blender -b -t 4 --python-exit-code 1 -P tools/landmarks.py
```

建模脚本与运行时代码分开，无需安装 Blender 即可游玩。技术栈采用 Three.js r174、JavaScript ES modules、Vite 和 Web Audio。配乐为本项目生成的原创曲目，音效实时合成。第三方授权见 [Three.js MIT](public/THREE-LICENSE.txt) 和 [Barlow OFL](public/art/OFL.txt)。
