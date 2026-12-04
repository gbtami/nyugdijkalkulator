#!/usr/bin/env python3
"""Run every synthetic PDF integration script on newly generated invented data.

Never accepts PDF paths from the caller. The temporary directory is removed on
success or failure. Run after TypeScript compilation, with the fixtures group.
"""
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def cases():
    scripts = sorted((ROOT / 'scripts').glob('test-*-pdf.mjs'))
    for script in scripts:
        name = script.name.removeprefix('test-').removesuffix('-pdf.mjs')
        if name == 'isolated-benefit':
            for kind, arg in [('gyet', 'gyet'), ('gyed', 'gyed'), ('jobseeker', 'jobseekerAllowance')]:
                yield script, [f'--{name}', kind], [arg]
        else:
            yield script, [f'--{name}'], []
            if name == 'career':
                for flags in (['--split'], ['--headerless'], ['--split', '--headerless'],
                              ['--filled-grid'], ['--merged-insurance-dates']):
                    yield script, ['--career', *flags], [f for f in flags if f in ('--split', '--headerless')]


def main():
    failed = []
    count = 0
    with tempfile.TemporaryDirectory(prefix='nyugdij-synthetic-') as tmp:
        for script, flags, test_args in cases():
            count += 1
            name = ' '.join(flags)
            path = Path(tmp) / f'fixture-{count}.pdf'
            print(f'[{count}] {name}', flush=True)
            try:
                subprocess.run([sys.executable, 'scripts/make-synthetic-pdf.py', *flags, str(path)],
                               cwd=ROOT, check=True, timeout=60)
                subprocess.run(['node', str(script), str(path), *test_args], cwd=ROOT, check=True, timeout=120)
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
                failed.append(name)
    if not count:
        raise RuntimeError('No integration scripts found')
    print(f'{count - len(failed)}/{count} synthetic PDF integration cases passed.')
    if failed:
        print('Failed: ' + ', '.join(failed), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
