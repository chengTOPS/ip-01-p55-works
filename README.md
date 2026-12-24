# ip-01-p55-works · 《互动编程》作业提交

> 数字媒体艺术专业 · 创意代码的基本原理

## ▶ 点这里查看我设计的海报

**[▶ 打开在线作品页（GitHub Pages）](https://chengTOPS.github.io/ip-01-p55-works/)**

也可以直接复制这个地址到浏览器：**https://chengTOPS.github.io/ip-01-p55-works/**

| 作品 | 点这里打开 | 说明 |
|---|---|---|
| 抽象几何构成（静态） | [static/index.html](https://chengTOPS.github.io/ip-01-p55-works/static/) | 圆形 / 正方形 / 三角形抽象拼贴；鼠标 X 改变切割强度，空格保存 PNG |
| 手动交互海报（动态） | [dynamic/index.html](https://chengTOPS.github.io/ip-01-p55-works/dynamic/) | 力场推斥 + 点击重组：拖拽推开图形、单击旋转换形、空白处整体错位，R 复位，空格保存 PNG |

## 文件结构

- `index.html` —— 作品索引页，两件作品各一个入口
- `static/index.html` `static/sketch.js` `static/style.css` —— 静态几何构成海报（p5.js 2.3.4）
- `dynamic/index.html` `dynamic/sketch.js` `dynamic/style.css` —— 手动交互动态海报（p5.js 2.3.4）

> 说明：p5.js 通过 CDN 引入（与本地 `p5.js` 同为 v2.3.4），仓库内不重复存放 4.5MB 的库文件。

## 提交要求对照

- 画布一屏适配，打开不出现滚动条错位
- 使用 `for` 循环生成重复元素，不逐个手写
- 配色克制（暖灰纸底 + 墨黑线条 + 朱红 / 钴蓝 / 明黄点缀）
- 动画速度正常，不闪、不抖、不乱跑
- 代码有注释，变量名可读
