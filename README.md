# 染色体图谱绘制器（Chromomap）

当前版本：2.1.3（全局共用刻度尺 + JPG / TIFF 导出）

一个 Windows 软件，用来绘制基因在染色体上的位置图谱（物理图谱 / 遗传图谱），全中文界面，可一键切换英文。

## 下载即用

到本仓库的 [**Releases**](https://github.com/xiaofengshan2026/chromomap/releases/latest) 页面下载 `chromomap.exe`（约 1.6 MB），**双击即可运行**：

- 程序自动打开浏览器进入绘图界面（地址 `http://127.0.0.1:8377/`，端口被占用时自动顺延）
- 界面已编译进 exe，无需安装、无需 node、无需联网、无需其他任何文件
- 关闭黑色窗口即退出程序
- 仅支持 Windows 64 位；首次运行如提示「未知发布者」，点「更多信息 → 仍要运行」即可

## 功能

- 数据输入：基因位置（5 列）+ 染色体长度（2 列），支持粘贴、txt/csv/tsv、Excel（.xlsx/.xls）
- **区段标注**：在任意染色体的任意区段填充颜色，用于标识片段代换、缺失、插入、易位等事件；支持实心 / 斜线 / 横纹 / 点状 / 边框五种样式，右侧自动排标注，底部自动生成图例
- **着丝点标记**：默认「窄带」样式（染色体在着丝点处向内收腰，收腰处填实心色，与常见文献图一致）；另有缢缩（两侧缺口）、整条色带、横线、右侧三角箭头共五种样式，可标注名称
- **导出水印**：导出的图片默认带水印——每条染色体下方都有一行红色大字「本图片使用染色体图谱绘制器制作」；预览区不显示水印。点导出直接保存带水印图片，不弹任何提示
- **自愿赞赏**：想要无水印图片，在「帮助 → 选项」里勾选「保存无水印版」，之后导出前会先弹出微信赞赏二维码，关闭弹窗即照常保存无水印图片。**是否赞赏完全不影响任何功能**，赞赏入口也常驻「帮助 → 支持作者」
- **中英文切换**：右上角语言按钮一键切换，选择会被记住
- 8 类参数：染色体标题、图谱画布、单染色体容器、染色体、基因位置线、基因名称、位置数值、刻度尺
- **刻度尺控制**：刻度标签可逐项显示单位（如 `0 Mb / 3 Mb / …`）；「刻度尺长度」调整纵向占染色体高度的百分比（%），「刻度线长度」单独调整横向刻度线且各刻度线等长，刻度数值右对齐；短染色体自动减少刻度数量防止文字重叠
- **多条染色体共用一个刻度尺**：在「刻度尺」参数中勾选后，按「列数」分组，每组左侧只画一把刻度尺并共用同一比例尺；组内染色体按长度对齐（组内最长染色体 = 染色体高度参数）
- **区段与着丝点**：取消区段边框宽度可调项，区段宽度固定与染色体相同；区段填充用染色体轮廓裁切，跨着丝点时会随收腰形状裁切，不再溢出染色体外侧
- 5 套主题预设：经典黑白、现代蓝、学术黑白、期刊彩图、深色
- 标签自动避让、染色体渐变填充、容器尺寸自动适配、网格自动排布
- **5 种导出格式**：SVG（矢量）、PNG（1–4 倍，支持透明）、JPG（质量可选）、TIFF（未压缩无损 RGB，300 dpi 元数据）、PDF（矢量）；点击顶栏「导出图谱」统一选择，也可按 `Ctrl+E`
- 工程文件（数据 + 参数）保存与打开
- **导出位置与权限**：浏览器版导出通过浏览器下载完成，不需要管理员权限；文件默认在浏览器下载目录（Edge 可按 `Ctrl+J` 查看）。若只有管理员权限才能导出，请检查浏览器下载目录或「受控文件夹访问」的权限设置，并优先把下载目录改到当前用户可写的位置。
- 全部中文界面（可切英文）

## 目录结构

| 文件 | 说明 |
| --- | --- |
| `rust/` | Rust 程序本体：`src/main.rs` 用标准库 `TcpListener` 起本地服务，`rust-embed` 把 `src/` 界面文件编译进单个 exe |
| `src/` | 界面与绘图引擎（`engine.js` 纯函数渲染、`app.js` 界面逻辑、`i18n.js` 中英文字典、`index.html` / `style.css`、`browser-api.js` 浏览器适配层、`xlsx.full.min.js` Excel 读写、`donate_qr.png` 赞赏二维码）；JPG/TIFF 编码与新版导出面板也在其中 |
| `dist/chromomap.exe` | 编译好的单文件绿色版（双击即用） |
| `tests/` | 回归测试（仅在开发时使用；运行软件本身不需要 Node 或这些依赖） |

## 自行编译

```bash
cd rust
cargo build --release
# 需要 Rust 工具链（GNU 版自带链接器即可）
# 产物是 target/release/chromomap.exe —— 单个 exe，双击即可运行
```

## 自动化测试

测试只在开发时需要 Node.js；运行 exe 本身不需要 Node。

```bash
cd tests
npm install
npm run test:fast   # 引擎 / 界面逻辑 / 浏览器适配层
npm run lint        # ESLint 静态检查
npm test            # 另外启动刚编译的 exe，并用本机 Edge 跑真实导出、缩放、布局与 Excel 测试
```

`npm test` 需要先执行上面的 `cargo build --release`（它使用 `rust/target/release/chromomap.exe`），并安装 Microsoft Edge（或用环境变量 `CHROMOMAP_BROWSER` 指定浏览器可执行文件）。

## 数据格式

列之间用 Tab、空格、逗号或分号分隔，`#` 开头的行是注释。

### 基因位置（5 列）

```
基因名称    起始位置    终止位置    染色体名称    颜色(可选)
AT1G06180.1  1889408  1891158  Chr1
AT1G09540.1  3086159  3087912  Chr1  red
```

### 染色体长度（2 列）

```
染色体名称    长度(bp)
Chr1  30427671
Chr2  19698289
```

### 区段标注（3~6 列）

```
染色体名称  起始位置  终止位置  颜色  标注文字(可选)  样式(可选)
Chr1  12000000  18000000  #ef4444  片段代换
Chr2  5000000   9000000   blue     缺失      斜线
```

样式可填：`实心`（默认）/ `斜线` / `横纹` / `点状` / `边框`，或英文 `solid` / `hatch` / `stripe` / `dots` / `outline`。

### 着丝点（2~4 列）

```
染色体名称  位置  终止位置(可选)  标注文字(可选)
Chr1  15000000
Chr2  9000000  9200000  CEN2
```

只给一个位置时按点状着丝点处理；给出起始和终止时按区间着丝点处理。第 3 列不是数字时会被当作标注文字。

## 示例数据来源

示例用于演示绘图功能；下表的染色体长度、基因坐标与着丝点位置已于 2026-12-15 联网核对。区段标注是功能演示占位，不代表真实变异事件。

| 物种 | 参考版本 | 染色体 | 示例基因 | 着丝点处理 | 来源 |
| --- | --- | --- | --- | --- | --- |
| 拟南芥 | TAIR10 / Araport11 | 5（Chr1–Chr5） | 20 个常用基因符号（FT、FLC、AP1、AP3、AG 等） | TAIR10 文献着丝粒中点，点状显示 | [Ensembl Plants r63 GFF3](https://ftp.ensemblgenomes.ebi.ac.uk/pub/plants/current/gff3/arabidopsis_thaliana/Arabidopsis_thaliana.TAIR10.63.gff3.gz)；着丝粒中点取自 Picart-Picolo et al. 2020 (doi:10.1101/gr.261586.120) 补充材料 |
| 水稻 | IRGSP-1.0 / RAP-DB | 12（Chr1–Chr12） | 16 个真实 RAP 位点（如 Os06g0265000=Hd3a、Os06g0275000=Hd1、Os06g0133000=Waxy） | RGAP 公布的着丝粒附近克隆位置，点状显示 | [Ensembl Plants r63 GFF3](https://ftp.ensemblgenomes.ebi.ac.uk/pub/plants/current/gff3/oryza_sativa/Oryza_sativa.IRGSP-1.0.63.chr.gff3.gz)；[RGAP 着丝粒信息](https://rice.uga.edu/annotation_pseudo_centromeres.shtml) |
| 人类 | GRCh38 | 24（chr1–chr22、chrX、chrY） | 24 个 HGNC 官方符号（BRCA1、BRCA2、CFTR、DMD、SRY 等，每条染色体 1 个） | UCSC hg38 centromere models 汇总的着丝粒区间 | [Ensembl REST GRCh38](https://rest.ensembl.org/)；[UCSC hg38 chrom.sizes](https://hgdownload.soe.ucsc.edu/goldenPath/hg38/bigZips/hg38.chrom.sizes)；[UCSC hg38 centromeres](https://api.genome.ucsc.edu/getData/track?genome=hg38;track=centromeres) |

说明：植物参考基因组的着丝粒边界在不同组装中不统一，因此示例用公开的着丝粒中点/附近位置以点状绘出；人类使用 GRCh38 centromere reference models 的起止区间。示例基因坐标采用数据库中的基因区段（1-based 闭区间）；切换示例时会同时更新基因、染色体长度、区段与着丝点四个输入框。

### 当前示例规模

- 拟南芥：5 条染色体、20 个基因、5 个区段示例、5 个着丝点（布局 5 列 × 1 行）
- 水稻：12 条染色体、16 个基因、4 个区段示例、12 个着丝点
- 人类：24 条染色体、24 个基因、4 个区段示例、24 个着丝点

## 许可证

MIT