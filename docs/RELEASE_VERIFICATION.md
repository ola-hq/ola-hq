# Protected live-file verification

The normal publisher checks the exact deployed revision, every protected-file SHA-256, the reviewed remote-media bindings and response policy, and the retained FPL snapshot. None of those checks may be skipped or replaced with a partial success.

Protected files use at most four outstanding reads. Only a bounded set of futures is submitted; the first failure stops new submissions and subsequent attempts, cancels unstarted work, and waits for already active response contexts to close. Successful completion requires the full manifest count. Public path-only start/completion logs make unfinished work visible without logging bodies or credentials.

The request URLs, application headers, remote redirect/MIME/CORS/length/download checks, 30-second request timeout and status handling are unchanged. Only temporary HTTP503 may retry the same URL, with three attempts per read and a lock-protected 15-second total retry-sleep budget across all workers. HTTP403/429 and other failures are fatal. No alternate origin, URL, user agent or profile is selected. The deployment job remains bounded to 20 minutes; publication concurrency and stale-main checks remain unchanged.

Run `python3 scripts/test-live-protected-retry.py` for the existing deterministic request-policy cases and `python3 scripts/test-live-protected-concurrency.py` for actual bounded worker, full-coverage, cancellation and shared-budget cases. Both use controlled responses and zero real network.

Run3419 was canceled at approximately the configured job boundary during the serial loop, without a file-level mismatch or progress record. This alignment is evidence of a runtime bottleneck, not an independently confirmed annotation or a diagnosis of a particular unfinished file. The serial loop is replaced without increasing its time budget or weakening any verification.
