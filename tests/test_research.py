import unittest
from research import extract_courses
class ExtractionTests(unittest.TestCase):
    def test_course(self):
        found=extract_courses('<script type="application/ld+json">{"@graph":[{"@type":"Course","name":"Computing"}]}</script>')
        self.assertEqual(found[0]['name'],'Computing')
        self.assertEqual(found[0]['status'],'needs_review')
    def test_missing(self):
        self.assertEqual(extract_courses('<p>Tuition £12,345</p>'),[])
    def test_bad(self):
        self.assertEqual(extract_courses('<script type="application/ld+json">invalid</script>'),[])
    def test_unrelated(self):
        self.assertEqual(extract_courses('<script type="application/ld+json">{"@type":"Organization","name":"University"}</script>'),[])
if __name__=='__main__': unittest.main()
