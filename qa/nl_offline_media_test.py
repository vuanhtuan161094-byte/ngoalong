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

        restored = re.sub(r'window\.__NL_MEDIA_SLICE__\((\d+),(\d+),(\d+)\)', recover, code)
        self.assertEqual(json.loads(restored), data)
        # Run the actual embedded reader, not a second implementation.
        # Repeated/out-of-order reads must still resolve after DOM detachment.
        import subprocess
        reader = html.split('<script>')[-1].split('</script>')[0]
        probe = "const nodes=new Map(" + json.dumps(
            [[f"nl-media-{i}", value] for i,value in enumerate(chunks,1)]
        ) + ");"
        probe += """
global.window=globalThis;
global.document={
  getElementById(id){return nodes.has(id)?{textContent:nodes.get(id),remove(){nodes.delete(id)}}:null},
  querySelectorAll(){return Array.from(nodes.keys())}
};
"""
        probe += reader
        probe += "\nconst a=" + code + ";\nconst b=" + code + ";"
        probe += "\nconsole.log(JSON.stringify({a,b,stats:window.__NL_MEDIA_BANK_STATS__()}));"
        # Use stdin: one real sample is larger than the OS argv limit.
        result = json.loads(subprocess.check_output(["node"], input=probe, text=True))
        self.assertEqual(result["a"], data)
        self.assertEqual(result["b"], data)
        self.assertEqual(result["stats"]["groups"], 2)
        self.assertEqual(result["stats"]["remainingNodes"], 0)
        self.assertEqual(result["stats"]["reads"], 6)


    def test_boundaries(self):
        with self.assertRaises(ValueError):
            strip_bank('<!-- NL-MEDIA -->')
        with self.assertRaises(ValueError):
            MediaBank().install(MODULE * 2)


if __name__ == '__main__':
    unittest.main()
