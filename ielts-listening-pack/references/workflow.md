# 雅思听力学历案 + 互动课件 完整工作流

目标：给定一篇听力材料，产出两个交付物：

1. **Word 导学案**：学生版 4 页以内 + 第 5 页红字答案页，只交 .docx
2. **互动 HTML 课件**：投屏用，音频按题切割、笔记板书、高亮旁注、答案开关

命名建议（可改）：

- Word: `C{书}-T{test}-Part{part}_{主题}_学历案.docx`
- HTML: `C{书}T{test}P{part}_互动课件/index.html` + `map.png`（地图题）+ `audio/*.mp3`
- 统一输出到 `IELTS_OUTPUT_ROOT`，未设置则用当前工作目录

---

## 第 1 步：素材定位（音频 / 题目 / 录音稿 / 答案）

**音频**（按优先级）：

1. 本地音频库 `$IELTS_AUDIO_ROOT`，命名规则建议 `audioN = Part N`
   - 注意 `audio1` 通常是 Part 1；若需要 Part 2 请用 `audio2`
   - 用 ffprobe 看时长，并用开头 55 秒 whisper 转写**验证音频内容与篇目一致**
2. 本地无 → 从合法来源获取音频，下载到工作目录并验证时长（Part 2 通常 4–8 分钟）

**题目 / 录音稿 / 答案**（按优先级）：

1. 已有讲义目录（含白字挖空、答案）
2. 检索合法公开的文本资源（题目、选项、answer key、recording script）
3. 都没有 → whisper 转写音频获得录音稿，题目从录音稿重建；**答案把握不足 90% 时必须先向用户确认**
4. 地图题：地图图片从已有 docx 提取（zipfile 读 `word/media/`），或自行绘制合规示意图

## 第 2 步：内容设计（9-Task 固定结构）

```
头部：IELTS Listening · Learning Sheet / 标题 / Source 行 / Name-Class-Date 行
Learning Objectives（1 段合并 3 条）
Step 1 Pre-listening
  Task 1  Lead-in: Talk About the Topic —— 问题式导入：3 个递进问题
          ①激活个人经验（Have you ever…?）②讨论背景知识（列清单/说原理）
          ③Predict 预测录音内容（点题但留悬念）
          末尾书写行 "New ideas from my partner: ___"；Answer Key 给参考答案
Step 2 While-listening
  Task 2/3/…  题目按原序呈现，保留原始题号；每题附 STRATEGY 解题提示
          地图题：地图截图直接嵌入 Word
Step 3 Intensive Listening
  精听录音稿挖空：挖空白字打印成空（Word 中用白色字体实现），难词黑色加粗只标中文
Step 4 Post-listening
  Task 4  Key Phrases 表（约 18 条，短语+中文，双栏并排）
  Task 5  Vocabulary 表（12 词，Word/IPA/POS/中文，双栏并排）
  Task 6  Use the Phrases —— Word Bank 乱序填空 8 句（注意形态变化）
  Task 7  Writing（每份换一种新文体，50–60 词）+ Peer-check
Step 5 Speaking
  Task 7 Speaking — Speak with New Words（与课件 sec-speaking 完全一致）
Task 8  IELTS Speaking Practice
  话题呼应听力主题；Phrase Bank 10 短语 + STRATEGY（P1→ARE / P2→idea map / P3→OREO）
  + Part 1 三问 + Part 2 cue card + Part 3 三问 + patterns
第 5 页：Answer Key（红字，打印前删除；不强制分页，避免半页空白）
```

排版要求：正文最小字号 12pt；题号跨 Part 连续不重编；表格边框统一黑色细线；英文 Times New Roman 12pt、中文宋体 11pt（表格内）；内容压缩到 4 页、答案第 5 页。

## 第 3 步：Word 生成（docx-js）

用 `assets/word-template/generate.js` + 本篇 `data.json`：

```bash
npm install docx                       # 在项目目录安装一次
cp assets/word-template/generate.js .
cp assets/word-template/data.sample.json data.json
# 按本篇内容改写 data.json
node generate.js data.json
```

**块类型**（generate.js 支持）：

`title / subtitle / meta / h1(pb) / h2(pb) / h2red(pb) / note / num / bullets / table / wordbank / lines / speech / divider / pagebreak / answer / mc(pb) / image / para`

- 挖空白字：speech 块的 `content` 数组用 run 标记
  - `{"k":"t","s":"正文"}` 普通 / `{"k":"b","s":"..."}` 加粗
  - `{"k":"w","s":"..."}` 白字（打印成空）/ `{"k":"a","s":"..."}` 黑色难词标注（配中文注释）
  - `mc` 的 `stem` 同样支持 runs 结构
- 地图题图片：`{"type":"image","path":"map.png","width":520,"height":380}`
- 紧凑参数已内置：页边距 720/851 twips、p() after:60 line:276、表格双栏并排、mc/answer 支持 pageBreakBefore
- 双栏表：18 条短语 → 4 列×9 行 `[28,22,28,22]`；12 词 → 8 列×6 行 `[16,15,6,13,16,15,6,13]`；表格总宽 10204

**data.json 无源可反向重建**：已有成品 docx 可用 python-docx 解析还原（白字 FFFFFF=挖空、红字 FF0000=答案、bold/italic 分类块）。解析坑：

- `str(alignment)` 返回 "CENTER (1)" → 用 `startswith('CENTER')`
- 全文拼接放在 table 分支之后（表格 runs 是 list[str]）
- center+bold 的 `[ Word Bank ]` 会误判为 subtitle → 后处理还原
- speaker run 含冒号，generate.js 又加 ": " → 生成时 `rstrip(':')`

## 第 4 步：Word QA

```bash
soffice --headless --convert-to pdf 文件.docx --outdir .   # 崩溃 DeploymentException → sleep 2 重试
pdftoppm -png -r 90 文件.pdf page
```

逐页检查：4 页学生版 + 第 5 页答案、无跨页断裂、表格无坏换行、挖空呈现为空、答案页全红字。

## 第 5 步：音频按题切割

1. whisper 转写拿时间戳：

   ```bash
   whisper <音频> --model medium --output_format json --output_dir . --fp16 False --language English
   ```

   CPU 上 8 分钟音频约 15 分钟，建议后台跑；小模型在线下载可能失败，优先使用本地已缓存模型。
2. **把转写分段与录音稿逐句对照**，人工确定每题边界（锚词定位可能误匹配，硬编码精确边界最可靠）
3. 切割：

   ```bash
   # 边界 json: {"cuts":[["00-intro",0,48],["q11",47.5,110],...],"duration":423.55}
   python3 scripts/split_audio.py <音频> cuts.json audio/
   ```

   产出：`00-intro.mp3`（指令+看题时间）、`q{题号}.mp3`（每题独立片段，起点提前 0.5s 余量）、`full.mp3`
4. 抽查 2–3 个片段转写回验，确认无串题

## 第 6 步：HTML 课件（模板定制）

复制 `assets/html-course/index.html`，按模板内 `FILL-1` ~ `FILL-9` 标记逐处替换。**模板所有 UI 指令已是英文，新增内容也一律用英文**（生词卡的中文释义等学习内容除外）：

1. title / header / footer 篇目信息
2. 开场卡：3 个导入问题（Lead-in 三问，与 Word Task 1 逐字一致）
3. **框架条（FILL-4a，.fwstrip，id=sec-fwN）**：不整卷呈现原题；框架条只放各部分边界的"部分标签 + 指令句 + 预测区"：
   - `fw-chip` 部分标签（如 "Questions 1–4 · Festival information"）+ `.exam-inst` 指令句（照抄原题，含 ONE WORD ONLY / ONE WORD AND/OR A NUMBER 的准确措辞）
   - **不放残缺表格/提纲**——完整原题框架已嵌入每张填空题卡内
   - 每条末尾配 Predictions 预测区（data-note="fw1"/"fw2"/… 依次编号，不要重复）
   - 导航 SECTIONS 不含框架条；条内 `.exam-inst`/`.exam-table td`/`.exam-notes li` 已在 HL_SEL 中可高亮
4. 题目卡区：按原序复制结构；单选卡复制 opt 结构 + ANSWERS 对象更新；地图题复制 mapitem 结构 + 插入 map.png；填空题复制 qinput 结构（`data-a` = 答案）
   - **铁律③【完整原题框架】**：每张填空题卡内必须嵌入原题完整表格/笔记提纲——表头、栏目标题、全部行（没有空格的行也保留）、层级缩进一个都不能少；当前题空格用 `<input data-a>` 嵌在原句原位，其他题空格用 `<b class="gapnum">N</b><span class="gapdots"></span>` 占位，当前题所在行/条目加 `hl-row` / `hl-item` 高亮
   - **铁律①【完整题干】**：`.qstem` / `.mq` 必须照抄原句/表格行全文，只把答案词替换成空；绝不截成只剩空格附近的短句。表格题要把该行栏目文字一并保留。生成后逐卡核对文本覆盖对应行的完整原句
5. **每张题卡末尾必须带 `.check-zone` Understanding Check**：1–2 个英文理解核查问题 + `Show suggested answers` 按钮
6. 生词卡（Task 4/5）与 Task 6 填空句（`data-a` = 含形态变化的答案）
   - **铁律②【词库乱序】**：`.wordbank` 里 8 个短语顺序绝不可与答案出现顺序一致；且 HTML 与 Word 词库顺序逐字相同
   - 替换 Task 4/5 卡片时，正则必须覆盖整个 vocab-grid 直到下一个 `<h3>`；不能用 `.*?(</div>)`（会在第一张卡闭合处停下）
   - 替换后校验：`grep -c '<div class="vcard">'` 应为 30（18+12），div 开闭平衡、无模板残留关键词
   - 开场卡 3 个短语必须与 Word Task 1 一致
   - Word ↔ HTML 口语配套：Word 含 "Task 7 Speaking — Speak with New Words"，HTML 末尾有 "Task E · Write it up" 指向 Word Task 8
   - **5 页控制**：加口语板块后易超页。压缩顺序：Speaking 文字紧凑化 → speech 行距 line:224/after:10 → h2 before:70/after:40 → 誊写线 before:60；生成后转 PDF 数页数
7. **口语活动（FILL-7）**：位于"完整录音"之前的 Speaking 板块
   - 词汇挑战清单：Task 4/6 的 8 个短语做成 `.sp-word` 胶囊（data-word 属性），localStorage 持久化计数
   - Task A Retell：时间线提示词，至少用 3 个短语；Task B Discussion：3 个讨论题 + sentence starters
   - Task C Role-play：双人情境，用 2 个短语；Task D 60-Second Talk：计时器（最后 10 秒变红 + 结束提示音）
8. **题卡内音频文字稿（FILL-9）**：每张题卡 Understanding Check 下方放 `📄 Show script` 按钮（.scrbtn）+ 折叠 `.script-box`
   - 内容 = 该题音频段逐字稿，按 `SPEAKER:` 分段（.spk 加粗）
   - 重点短语 `.kph` 黄底高亮；中文注释 `.zh-note` 灰色小字；指令/停顿 `.stage` 斜体
   - 顺序硬性规则：audio-bar → ans-row → check-zone → script → note-zone（Notes/Board 永远在最底部）
9. 音频文件名保持 `audio/00-intro.mp3`、`audio/q{N}.mp3`、`audio/full.mp3`

模板自带功能（无需改动）：播放/暂停/继续/循环、进度条点击+拖动、笔记板书区（localStorage）、文字四色高亮+旁注、单选点选判定、答案开关（单题+全部）、Understanding Check 折叠、生词遮罩自测、导航进度、全屏投屏、清除全部标注。

## 第 7 步：HTML QA

浏览器或 Playwright 验证：无 pageerror、播放/暂停保留进度、进度条拖动、笔记 localStorage、填空答案填充、导航完整；截图看视觉。`file://` 协议直接打开即可（audio 相对路径无问题）。

## 第 8 步：交付

1. Word 与 HTML 课件文件夹（index.html + map.png + audio/）复制到输出目录
2. 交付时汇报：页数、切片清单、答案核对提醒（尤其推定的地图题字母）

## 常见坑速查

| 坑 | 处理 |
|---|---|
| audioN ≠ Part N 想当然 | 用开头转写验证篇目内容 |
| whisper 小模型下载失败 | 使用本地缓存模型 |
| soffice DeploymentException | sleep 2 重试 |
| 锚词匹配到错误段落 | 打印全部 segments 人工核对后硬编码边界 |
| generate.js 不支持某块类型 | 改块类型前先查支持列表 |
| 编号冗余 "1. 1)" | 保留 num 块、去掉文本内 "1) " 前缀 |
| 学生版 docx 无答案页 | 答案从录音稿 + 官方 key 推定，<90% 把握先问用户 |
| 模板示例残留 | 生成后搜索模板篇目关键词，确认已全部替换 |
