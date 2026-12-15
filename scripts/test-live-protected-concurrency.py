"""Run the actual publisher worker loop with fake responses and zero network."""
import contextlib,hashlib,io,json,os,textwrap,threading,unittest,urllib.error
from pathlib import Path
from unittest.mock import patch

workflow=Path('.github/workflows/publish-site.yml').read_text()
code=textwrap.dedent(workflow.split("          python3 - <<'PY'\n",1)[1].split('          PY',1)[0])
STAMP='2026-12-01T00:00:00Z'
BASE='https://example.invalid/ola-hq/'
FPL=json.dumps({'meta':{'fetched_at':STAMP}}).encode()

class ConcurrentVerificationTests(unittest.TestCase):
    def execute(self,mode='success',status=403,count=None):
        self.names=[f'public/{i:02}.bin' for i in range(count if count is not None else 16 if mode in ('success','fpl') else 4 if mode=='budget' else 12)]
        bodies={name:('exact public '+name).encode() for name in self.names}
        release={'source_sha':'verified-source','protected_sha256':{name:hashlib.sha256(body).hexdigest() for name,body in bodies.items()},'fpl_fetched_at':STAMP,'football_refresh_mode':'manual'}
        if mode=='fpl':release['fpl_fetched_at']='2026-11-30T00:00:00Z'
        self.calls=[];self.sleeps=[];self.responses=[];self.active=0;self.peak=0;self.attempts={};self.namespace={};lock=threading.Lock();barrier=threading.Barrier(4)
        def request(url,timeout):
            self.assertEqual(timeout,30);self.assertTrue(url.startswith(BASE));self.assertTrue(url.endswith('?run=123'))
            name=url[len(BASE):].split('?')[0]
            with lock:
                self.calls.append(url);self.attempts[name]=self.attempts.get(name,0)+1;attempt=self.attempts[name]
                self.active+=1;self.peak=max(self.peak,self.active)
            try:
                if name in self.names[:4] and attempt==1:
                    barrier.wait(timeout=3)
                    if mode in ('fatal','wrong') and name!=self.names[0]:
                        self.assertTrue(self.namespace['verification_stopped'].wait(3),'Sibling did not stop after first failure')
                    if mode=='fatal' and name==self.names[0]:
                        if status=='timeout':raise TimeoutError('controlled transport failure')
                        raise urllib.error.HTTPError(url,status,'controlled fatal fixture',{},None)
                    if mode=='budget':raise urllib.error.HTTPError(url,503,'controlled temporary fixture',{'Retry-After':'5'},None)
                body=FPL if name=='data/fpl/league-18767.json' else bodies[name]
                if mode=='wrong' and name==self.names[0]:body=b'wrong bytes'
                response=io.BytesIO(body)
                with lock:self.responses.append(response)
                return response
            finally:
                with lock:self.active-=1
        self.namespace['open']=lambda name:io.StringIO(json.dumps(release))
        self.output=io.StringIO()
        self.baseline_threads={t.ident for t in threading.enumerate()}
        with patch('urllib.request.urlopen',side_effect=request),patch('time.sleep',side_effect=self.sleeps.append),patch('time.time',return_value=1796169600),patch.dict(os.environ,{'SOURCE_SHA':'verified-source','SITE_URL':BASE,'GITHUB_RUN_ID':'123'}),contextlib.redirect_stdout(self.output):
            exec(compile(code,'actual-publisher-bounded-concurrency','exec'),self.namespace)

    def assert_closed(self):
        self.assertEqual(self.active,0)
        self.assertTrue(all(response.closed for response in self.responses))
        self.assertFalse(any(t.ident not in self.baseline_threads and t.name.startswith('ThreadPoolExecutor-') for t in threading.enumerate()),'Owned worker thread leaked')

    def test_actual_four_workers_verify_every_body_once_then_fpl(self):
        self.execute()
        self.assertEqual(self.peak,4)
        expected={BASE+name+'?run=123' for name in self.names}|{BASE+'data/fpl/league-18767.json?run=123'}
        self.assertEqual(set(self.calls),expected);self.assertEqual(len(self.calls),17)
        self.assertEqual(self.attempts,{name:1 for name in self.names}|{'data/fpl/league-18767.json':1})
        self.assertIn('Verified live protected 16/16:',self.output.getvalue())
        self.assertIn('Live source and protected assets verified:',self.output.getvalue());self.assert_closed()

    def test_partial_last_batch_is_still_checked_in_full(self):
        self.execute(count=11)
        self.assertEqual(len(self.calls),12)
        self.assertEqual(set(self.attempts),set(self.names)|{'data/fpl/league-18767.json'})
        self.assertIn('Verified live protected 11/11:',self.output.getvalue());self.assert_closed()

    def test_403_429_and_transport_failure_stop_new_submissions_and_never_retry(self):
        for status in [403,429,'timeout']:
            with self.subTest(status=status):
                with self.assertRaises(TimeoutError if status=='timeout' else urllib.error.HTTPError):self.execute('fatal',status)
                self.assertEqual(len(self.calls),4);self.assertEqual(set(self.attempts),set(self.names[:4]));self.assertTrue(all(self.attempts[name]==1 for name in self.names[:4]))
                self.assertEqual(self.sleeps,[]);self.assertNotIn('Live source and protected assets verified:',self.output.getvalue());self.assert_closed()

    def test_wrong_body_is_fatal_and_does_not_skip_into_partial_success(self):
        with self.assertRaisesRegex(AssertionError,'Live byte mismatch'):self.execute('wrong')
        self.assertEqual(len(self.calls),4);self.assertEqual(self.sleeps,[])
        self.assertNotIn('Live source and protected assets verified:',self.output.getvalue());self.assert_closed()

    def test_concurrent_503_sleep_budget_is_shared_and_never_exceeds15(self):
        with self.assertRaisesRegex(RuntimeError,'budget exceeded'):self.execute('budget')
        self.assertEqual(sum(self.sleeps),15);self.assertEqual(len(self.sleeps),3)
        self.assertTrue(all(n<=2 for n in self.attempts.values()));self.assertNotIn('data/fpl/league-18767.json',self.attempts)
        self.assertNotIn('Live source and protected assets verified:',self.output.getvalue());self.assert_closed()

    def test_fpl_policy_still_runs_after_complete_parallel_coverage(self):
        with self.assertRaisesRegex(AssertionError,'Live FPL snapshot mismatch'):self.execute('fpl')
        self.assertEqual(len(self.calls),17);self.assertNotIn('Live source and protected assets verified:',self.output.getvalue());self.assert_closed()

    def test_job_deadline_and_publication_guards_are_not_relaxed(self):
        self.assertIn('    timeout-minutes: 20',workflow)
        self.assertIn('  cancel-in-progress: false',workflow)
        self.assertIn('main.commit.sha !== process.env.SOURCE_SHA',workflow)
        self.assertIn('pages.build_type !==',workflow)
        self.assertIn("assert completed==len(items), 'Incomplete live protected-file coverage'",code)

if __name__=='__main__':unittest.main()
