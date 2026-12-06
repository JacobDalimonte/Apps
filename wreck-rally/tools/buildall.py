import json, subprocess, re, sys
from concurrent.futures import ThreadPoolExecutor
cars = json.load(open('cars.json'))
slug = lambda n: re.sub(r'[^a-z0-9]+', '-', n.lower())
def one(c):
    r = subprocess.run(['python3', 'cargen.py', '--', json.dumps(c), f'models/car_{slug(c["name"])}.glb'], capture_output=True, text=True)
    ok = 'META' in r.stdout
    return c['name'], ok, '' if ok else (r.stderr[-600:] + r.stdout[-300:])
only = sys.argv[1:]
todo = [c for c in cars if not only or c['name'] in only]
with ThreadPoolExecutor(4) as ex:
    for n, ok, err in ex.map(one, todo):
        print(n, 'OK' if ok else 'FAIL', err)
