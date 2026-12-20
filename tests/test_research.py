import unittest
from research import extract_courses, extract_page_candidates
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
    def test_heading_and_fee_signal(self):
        found=extract_page_candidates('<h1>Computer Science BSc</h1><p>International: £48,600</p>',{'institution':'UCL'})
        self.assertEqual(found[0]['raw_structured_data']['international_fee_signals_gbp'],[48600])
        self.assertEqual(found[0]['status'],'needs_review')
    def test_unrelated_heading(self):
        self.assertEqual(extract_page_candidates('<h1>Other page</h1><p>£12,000</p>',{'institution':'UCL'}),[])
if __name__=='__main__': unittest.main()
