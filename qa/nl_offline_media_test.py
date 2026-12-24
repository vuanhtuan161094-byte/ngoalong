"""Lossless offline transport, independent of the canonical asset download."""
import json
import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from nl_offline_media import MediaBank, MODULE, strip_bank


class OfflineMediaTest(unittest.TestCase):
    def test_roundtrip(self):
        item = 'data:image/webp;base64,' + 'QUJD' * 700
        sound = 'data:audio/ogg;base64,' + 'AAAA' * 140000
        data = [item, {'ảnh': item, 'music': sound}, 'x"' + item, 'escaped\\', 'small']
        bank = MediaBank()
        code = bank.encode(json.dumps(data, ensure_ascii=False))
        self.assertEqual(len(bank.refs), 2)
        html = bank.install(MODULE)
        self.assertEqual(strip_bank(html), MODULE)
        self.assertEqual(html.count(item), 1)
        chunks = re.findall(r'application/octet-stream">([^<]*)</script>', html)
        self.assertEqual(len(chunks), 2)

        def recover(match):
            index, start, stop = map(int, match.groups())
            return json.dumps(chunks[index-1][start:stop])

        restored = re.sub(r'document\.getElementById\("nl-media-(\d+)"\)\.textContent\.slice\((\d+),(\d+)\)', recover, code)
        self.assertEqual(json.loads(restored), data)

    def test_boundaries(self):
        with self.assertRaises(ValueError):
            strip_bank('<!-- NL-MEDIA -->')
        with self.assertRaises(ValueError):
            MediaBank().install(MODULE * 2)


if __name__ == '__main__':
    unittest.main()
