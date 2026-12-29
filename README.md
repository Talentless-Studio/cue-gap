# Cue Gap

**Three cues in English. Two in Spanish. Is anything missing?**

Compare the time covered by two SRT subtitle tracks before delivery. Run offline with Python 3.10+ and its standard library. No video, account or installed packages required.

Prefer a browser? The [experimental offline viewer](web/README.md) builds a single HTML file with a timeline and both sample translations.

## Try it in a minute

From this directory run

```sh
python3 cue_gap.py source.srt draft.srt
```

```text
00:00:04,000 --> 00:00:05,200  1200 ms
1 gap | 1200 ms flagged
```

The first Spanish cue combines two sentences. That is fine. The final instruction has no subtitle at all. The first command deliberately returns 1. Now check the repaired file.

```sh
python3 cue_gap.py source.srt fixed.srt
python3 -m unittest test_cue_gap
```

Expect `0 gaps | 0 ms flagged` even though the cue counts still differ.

## Use in a delivery check

```sh
python3 cue_gap.py original.srt translated.srt --min-ms 750
```

Each track becomes a sorted union of intervals. The tool subtracts translation coverage from reference coverage and reports each continuous remainder at least as long as the threshold (default 500 ms). Time without a reference cue never counts. Swap inputs to check the other direction. Output contains times and totals, never dialogue.

| Exit | Meaning |
| --- | --- |
| 0 | No gap reached the threshold |
| 1 | Review the printed ranges |
| 2 | Check the arguments, file or SRT structure |

Use numbered UTF-8 SRT blocks separated by blank lines, comma milliseconds and plain timing lines without positioning data. Empty tracks and dialogue containing the literal arrow `-->` are rejected. A translation can cover the right time with the wrong words. Intentional omissions and timing shifts also need human review. See [the worked example](note.md).

MIT · Talentless Studio
