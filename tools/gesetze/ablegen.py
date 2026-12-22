"""Legt die Ausgabe von umwandeln.js als content/gesetze/*.json samt Verzeichnis ab."""
import json, sys, datetime, pathlib
Z = pathlib.Path(__file__).resolve().parents[2] / 'content/gesetze'
idx = []
for g in json.load(open(sys.argv[1])):
    (Z / f"{g['k'].lower()}.json").write_text(json.dumps(g, ensure_ascii=False, separators=(',', ':')))
    idx.append({**{k: g[k] for k in ('k', 'titel', 'stand', 'build', 'slug')}, 'n': [x['n'] for x in g['p'] if x.get('n', ' ')[0].isdigit()]})
(Z / 'index.json').write_text('{"stand": "%s", "gesetze": [' % datetime.date.today() + ',\n'.join(json.dumps(g, ensure_ascii=False, separators=(',', ':')) for g in idx) + ']}\n')
