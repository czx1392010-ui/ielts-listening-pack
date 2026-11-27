#!/usr/bin/env python3
"""剑桥雅思听力音频按题切割工具。

用法:
  python3 split_audio.py <音频路径> <边界json> <输出目录>

边界 json 格式（两种方式之一）:
1. 显式边界: {"cuts": [["00-intro", 0.0, 48.0], ["q11", 47.5, 110.0], ...], "duration": 423.55}
2. whisper 自动定位: {"anchors": {"q11": "phrase from the transcript", ...}, "intro_end_kw": "Now listen carefully and answer questions"}

边界由 whisper 转写结果 + 录音稿对照人工校验后写入（见 references/workflow.md 第 5 步）。
"""
import json, os, subprocess, sys

def ffprobe_dur(src):
    r = subprocess.run(["ffprobe", "-v", "quiet", "-show_entries", "format=duration",
                        "-of", "csv=p=0", src], capture_output=True, text=True)
    return float(r.stdout.strip())

def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    src, spec_path, outdir = sys.argv[1], sys.argv[2], sys.argv[3]
    os.makedirs(outdir, exist_ok=True)
    spec = json.load(open(spec_path))
    dur = spec.get("duration") or ffprobe_dur(src)

    if "cuts" in spec:
        cuts = [(n, s, e) for n, s, e in spec["cuts"]]
    else:
        # whisper 转写 json（含 segments），按锚词顺序定位每题起点
        ts = json.load(open(spec["whisper_json"]))
        segs = ts["segments"] if isinstance(ts, dict) else ts
        anchors = spec["anchors"]  # 有序 dict
        bounds = []
        for name, kw in anchors.items():
            start = None
            for sg in segs:
                t = sg["text"].lower()
                words = [w for w in kw.split() if len(w) > 3]
                hit = sum(1 for w in words if w.lower().strip(".,!?") in t)
                if hit >= max(1, len(words) - 2):
                    start = sg["start"]
                    break
            if start is None:
                sys.exit(f"anchor not found for {name}: {kw}")
            bounds.append((name, start))
        cuts = []
        for i, (name, st) in enumerate(bounds):
            end = bounds[i + 1][1] - 0.4 if i + 1 < len(bounds) else dur
            cuts.append((name, max(0, st - 0.5), end))
        # intro 段（0 → 第一题段开始前的指令结束点）
        if spec.get("intro_end"):
            cuts.insert(0, ("00-intro", 0.0, spec["intro_end"]))
            cuts[1] = (cuts[1][0], cuts[1][1], spec["intro_end"] + 62 if False else cuts[1][2])
        cuts.append(("full", 0.0, dur))

    for name, s, e in cuts:
        out = os.path.join(outdir, f"{name}.mp3")
        cmd = ["ffmpeg", "-y", "-i", src, "-ss", f"{s:.2f}", "-to", f"{e:.2f}",
               "-vn", "-c:a", "libmp3lame", "-q:a", "3", out]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode != 0:
            sys.exit(f"ffmpeg failed for {name}:\n{r.stderr[-400:]}")
        print(f"{name}: {s:.1f} -> {e:.1f} saved")
    print("ALL DONE")

if __name__ == "__main__":
    main()
