# IELTS Listening Pack

一套「雅思听力教学材料」生成工作流：给定一篇听力材料，产出 **Word 学历案（学生版 4 页 + 答案页）** 和 **投屏用互动 HTML 课件**。以 WorkBuddy Skill 的形式封装，也完全可以当作独立工作流参考使用。

> 本仓库只包含**工具、模板和流程约定**，不包含任何雅思真题、录音、录音稿或答案。使用者需自行准备有合法来源的素材。

## 能生成什么

- **Word 学历案**：问题式导入 → 真题原序题目 → 精听录音稿白字挖空 → 短语/生词表 → 乱序填空 → 写作 → 雅思口语演练；答案页红字、打印前可删。
- **互动 HTML 课件**：单文件、可离线 `file://` 打开；音频按题切割、单题播放/循环、进度拖拽、笔记板书（localStorage）、四色高亮与旁注、答案开关、Understanding Check、逐题逐字稿、生词遮罩自测、口语词汇挑战 + 60 秒计时。

## 目录结构

```
ielts-listening-pack/
├── SKILL.md                          # WorkBuddy 技能定义（工作流概要 + 设计约定）
├── references/
│   └── workflow.md                   # 完整 8 步流程、块类型说明、踩坑速查
├── assets/
│   ├── word-template/
│   │   ├── generate.js               # data.json -> docx（docx-js）
│   │   └── data.sample.json          # 自造示例数据，演示全部块类型
│   └── html-course/
│       └── index.html                # 互动课件骨架，FILL-1 ~ FILL-9 标记替换点
├── scripts/
│   └── split_audio.py                # ffmpeg 按题切割音频（whisper 时间戳/手工边界）
├── LICENSE
└── .gitignore
```

## 作为 WorkBuddy Skill 安装

```bash
git clone <你的仓库地址> ~/.workbuddy/skills/ielts-listening-pack
```

重启 WorkBuddy 后即可用自然语言触发，例如：

> 帮我做剑 15 Test 2 Part 1 的听力学历案和互动课件

技能会按 `SKILL.md` → `references/workflow.md` 的顺序执行，并在答案把握不足时先与你确认。

## 手动使用（不依赖 WorkBuddy）

1. **准备素材**：音频、题目、录音稿、答案（来源与版权自行负责）。建议设置环境变量 `IELTS_AUDIO_ROOT`、`IELTS_OUTPUT_ROOT`，避免硬编码个人路径。
2. **写 Word 数据**：复制 `assets/word-template/data.sample.json`，按 `references/workflow.md` 第 2 步的块结构改成自己的内容，保存为 `data.json`。
3. **生成 Word**：

   ```bash
   npm install docx
   node assets/word-template/generate.js data.json
   ```

4. **切音频**：用 whisper 得到时间戳，人工核对每题边界后写 `cuts.json`：

   ```bash
   whisper recording.mp3 --model medium --output_format json --language English
   python3 scripts/split_audio.py recording.mp3 cuts.json audio/
   ```

   产出 `audio/00-intro.mp3`、`audio/q{N}.mp3`、`audio/full.mp3`。

5. **做互动课件**：复制 `assets/html-course/index.html`，按文件内 `FILL-1` ~ `FILL-9` 注释逐处替换篇目信息、导入问题、框架条、题卡、生词、口语活动、逐字稿。结构细节见 `workflow.md` 第 6 步。
6. **QA**：`soffice` 转 PDF → `pdftoppm` 转图逐页检查；浏览器打开 HTML 检查交互（可选 Playwright）。

## 依赖

| 用途 | 工具 |
|---|---|
| Word 生成 | Node.js ≥ 18、npm 包 `docx` |
| 音频转写 | whisper（建议本地已有 medium 模型） |
| 音频切割 | `ffmpeg` / `ffprobe` |
| Word QA | LibreOffice (`soffice`)、poppler (`pdftoppm`) |
| HTML QA（可选） | Playwright / Chromium |

## 默认教学设计约定

这些约定都写在 `SKILL.md` 和模板注释里，可按需修改：

- 学生版 4 页 + 第 5 页红字答案；正文最小 12pt；题号跨 Part 连续、不重新编号
- 题卡题干照抄原题整句/表格行，只把答案换成空
- notes / table completion 用「单表 + 每空题号 + 🔊 行内手风琴」
- Task 6 词库必须乱序，且与 Word 版顺序逐字一致
- 每张题卡带 Understanding Check；课件 UI 指令一律英文
- 讲义与课件末尾都有 IELTS Speaking Practice 板块

## 版权与使用声明

- 本仓库的代码、模板、流程文档以 MIT 许可发布。
- 剑桥雅思、Barron、各类真题/词书等内容的版权归各自权利人所有；本仓库**不提供**这些内容，也不鼓励上传。
- 如果你用真实考试材料生成了课件，请只在合法授权范围内使用与分发，不要把真题文本、音频、答案提交到仓库。

## License

MIT — 见 [LICENSE](LICENSE)。
