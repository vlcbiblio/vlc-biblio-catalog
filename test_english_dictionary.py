"""English UI coverage and preservation of translation variables and contact links."""
import json
import re
import unittest
from pathlib import Path


class EnglishDictionaryTests(unittest.TestCase):
    def test_english_covers_all_existing_keys_without_changing_variables_or_links(self):
        source = (Path(__file__).parent / "assets/i18n.js").read_text(encoding="utf-8")
        def dictionary(name):
            block = re.search(r"const " + name + r" = (\{.*?\n  \});", source, re.S)[1]
            return json.loads(re.sub(r",\s*}", "}", block))
        ru, en = dictionary("ru"), dictionary("en")
        self.assertFalse(set(ru) - set(en))
        for key, original in ru.items():
            self.assertTrue(en[key].strip(), key)
            self.assertEqual(re.findall(r"\{\w+\}", original), re.findall(r"\{\w+\}", en[key]), key)
            self.assertEqual(re.findall(r'href="([^"]+)"', original), re.findall(r'href="([^"]+)"', en[key]), key)


if __name__ == "__main__":
    unittest.main()
