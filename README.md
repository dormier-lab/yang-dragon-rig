# 小泱 · 观星龙

**[Windows 桌宠预览版](pet/)**　[下载 Yang-Windows.zip](https://github.com/dormier-lab/yang-dragon-rig/raw/refs/heads/main/pet/Yang-Windows.zip) 后完整解压到新文件夹，双击 `Start-Yang.cmd`。首次启动用本机 .NET Framework 4.x 编译并自检。右键选「起身走两步」，按住左键可以拖动。[同速对照两版步态](pet/walk-pair.gif) · [慢放看起身时的裙摆和两步落脚](pet/walk-detail.gif) · [看她把电脑放到腿上再入睡](actions/settle.gif)

![小泱的桌宠步行动作](pet/walk.gif)

**网页动作集**　网页与桌宠共用手绘版造型和动作。[小泱的十一个动作](actions/) 支持慢放和导出透明动图。按 W 让她起身走两步，按 0 让她托着脸睡觉。[熟睡循环](actions/nap.gif) · [前九个动作](actions/nine.gif) · [8 秒近景](actions/preview.gif) · [下载互动网页](https://github.com/dormier-lab/yang-dragon-rig/raw/refs/heads/main/actions/index.html)

**眼部实验**　[小泱的眼睛](eye/) 基于桌面图标原画，支持单眼放大、视线跟随、慢放和原图对照。[下载互动网页](https://github.com/dormier-lab/yang-dragon-rig/raw/refs/heads/main/eye/index.html) · [17 层 PSD](eye/Yang-Eyes.psd)

**早期矢量稿**　[桌面版小泱](desktop/) 保留独立的造型和 76 个图层。肩膀随呼吸起伏，低头看屏幕时会把电脑收近。[互动网页](https://github.com/dormier-lab/yang-dragon-rig/raw/refs/heads/main/desktop/index.html) · [76 层 PSD](desktop/Yang-Desktop.psd)

## 早期实验 · 观星龙

一只捧着星图册的银发小龙。她会抬眼看向指针，低头读书时，眼睛会沿着书页来回移动。

![小泱先看向一旁，低头读书，再抬头](preview.gif)

[下载离线互动版](https://github.com/dormier-lab/yang-dragon-rig/raw/refs/heads/main/index.html) · [下载分层 PSD](https://github.com/dormier-lab/yang-dragon-rig/raw/refs/heads/main/Yang.psd) · [透明立绘](portrait.png) · [图层清单](parts.json)

## 试玩

保存 `index.html`，用浏览器打开即可。所有图形和动作均内嵌，无需联网、相机或麦克风。

- 移动鼠标或用手指拖动，轻点角色可短暂眨眼。数字键 1–5 分别选择注视、读书、眨眼、笑脸和说话。说话模式用预设节奏驱动嘴形，没有音频。
- 右上角可以暂停动作、切换日夜。系统偏好减少动态效果时，初始状态为暂停。
- 打开「图层」，选择组或点击图层名可淡化其余部件。眼睛图标可以隐藏该层，关闭面板会恢复全部图层。

## 分层和绑定

网页用 SVG 和 JavaScript 实现。头、脸、眼球分别跟随视线。眼睑轮廓和裁剪区随开合程度变化。读书时，书页、封面、手和袖口共用一个运动中心。发束、翼尖和吊坠有各自的摆动幅度和相位。

`Yang.psd` 是初始姿势的 1600 × 1800、RGB 8 位透明画稿，共 71 个普通像素层。PSD 使用平铺的图层栈，网页和 `parts.json` 按八组索引。左右以观看者的方向为准。

| 组 | 图层数 | 建模时的控制重点 |
| --- | ---: | --- |
| 龙翼 | 2 | 在翼根旋转，和披肩分开 |
| 后发 | 5 | 发根跟头，发尾延迟摆动 |
| 衣装 | 10 | 领结和星盘跟随呼吸 |
| 耳饰 | 4 | 耳坠绕挂点旋转 |
| 脸部 | 7 | 嘴、龙牙、腮红分别控制 |
| 眼睛 | 16 | 左右眼睑、虹膜、瞳孔、高光和眉毛 |
| 前发 | 15 | 龙角、发束、星盘发夹和链条 |
| 星图册 | 12 | 书封、书页、手指与袖口联动 |

### 接入 Cubism 时

1. 在图像编辑器中复制一份 PSD。为了让默认合成图与网页一致，PSD 中的虹膜、瞳孔和高光已经按眼睑轮廓裁切。大幅转眼前，用 [eyes](eyes/) 中同名的完整图层替换它们。PNG 都带原始透明画布，按左上角对齐，无需缩放。
2. 参考 [Cubism 的 PSD 导入说明](https://docs.live2d.com/zh-CHS/cubism-editor-manual/psd-import/) 导入。先检查默认姿势与 [portrait.png](portrait.png) 的相对位置，再为每只眼睛的完整素材设置对应眼白的裁剪蒙版。虹膜、瞳孔和高光应共用眼球的运动中心。
3. 单独建立眨眼、嘴形、头部角度和读书参数，再做头发、翼尖与耳饰的物理摆动。网页参数可参考 [rig.mjs](rig.mjs) 的 `pose` 函数。网页动画不会随 PSD 转入 Cubism。

目前提供网页绑定原型和分层画稿。尚未在 Cubism Editor 内实测导入，未包含 `.cmo3`、`.moc3` 或面部追踪配置。

## 重建

使用 Node.js 24 测试。依赖由锁文件固定。

```sh
npm ci
npm run build
npm run preview
```

- `rig.mjs` 定义分层图形与动作。`player.js` 和 `stage.html` 负责交互和界面，`bundle.mjs` 生成单文件网页。
- `build.mjs` 分层渲染、裁边和合成，调用 `export-psd.mjs` 写 PSD，再用 ag-psd 回读画布、图层顺序、边界、RGBA 像素和合成图。导出器在可用时嵌入系统 sRGB 配置文件。
- `eye-materials.mjs` 导出未裁切的眼部素材。`preview.mjs` 生成 104 帧循环动图。

## 名字和创作来源

「小泱」是这个观星龙版本的昵称。星盘发夹、斗篷与星图册为本项目另行设计，图形和动画由 AI 辅助编写的矢量代码生成。

- [ZipZipPipe 的《龙娘三视图》](https://www.bilibili.com/opus/1238613841710940181) 展示了 GPT 娘等角色。感谢其 AI 龙娘形象带来的灵感。
- [JerryZRic 的 Q 版设定图投稿](https://github.com/TreapGoGo/deepseek-whale-girl/issues/36) 将 ZipZipPipe 的视频列为参考。[社区画廊](https://iphsiibl.github.io/deepseek-whale-girl-gallery/) 收录的这组图中，第 4 张标作「GPT / 小吉」。

本项目没有打包、描摹或切分上述图稿，也不代表原作者或相关公司的官方作品。参考作品的权利和许可由相应权利人决定。
