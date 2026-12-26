"""Find uncovered time in two independently segmented SRT tracks."""
import argparse
import re
import sys
from pathlib import Path

STAMP = r"([0-9]{2,}):([0-5][0-9]):([0-5][0-9]),([0-9]{3})"
TIMES = re.compile(STAMP + r"[ \t]+-->[ \t]+" + STAMP)


def milliseconds(fields):
    h, m, s, ms = map(int, fields)
    return ((h * 60 + m) * 60 + s) * 1000 + ms


def stamp(value):
    seconds, ms = divmod(value, 1000)
    minutes, s = divmod(seconds, 60)
    h, m = divmod(minutes, 60)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def intervals(text):
    blocks = re.split(r"\n(?:[ \t]*\n)+", text.removeprefix("\ufeff").strip())
    for i, block in enumerate(blocks, 1):
        lines = block.splitlines()
        match = TIMES.fullmatch(lines[1].strip()) if len(lines) >= 3 else None
        if not match or not lines[0].isdecimal() or any("-->" in s for s in lines[2:]):
            raise ValueError(f"expected numbered SRT with text at block {i}")
        start = milliseconds(match.groups()[:4])
        end = milliseconds(match.groups()[4:])
        if end <= start:
            raise ValueError(f"nonpositive duration at block {i}")
        yield start, end


def coverage(track):
    merged = []
    for a, b in sorted(track):
        if merged and a <= merged[-1][1]:
            merged[-1] = merged[-1][0], max(b, merged[-1][1])
        else:
            merged.append((a, b))
    return merged


def gaps(reference, translation, minimum):
    target = iter(coverage(translation))
    current = next(target, None)
    for start, end in coverage(reference):
        while current and current[0] < end:
            left, right = current
            if left - start >= minimum:
                yield start, left
            start = max(start, right)
            if right >= end:
                break
            current = next(target, None)
        if end - start >= minimum:
            yield start, end


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("translation", type=Path)
    parser.add_argument("--min-ms", type=int, default=500, help="minimum continuous gap (default 500)")
    args = parser.parse_args()
    if args.min_ms < 1:
        parser.error("--min-ms must be positive")
    tracks = []
    for role in ("reference", "translation"):
        try:
            tracks.append(list(intervals(getattr(args, role).read_text(encoding="utf-8-sig"))))
        except (OSError, ValueError) as exc:
            print(f"{role}: {exc}", file=sys.stderr)
            return 2
    missing = list(gaps(*tracks, args.min_ms))
    for a, b in missing:
        print(f"{stamp(a)} --> {stamp(b)}  {b-a} ms")
    print(f"{len(missing)} gap{'' if len(missing) == 1 else 's'} | {sum(b-a for a, b in missing)} ms flagged")
    return int(bool(missing))


if __name__ == "__main__":
    sys.exit(main())
