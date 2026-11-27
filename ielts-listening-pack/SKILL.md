---
name: ielts-listening-pack
description: 一键生成雅思听力篇目的完整教学材料包。当用户要求为某篇听力材料生成学历案/导学案/互动课件，或提到"雅思听力课件""听力学历案""listening pack"时使用。覆盖素材定位、9-Task 内容设计、docx-js 排版、whisper 音频切割、HTML 课件定制（单表手风琴/口语双按钮）与 QA 全流程。
agent_created: true
---

# IELTS Listening Pack — 听力学历案 + 互动课件一键生成

## Overview

给定一篇雅思听力材料（如 "Cambridge IELTS 18, Test 3, Part 2"），产出两个交付物：

1. **Word 学历案**：学生版 ≤4 页 + 答案页（红字，标注"打印前删除"，不强制分页）；问题式导入 + 雅思口语板块的固定结构；精听录音稿白字挖空
2. **互动 HTML 课件**：投屏用大字体；**所有 UI 指令一律英文**；音频按题切割为独立 mp3；各部分边界处用"框架条"体现听力框架，不整卷呈现；每张题卡带 Understanding Check；每部分配笔记/板书区；四色高亮 + 旁注；答案/遮罩自测开关

先读 `references/workflow.md`（完整 8 步流程 + 踩坑速查表），再按下列步骤执行。

## 配置（使用前设置，避免硬编码个人路径）

- `IELTS_AUDIO_ROOT`：本地音频库根目录，音频命名建议 `audioN = Part N`（audio1 是 Part 1）
- `IELTS_OUTPUT_ROOT`：交付目录；未设置时使用当前工作目录
- 依赖：Node.js + npm `docx`、Python 3、whisper、ffmpeg/ffprobe、LibreOffice + poppler（QA）

## 交付物与命名

- Word: `C{书}-T{test}-Part{part}_{主题}_学历案.docx`
- HTML: `C{书}T{test}P{part}_互动课件/`（index.html + map.png + audio/）
- 输出到 `IELTS_OUTPUT_ROOT` 或当前工作目录

## 工作流概要

1. **素材定位**：优先本地音频库，用开头 55 秒 whisper 转写验证内容与篇目一致；本地无素材再检索合法来源。题目/录音稿/答案优先级：已有讲义 > 检索 > 转写重建。**答案把握 <90% 必须先向用户确认**。
2. **内容设计（9-Task 固定结构）**：Lead-in 三问（经验→背景→预测）→ 真题原序 + 原题号 + STRATEGY → 精听挖空 → 18 条短语表 → 12 词生词表 → Word Bank 乱序填空 8 句 → 写作 → Speaking with New Words → IELTS Speaking Practice（ARE / idea map / OREO 策略 + Part 1/2/3）。
3. **Word 生成**：复制 `assets/word-template/generate.js`，按 `assets/word-template/data.sample.json` 的块结构写 `data.json`，`node generate.js data.json`。
4. **Word QA**：soffice → PDF → pdftoppm → 逐页检查页数、挖空、表格、答案页红字。
5. **音频切割**：whisper medium 转写 → 转写分段与录音稿逐句对照人工定界（锚词自动匹配易误配）→ `scripts/split_audio.py` 切出 `00-intro / q{题号} / full` → 抽查回验。
6. **HTML 课件**：复制 `assets/html-course/index.html`，按 `FILL-1` ~ `FILL-9` 注释替换篇目信息、导入三问、框架条、题卡、生词、口语活动、逐字稿。模板自带全部互动功能，无需改动 JS。
7. **HTML QA**：浏览器/Playwright 检查无报错、播放与进度、笔记 localStorage、填空答案、导航完整；截图看视觉。
8. **交付**：报告页数、切片清单、答案核对提醒（尤其推定的地图题字母）。

## 三条防错铁律

1. **题干必须照抄原句/表格行全文**，只把答案词换成输入空；绝不截成只剩空格附近的短句——空格前后的词常是定位信号词。
2. **Task 6 词库绝不可与答案顺序一致**（否则学生按顺序抄即可），且 HTML 与 Word 的词库顺序要逐字相同。
3. **填空题卡必须嵌入原题完整框架**（表格/笔记提纲/流程图）：表头、栏目标题、全部行、层级缩进一个都不能少；当前题的空格用 `<input data-a>` 嵌在原句原位，其他题的空格用 `<b class="gapnum">N</b><span class="gapdots"></span>` 占位。

## 默认教学设计约定（可按需调整）

- 学生版 4 页 + 答案第 5 页；正文 ≥12pt；题号跨 Part 连续不重编；表格边框统一黑细线
- notes / table completion 类题目用「单表 + 每空题号 + 🔊 行内手风琴」：展开内容出现在该题行后，互斥收起
- 每张卡末尾带 `.check-zone`（1–2 个英文理解核查问题 + Show suggested answers）
- 讲义和课件末尾必须有 Speaking 板块：短语挑战清单 + Retell / Discussion / Role-play / 60-Second Talk
- HTML 所有指令、按钮、提示一律英文（生词中文释义等学习内容除外）
- 不整卷呈现原题；在各部分边界插入框架条（部分标签 + 指令句 + Predictions）
- Excel/Word 词汇材料遵循「Excel 练习 → Excel 答案 → Word 格式 → 排版优化」

## 目录结构

```
SKILL.md                  本文件
references/workflow.md    完整流程与踩坑速查
assets/word-template/     Word 生成脚本 + 自造示例数据
assets/html-course/       互动课件骨架（FILL-1 ~ FILL-9）
scripts/split_audio.py    按题切割音频
```

## 版权提醒

本 skill 只提供工作流和模板，不含任何真题内容、音频或答案。生成的材料请确保素材来源合法，且不要把真题文本/音频提交到公开仓库。
