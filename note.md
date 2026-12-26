# The subtitle you miss by counting cues

The same source has three instructions. In Spanish the first two fit together, so a reviewer expecting three cues will keep seeing a mismatch after the repair.

```text
seconds   0         1         2         3         4         5
source    [watch dial    )[count        )         [turn left )
draft      [mira + cuenta               )         ............
fixed      [mira + cuenta               )         [gira      )
```

Try comparing the two totals. The draft is 1,300 ms shorter than the source. Only 1,200 ms need attention at the default threshold. There are two uncovered windows, separated by a translated cue and a pause. The first 100 ms are below the threshold. The last 1,200 ms cover an entire instruction. The one-second pause belongs to neither track.

For a stricter pass, run `python3 cue_gap.py source.srt fixed.srt --min-ms 100`. The first 100 ms reappear. Check the edit before changing the timing. A small delay may be intentional.

Try replacing the final Spanish sentence with an unrelated word. The result stays green at 500 ms. Coverage answers a timing question. A bilingual reviewer still needs to check the words.
