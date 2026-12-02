"""Exercise the actual inline publisher verification with no network or real sleeps."""
import contextlib,hashlib,io,json,os,textwrap,unittest,urllib.error
from pathlib import Path
from unittest.mock import patch

workflow=Path('.github/workflows/publish-site.yml').read_text()
code=textwrap.dedent(workflow.split("          python3 - <<'PY'\n",1)[1].split('          PY',1)[0])
STAMP='2026-12-01T00:00:00Z'
BODY=b'exact reviewed public bytes'
FPL=json.dumps({'meta':{'fetched_at':STAMP}}).encode()
BASE='https://example.invalid/ola-hq/'

class RetryTests(unittest.TestCase):
    def execute(self,events,*,source='verified-source',protected=None,fpl_stamp=STAMP):
        self.calls=[];self.sleeps=[];self.namespace={}
        release={'source_sha':source,'protected_sha256':protected or {'index.html':hashlib.sha256(BODY).hexdigest()},'fpl_fetched_at':fpl_stamp,'football_refresh_mode':'manual'}
        def request(url,timeout):
            self.calls.append(url)
            self.assertEqual(timeout,30)
            self.assertTrue(url.startswith(BASE));self.assertTrue(url.endswith('?run=123'))
            self.assertTrue(events,'Unexpected read; live network is forbidden')
            event=events.pop(0)
            if isinstance(event,Exception):raise event
            return io.BytesIO(event)
        def fake_open(path):
            self.assertEqual(path,'/tmp/ola-release.json')
            return io.StringIO(json.dumps(release))
        self.namespace['open']=fake_open
        with patch('urllib.request.urlopen',side_effect=request),patch('time.sleep',side_effect=self.sleeps.append),patch('time.time',return_value=1796169600),patch.dict(os.environ,{'SOURCE_SHA':'verified-source','SITE_URL':BASE,'GITHUB_RUN_ID':'123'}),contextlib.redirect_stdout(io.StringIO()):
            exec(compile(code,'actual-publisher-inline-verification','exec'),self.namespace)
        self.assertFalse(events,'Unconsumed response implies an unexpected early pass')

    def error(self,status=503,retry_after=None):
        return urllib.error.HTTPError(BASE+'index.html?run=123',status,'controlled harmless test',{} if retry_after is None else {'Retry-After':retry_after},None)

    def test_503_then_exact_bytes_and_fpl_pass_same_urls(self):
        self.execute([self.error(),BODY,self.error(),FPL])
        self.assertEqual(self.calls,[BASE+'index.html?run=123']*2+[BASE+'data/fpl/league-18767.json?run=123']*2)
        self.assertEqual(self.sleeps,[2,2])

    def test_exhausted_503_remains_failure(self):
        with self.assertRaises(urllib.error.HTTPError):self.execute([self.error(),self.error(),self.error()])
        self.assertEqual(len(self.calls),3);self.assertEqual(self.sleeps,[2,5])

    def test_other_statuses_and_transport_errors_never_retry(self):
        for error in [self.error(403),self.error(429),self.error(500),TimeoutError('controlled timeout')]:
            with self.subTest(error=repr(error)):
                with self.assertRaises(type(error)):self.execute([error])
                self.assertEqual(len(self.calls),1);self.assertEqual(self.sleeps,[])

    def test_numeric_and_http_date_retry_after_are_honored(self):
        for value,delay in [('4',4),('Wed, 02 Dec 2026 00:00:03 GMT',3)]:
            with self.subTest(value=value):
                self.execute([self.error(retry_after=value),BODY,FPL]);self.assertEqual(self.sleeps,[delay])

    def test_invalid_or_over_budget_retry_after_fails_closed(self):
        for value in ['later','1.5','-1','16']:
            with self.subTest(value=value):
                with self.assertRaises(RuntimeError):self.execute([self.error(retry_after=value)])
                self.assertEqual(len(self.calls),1);self.assertEqual(self.sleeps,[])

    def test_retry_wait_budget_is_global_not_per_file(self):
        protected={p:hashlib.sha256(BODY).hexdigest() for p in ['index.html','another.html']}
        with self.assertRaisesRegex(RuntimeError,'budget exceeded'):
            self.execute([self.error(retry_after='10'),BODY,self.error(retry_after='6')],protected=protected)
        self.assertEqual(len(self.calls),3);self.assertEqual(self.sleeps,[10])

    def test_successful_wrong_bytes_never_retry_into_pass(self):
        with self.assertRaisesRegex(AssertionError,'Live byte mismatch'):
            self.execute([self.error(),b'wrong bytes'])
        self.assertEqual(len(self.calls),2);self.assertEqual(self.sleeps,[2])

    def test_wrong_source_and_fpl_fail_immediately(self):
        with self.assertRaisesRegex(AssertionError,'Live revision mismatch'):
            self.execute([],source='wrong-source')
        self.assertEqual(self.calls,[]);self.assertEqual(self.sleeps,[])
        with self.assertRaisesRegex(AssertionError,'Live FPL snapshot mismatch'):
            self.execute([BODY,FPL],fpl_stamp='2026-11-30T00:00:00Z')
        self.assertEqual(len(self.calls),2);self.assertEqual(self.sleeps,[])

if __name__=='__main__':unittest.main()
