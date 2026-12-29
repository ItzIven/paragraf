"""Legt die Richtlinien und Hinweise ab. Eingabe: {"EStR":[{n,t,u,a}], ...} aus den amtlichen Handbüchern des BMF
(Abruf im Browser, siehe CLAUDE.md). Aufruf: python3 tools/gesetze/richtlinien.py rili.json 2026-12-30"""
import json, sys, pathlib
W = {  # Kürzel: Anzeige, Titel, Host, Ausgabe
 'EStR': ('EStR/EStH', 'Einkommensteuer-Richtlinien und -Hinweise', 'esth', 'Amtliches Einkommensteuer-Handbuch 2025'),
 'LStR': ('LStR/LStH', 'Lohnsteuer-Richtlinien und -Hinweise', 'lsth', 'Amtliches Lohnsteuer-Handbuch 2026'),
 'KStR': ('KStR/KStH', 'Körperschaftsteuer-Richtlinien und -Hinweise', 'ksth', 'Amtliches Körperschaftsteuer-Handbuch 2026'),
 'GewStR': ('GewStR/GewStH', 'Gewerbesteuer-Richtlinien und -Hinweise', 'gewsth', 'Amtliches Gewerbesteuer-Handbuch 2024'),
 'UStAE': ('UStAE', 'Umsatzsteuer-Anwendungserlass', 'usth', 'Amtliche Umsatzsteuer-Handausgabe 2024'),
 'AEAO': ('AEAO', 'Anwendungserlass zur Abgabenordnung', 'ao', 'Amtliches AO-Handbuch 2026')}
import re
quelle, tag = json.load(open(sys.argv[1])), sys.argv[2]
ziel = pathlib.Path(__file__).parents[2] / 'content/richtlinien'; idx = []
def key(x): # natürliche Reihenfolge, Richtlinie vor Hinweis
    n = re.sub(r'^[RH] ', '', x['n']).split('–')[0]
    t = [(int(a), b) for a, b in re.findall(r'(\d+)([a-z]*)', n)]
    return (t, x['n'][0] == 'H')
for k, (kurz, titel, host, stand) in W.items():
    p = sorted((x for x in quelle[k] if x['a'] or x['t']), key=key)
    g = dict(k=k, kurz=kurz, titel=titel, host=host, stand=stand, build=tag.replace('-', ''))
    (ziel / f'{k.lower()}.json').write_text(json.dumps({**g, 'p': p}, ensure_ascii=False, separators=(',', ':')))
    idx.append({**g, 'n': [x['n'] for x in p]})
(ziel / 'index.json').write_text(json.dumps({'stand': tag, 'werke': idx}, ensure_ascii=False, separators=(',', ':')))
print({g['k']: len(g['n']) for g in idx})
