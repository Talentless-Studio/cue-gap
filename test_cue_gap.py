import random
import subprocess
import sys
import unittest
from pathlib import Path

from cue_gap import gaps, intervals, stamp


class Check(unittest.TestCase):
    def test_overlaps_and_splits(self):
        self.assertEqual(list(gaps([(8, 10), (0, 5), (3, 6)], [(0, 2), (2, 4), (5, 9)], 1)),
                         [(4, 5), (9, 10)])

    def test_threshold(self):
        self.assertEqual(list(gaps([(0, 1500)], [(499, 1000)], 500)), [(1000, 1500)])

    def test_against_discrete_clock(self):
        rng = random.Random(42)
        for _ in range(500):
            tracks = [[sorted(rng.sample(range(30), 2)) for _ in range(rng.randrange(6))]
                      for _ in range(2)]
            def ticks(track):
                return {t for a, b in track for t in range(a, b)}
            self.assertEqual(ticks(gaps(*tracks, 1)), ticks(tracks[0]) - ticks(tracks[1]))

    def test_parse(self):
        row = "\ufeff1\n00:59:59,999 --> 01:00:00,000\nHola"
        self.assertEqual(list(intervals(row)), [(3599999, 3600000)])
        self.assertEqual(stamp(3600000), "01:00:00,000")
        for bad in ["", row.replace("59:59", "60:59"), row + "\n" + row,
                    row.replace("00:59:59", "01:00:00")]:
            with self.assertRaises(ValueError):
                list(intervals(bad))

    def test_cli(self):
        for name, status, message in [('draft.srt', 1, '1200 ms'), ('fixed.srt', 0, '0 gaps'),
                                      ('README.md', 2, 'block 1')]:
            result = subprocess.run([sys.executable, 'cue_gap.py', 'source.srt', name],
                                    cwd=Path(__file__).parent, text=True, capture_output=True)
            self.assertEqual(result.returncode, status)
            self.assertIn(message, result.stdout + result.stderr)
            self.assertNotIn('Mira', result.stdout)


if __name__ == '__main__':
    unittest.main()
