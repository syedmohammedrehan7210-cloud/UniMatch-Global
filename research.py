"""Small, conservative research pilot. Only produces review candidates."""
import argparse
import datetime as dt
import hashlib
import json
import re
import time
import urllib.request
import urllib.robotparser
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

AGENT = 'UniMatchResearch'
MAX_BYTES = 2_000_000

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

OPENER = urllib.request.build_opener(NoRedirect())

class JsonLD(HTMLParser):
    def __init__(self):
        super().__init__(); self.active = False; self.parts = []; self.objects = []
    def handle_starttag(self, tag, attrs):
        if tag == 'script' and dict(attrs).get('type', '').lower() == 'application/ld+json':
            self.active = True; self.parts = []
    def handle_data(self, data):
        if self.active: self.parts.append(data)
    def handle_endtag(self, tag):
        if tag == 'script' and self.active:
            try: self.objects.append(json.loads(''.join(self.parts)))
            except (ValueError, TypeError): pass
            self.active = False

def extract_courses(html):
    parser = JsonLD(); parser.feed(html)
    def walk(obj):
        if isinstance(obj, list):
            for x in obj: yield from walk(x)
        elif isinstance(obj, dict):
            kinds = obj.get('@type', [])
            if isinstance(kinds, str): kinds = [kinds]
            if not isinstance(kinds, list): kinds = []
            if any(k in ('Course', 'https://schema.org/Course', 'http://schema.org/Course') for k in kinds) and isinstance(obj.get('name'), str) and obj['name'].strip():
                yield {'name': obj['name'].strip()[:300], 'raw_structured_data': {'method':'schema.org','name':obj['name'].strip()[:300], 'course_code':str(obj.get('courseCode',''))[:40]}, 'status': 'needs_review'}
            for value in obj.values():
                if isinstance(value, (dict, list)): yield from walk(value)
    return list(walk(parser.objects))[:10]

class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(); self.skip=0; self.heading=False; self.h1=[]; self.text=[]
    def handle_starttag(self, tag, attrs):
        if tag in ('script','style','template','noscript'): self.skip+=1
        if tag=='h1': self.heading=True
    def handle_endtag(self, tag):
        if tag in ('script','style','template','noscript') and self.skip: self.skip-=1
        if tag=='h1': self.heading=False
    def handle_data(self, data):
        if not self.skip:
            self.text.append(data.strip())
            if self.heading: self.h1.append(data.strip())

def extract_page_candidates(html, source):
    courses=extract_courses(html)
    p=VisibleText(); p.feed(html)
    heading=' '.join(x for x in p.h1 if x).strip()[:300]
    expected={'UCL':'computer science','Queen Mary University of London':'computer science and artificial intelligence'}.get(source['institution'])
    if not expected or expected not in heading.lower(): return courses
    text=' '.join(x for x in p.text if x)
    # These are signals only: multiple fee variants and annual/total scope still require review.
    amounts=[]
    for match in re.finditer(r'(?:International(?: students| fees)?|Overseas fees)\s*[:–-]?\s*£([\d,]+)',text,re.I):
        amount=int(match.group(1).replace(',',''))
        if 1000 <= amount <= 200000 and amount not in amounts: amounts.append(amount)
    if not courses:
        courses.append({'name':heading,'raw_structured_data':{'method':'official_page_heading','name':heading,'international_fee_signals_gbp':amounts[:10]},'status':'needs_review'})
    return courses

def read(url):
    req = urllib.request.Request(url, headers={'User-Agent': AGENT, 'Accept': 'text/html,text/plain,application/xhtml+xml'})
    with OPENER.open(req, timeout=20) as res:
        body = res.read(MAX_BYTES + 1)
        if len(body) > MAX_BYTES: raise ValueError('Page too large')
        return body, res.headers.get_content_charset() or 'utf-8'

def research(source):
    url = source['url']; parts = urlsplit(url)
    result = {'institution':source['institution'], 'source_url':url, 'checked_at':dt.datetime.now(dt.timezone.utc).isoformat(), 'status':'not_checked', 'courses':[]}
    try:
        if parts.scheme != 'https' or not parts.hostname or parts.username or parts.password or parts.port not in (None,443): raise ValueError('Expected HTTPS public source URL')
        robots_url = f'https://{parts.hostname}/robots.txt'
        raw, enc = read(robots_url)
        robots=raw.decode(enc, errors='replace')
        if '<html' in robots.lower() or '<!doctype' in robots.lower(): raise ValueError('Invalid robots.txt response')
        rp = urllib.robotparser.RobotFileParser(); rp.parse(robots.splitlines())
        if not rp.can_fetch(AGENT, url):
            result['status'] = 'robots_disallowed'; return result
        time.sleep(max(2, rp.crawl_delay(AGENT) or 0))
        body, enc = read(url)
        result['sha256'] = hashlib.sha256(body).hexdigest()
        result['courses'] = extract_page_candidates(body.decode(enc, errors='replace'), source)
        result['status'] = 'needs_review' if result['courses'] else 'no_structured_course_found'
    except Exception as exc:
        result['status'] = 'fetch_failed'; result['error'] = str(exc)[:300]
    return result

def main():
    cli=argparse.ArgumentParser(); cli.add_argument('--sources',default='sources.json'); cli.add_argument('--output',default='candidates.json'); args=cli.parse_args()
    sources=json.loads(Path(args.sources).read_text()); results=[]
    if not isinstance(sources,list) or not 1 <= len(sources) <= 2: raise ValueError('Pilot limited to two reviewed sources')
    for item in sources:
        results.append(research(item)); time.sleep(2)
    Path(args.output).write_text(json.dumps(results,ensure_ascii=False,indent=2))
    print(f'Checked {len(results)} source(s); candidate output only.')

if __name__ == '__main__': main()
