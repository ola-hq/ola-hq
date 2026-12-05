"""Exercise the actual inline publisher verification with no network or real sleeps."""
import contextlib,hashlib,io,json,os,textwrap,unittest,urllib.error
from pathlib import Path
from types import SimpleNamespace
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

class RemoteBindingTests(unittest.TestCase):
    def execute(self,*,url=None,body=BODY,mime='image/jpeg',cors=None,final_url=None,path='gdb-university/photo.jpg'):
        endpoint='https://media.ola-hq.com/site-media/v1/'+path
        binding={'url':url or endpoint,'sha256':hashlib.sha256(BODY).hexdigest(),'bytes':len(BODY),'mime':'image/jpeg'}
        release={'source_sha':'verified-source','protected_sha256':{path:binding['sha256'],'index.html':hashlib.sha256(BODY).hexdigest()},'media_delivery':{path:binding},'fpl_fetched_at':STAMP,'football_refresh_mode':'manual'}
        self.calls=[];self.origins=[];self.agents=[]
        def request(target,timeout):
            origin=target.get_header('Origin') if isinstance(target,urllib.request.Request) else None
            agent=target.get_header('User-agent') if isinstance(target,urllib.request.Request) else None
            target=target.full_url if isinstance(target,urllib.request.Request) else target
            self.calls.append(target);self.origins.append(origin);self.agents.append(agent)
            if target==endpoint and agent!='OLA-HQ-ReleaseVerifier/1.0':
                raise urllib.error.HTTPError(target,403,'Application identification is required by this public-response fixture',{},None)
            value=io.BytesIO(body if target==endpoint else FPL if 'data/fpl/' in target else BODY)
            value.headers={'Content-Type':mime}
            # Match R2 behavior: CORS headers do not exist without a request Origin.
            if origin: value.headers['Access-Control-Allow-Origin']=origin if cors is None else cors
            value.geturl=lambda:final_url or target
            return value
        namespace={'open':lambda path:io.StringIO(json.dumps(release))}
        with patch('urllib.request.urlopen',side_effect=request),patch('urllib.request.build_opener',return_value=SimpleNamespace(open=request)),patch('time.sleep',side_effect=AssertionError('No retry for a bad binding')),patch('time.time',return_value=1796169600),patch.dict(os.environ,{'SOURCE_SHA':'verified-source','SITE_URL':BASE,'GITHUB_RUN_ID':'123'}),contextlib.redirect_stdout(io.StringIO()):
            exec(compile(code,'actual-publisher-inline-verification','exec'),namespace)

    def test_exact_remote_and_local_protected_bodies_both_remain_required(self):
        self.execute()
        self.assertEqual(self.calls,['https://media.ola-hq.com/site-media/v1/gdb-university/photo.jpg',BASE+'index.html?run=123',BASE+'data/fpl/league-18767.json?run=123'])
        self.assertEqual(self.origins,['https://ola-hq.github.io',None,None])

    def test_remote_request_identifies_the_application_and_preserves_origin_without_changing_local_requests(self):
        self.execute()
        self.assertEqual(self.agents,['OLA-HQ-ReleaseVerifier/1.0',None,None])
        self.assertEqual(self.origins,['https://ola-hq.github.io',None,None])

    def test_wildcard_and_corresponding_origin_both_pass_with_explicit_request_origin(self):
        for cors in ['*','https://ola-hq.github.io']:
            with self.subTest(cors=cors):
                self.execute(cors=cors)
                self.assertEqual(self.origins[0],'https://ola-hq.github.io')

    def test_origin_path_and_retained_local_bindings_fail_before_fetch(self):
        for args in [{'url':'https://evil.invalid/gdb-university/photo.jpg'},{'path':'collectibles/assets/cards/hash.png'},{'path':'assets/shared/cursor-charms-v12/heart.png'},{'path':'assets/models/ship.glb'},{'path':'../private.jpg'}]:
            with self.subTest(args=args):
                with self.assertRaises(AssertionError):self.execute(**args)
                self.assertEqual(self.calls,[])

    def test_remote_hash_length_mime_cors_and_redirect_fail_without_retry(self):
        for args in [{'body':b'wrong'},{'body':BODY+b'overflow'},{'mime':'text/html'},{'cors':'https://evil.invalid'},{'final_url':'https://evil.invalid/photo.jpg'}]:
            with self.subTest(args=args):
                with self.assertRaises(AssertionError):self.execute(**args)
                self.assertEqual(len(self.calls),1)

if __name__=='__main__':unittest.main()
