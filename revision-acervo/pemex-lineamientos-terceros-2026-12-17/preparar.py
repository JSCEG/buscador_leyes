"""python preparar.py DIRECTORIO_CACHE. Requiere PyMuPDF, BeautifulSoup y requests."""
import hashlib
import html
import json
import re
import sys
import unicodedata
import uuid
from pathlib import Path

import pymupdf
import requests
from bs4 import BeautifulSoup

out = Path(__file__).resolve().parent
cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)
base = 'https://sidof.segob.gob.mx/notas/'
url = base + 'getNewsletter/17-12-2026/Matutina/331568'
digest = 'fba6213b4cb9e8795a55c7fade0f82ffe3df1a660f15871fc75962ca20eba350'
sid = 'dof-matutina-20261217-' + digest[:12]
batch, maps, audit = [], {}, []


def sha(data):
    return hashlib.sha256(data).hexdigest()


def get(name, location, expected):
    path = cache / name
    if not path.exists():
        response = requests.get(location, timeout=80)
        response.raise_for_status()
        assert sha(response.content) == expected, location
        path.write_bytes(response.content)
    data = path.read_bytes()
    assert sha(data) == expected, path
    return data


def uid(name):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, name))


def key(text):
    return re.sub(r'\s+', '', unicodedata.normalize('NFC', text))


pdf = pymupdf.open(stream=get('dof.pdf', url, digest), filetype='pdf')
note = '5807982'
origin = base + note
code = 'PEMEX-OBRA-TERCEROS-2026'
raw = get(note+'.html', base+'docFuente/'+note, '540565a4dddb36f6eff7f341c5dfbf95a5b398f1a728e7a838c986efe6c2f55a')
soup = BeautifulSoup(raw.decode('utf8'), 'html.parser')
tags = ['div', 'p', 'h1', 'h2', 'table']
nodes = [n for n in soup.body.select(','.join(tags)) if n.name == 'table' or
         (not n.find(tags) and n.text.strip() and not n.find_parent('table'))]
paragraphs = [' '.join(n.text.split()) for n in nodes]
assert len(nodes) == 469 and not soup.select('img')
assert key(soup.body.text) == key(''.join(paragraphs))
assert [i for i, n in enumerate(nodes) if n.name == 'table'] == [14, 20]

# Conservar las coordenadas de los títulos repetidos, sin duplicar filas en el HTML.
lines = []
repeats = {}
for pg in range(250, 270):
    for block in pdf[pg-1].get_text('dict')['blocks']:
        for line in block.get('lines', []):
            bbox = line['bbox']
            text = ''.join(x['text'] for x in line['spans'])
            if bbox[1] < 50 or not key(text) or (pg == 250 and text.strip() == 'PETROLEOS MEXICANOS'):
                continue
            pos = dict(page=pg, bbox=[round(v, 2) for v in bbox])
            if pg in (251, 252) and bbox[1] < 70:
                repeats.setdefault(len(lines), []).append((key(text), pos))
            else:
                lines.append((key(text), pos))
assert [[t for t, _ in h] for h in repeats.values()] == [['Término', 'Significado']]*2
official = ''.join(t for t, _ in lines)
assert official.replace('“', '"').replace('”', '"') == key(''.join(paragraphs))

# Los numerales sin texto propio se conservan al inicio de su primera subdivisión.
headings = {}
numbers = {}
for i, text in enumerate(paragraphs):
    if text.startswith('Sección '):
        headings[i] = text+' · '+paragraphs[i+1]
    match = re.match(r'^([IVX]+\.\d+(?:\.\d+)*)\.?\s', text)
    if match:
        numbers[i] = match[1]
assert [v.split()[1] for v in headings.values()] == ['I', 'II', 'III', 'IV', 'V', 'VI']
assert len(numbers) == len(set(numbers.values())) == 146
sections = [(0, 'Preámbulo', 'preambulo', None, None)]
pending = None
chapter = section = None
for i in range(458):
    if i in headings:
        chapter = headings[i]
        section = None
        pending = i
    if i not in numbers:
        continue
    number = numbers[i]
    assert number.split('.')[0] == chapter.split()[1]
    if number.count('.') == 1:
        section = paragraphs[i] if any(v.startswith(number+'.') for v in numbers.values()) else None
    if numbers.get(i+1, '').startswith(number+'.'):
        if pending is None:
            pending = i
        continue
    sections.append((pending if pending is not None else i, 'Numeral '+number,
                     'ordinario', chapter, section))
    pending = None
assert paragraphs[458] == 'Disposiciones Transitorias'
assert paragraphs[463] == 'Disposición Transitoria'
for i, name in [(458, 'Primera'), (460, 'Segunda'), (462, 'Tercera'), (463, 'Única')]:
    assert paragraphs[{458: 459, 463: 465}.get(i, i)].startswith(name+'.')
    label = 'Transitoria '+name.lower()+(' de la modificación' if i == 463 else '')
    sections.append((i, label, 'transitorio', 'Modificación' if i == 463 else 'Lineamientos', None))
sections.append((466, 'Aprobación y firma', 'apartado', None, None))
assert paragraphs[-1] == '(R.- 583695)'
law = dict(id=uid(origin), titulo=paragraphs[0], siglas=code, tipo='acuerdo',
           fecha_publicacion='2026-12-17', vigente=None, url_original=origin,
           temas_clave=['PEMEX', 'Lineamientos', 'Obra y servicios', 'Financiamiento por terceros',
                        'Contratación', 'GATE', 'Evaluación económica', 'Testigos sociales'])
records = []


def register(label, typ, chapter, section, content, anchors, **evidence):
    aid = uid(origin+'#'+label)
    pages = sorted({a['page'] for a in anchors})
    records.append(dict(id=aid, ley_id=law['id'], orden=len(records)+1, identificador=label,
                        tipo_articulo=typ, contenido=content, titulo_nombre=code,
                        capitulo_nombre=chapter, seccion_nombre=section))
    maps[aid] = dict(sourceId=sid, label=label, type=typ, pageNumbers=pages,
                     contentSha256=sha(content.encode()), anchors=anchors)
    audit.append(dict(instrumento=code, id=aid, fragmento=label, paginas=pages,
                      anclas=len(anchors), **evidence))


cursor = 0


def read_text(text, anchors, column=None, split=None):
    """Coteja cada párrafo o celda completo y mantiene la puntuación del PDF."""
    global cursor
    seen = ''
    while len(seen) < len(key(text)):
        if cursor in repeats:
            assert column == 0
            anchors.extend(pos for _, pos in repeats[cursor])
        part, pos = lines[cursor]
        if column is not None:
            assert (pos['bbox'][0] >= split) == bool(column), (cursor, column)
        anchors.append(pos)
        seen += part
        cursor += 1
    assert seen.replace('“', '"').replace('”', '"') == key(text), (cursor, text[:50])
    chars = iter(seen)
    return html.escape(''.join(ch if ch.isspace() else next(chars) for ch in text))


def table(index, anchors):
    rows = nodes[index].select('tr')
    assert len(rows) == {14: 42, 20: 6}[index]
    result = []
    for j, row in enumerate(rows):
        cells = row.select('td,th')
        assert len(cells) == 2 and not row.select('[rowspan],[colspan]')
        tag = 'td' if j else 'th'
        values = [read_text(' '.join(c.text.split()), anchors, col, 195 if index == 14 else 234)
                  for col, c in enumerate(cells)]
        result.append('<tr>'+''.join(f'<{tag}>{v}</{tag}>' for v in values)+'</tr>')
    return '<table><thead>'+result[0]+'</thead><tbody>'+''.join(result[1:])+'</tbody></table>'


for (first, label, typ, chapter, section), end in zip(sections, [s[0] for s in sections[1:]]+[len(nodes)]):
    anchors, blocks = [], []
    start = cursor
    for i in range(first, end):
        if nodes[i].name == 'table':
            blocks.append(table(i, anchors))
        else:
            blocks.append('<p>'+read_text(paragraphs[i], anchors)+'</p>')
    content = '\n'.join(blocks)
    seen = ''.join(t for t, _ in lines[start:cursor])
    assert key(BeautifulSoup(content, 'html.parser').get_text()) == seen
    register(label, typ, chapter, section, content, anchors,
             texto_sin_espacios_sha256=sha(seen.encode()), celdas=content.count('<td>')+content.count('<th>'))
assert cursor == len(lines)
assert sum(a['anclas'] for a in audit) == 1355
assert [(a['fragmento'], a['paginas'], a['celdas']) for a in audit if a['celdas']] == [
    ('Numeral I.2', [250, 251, 252], 84), ('Numeral I.5', [253], 12)]
assert len(records) == len(maps)
batch.append(dict(ley=law, articulos=records))
print(code, law['id'], len(records), cursor)
source = dict(id=sid, title='DOF · 17 de diciembre de 2026', instrumentIds=[g['ley']['id'] for g in batch],
              transport='remote-pdf', sha256=digest, originalUrl=url, pdfUrl='/api/reader/'+sid,
              pageCount=len(pdf), pages=[dict(number=p.number+1,width=p.rect.width,height=p.rect.height) for p in pdf])
for name, data in [('map', dict(sources={sid:source}, articles=maps)), ('carga',batch), ('cotejo',audit)]:
    (out/(name+'.json')).write_bytes((json.dumps(data, ensure_ascii=False, indent=1)+'\n').encode())


def literal(value):
    if value is None:
        return 'NULL'
    if isinstance(value,list):
        return 'ARRAY['+','.join(map(literal,value))+']'
    return "'"+str(value).replace("'","''")+"'"


def insert(table, row):
    return 'INSERT INTO public.'+table+' ('+','.join(row)+') VALUES ('+','.join(map(literal,row.values()))+');'


sql = ['BEGIN;']
for group in batch:
    law = group['ley']
    sql.append("DO $$ BEGIN IF EXISTS (SELECT FROM public.leyes WHERE siglas="+literal(law['siglas'])+
               " OR url_original="+literal(law['url_original'])+") THEN RAISE EXCEPTION 'Ya registrado'; END IF; END $$;")
    sql.append(insert('leyes',law))
    sql.extend(insert('articulos',a) for a in group['articulos'])
(out/'aplicar.sql').write_bytes(('\n'.join(sql+['COMMIT;'])+'\n').encode())
