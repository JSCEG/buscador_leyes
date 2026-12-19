"""python preparar.py DIRECTORIO_CACHE. Requiere PyMuPDF, BeautifulSoup Pillow y requests."""
from io import BytesIO
from PIL import Image, ImageChops, ImageStat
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
url = base + 'getNewsletter/18-12-2026/Matutina/331585'
digest = '619ba9ed7fc190a083314201ab28e320dee32d4ed46811cc92a011f0b4def82a'
sid = 'dof-matutina-20261218-' + digest[:12]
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
lines = []
for pg in range(184, 195):
    for block in pdf[pg-1].get_text('dict')['blocks']:
        for line in block.get('lines', []):
            bbox = line['bbox']
            txt = ''.join(x['text'] for x in line['spans'])
            if bbox[1] >= 50 and key(txt):
                lines.append((key(txt), dict(page=pg, bbox=[round(v, 2) for v in bbox])))

note = '5808117'
origin = base + note
code = 'DACG-SEGUROS-ASEA'
raw = get(note+'.html', base+'docFuente/'+note, '900224f9b1373c0daf4abadc3b673c9b32273f91ac3688e9f4e4789b546913b0')
soup = BeautifulSoup(raw.decode('utf8'), 'html.parser')
assert not soup.select('table')
for br in soup.select('br'):
    br.replace_with(' ')
tags = ['div', 'p', 'h1', 'h2']
nodes = [n for n in soup.body.select(','.join(tags)) if not n.find(tags) and (n.text.strip() or n.img)]
assert len(nodes) == 210 and len(soup.select('img')) == 6 and all(n.img for n in nodes[203:209])
assert set(nodes[-1].text.strip()) == {'_'}
paragraphs = [' '.join(n.text.split()) for n in nodes[:203]]
assert key(soup.body.text).rstrip('_') == key(''.join(paragraphs))
official = ''.join(t for t, _ in lines)
assert key(''.join(paragraphs)) == official.replace('“', '"').replace('”', '"')
# Conservar las comillas del impreso y el espaciado de la nota electrónica.
chars = iter(official)
paragraphs = [''.join(c if c.isspace() else next(chars) for c in t) for t in paragraphs]
law = dict(id=uid(origin), titulo=paragraphs[0], siglas=code, tipo='dacg',
           fecha_publicacion='2026-12-18', vigente=None, url_original=origin,
           temas_clave=['ASEA', 'Hidrocarburos', 'Pólizas de seguro', 'Responsabilidad civil',
                        'Responsabilidad ambiental', 'Pérdida Máxima Probable', 'FF-ASEA-066'])
sections = [(0, 'Preámbulo', 'preambulo', None, None), (3, 'Considerandos', 'apartado', None, None)]
chapter = section = pending = None
for i, t in enumerate(paragraphs):
    if t.startswith('CAPÍTULO '):
        chapter = t+' · '+paragraphs[i+1]
        section = None
        pending = 16 if i == 17 else i
    elif t.startswith('SECCIÓN '):
        section = t+' · '+paragraphs[i+1]
        if pending is None:
            pending = i
    elif match := re.match(r'Artículo (\d+)\.', t):
        sections.append((pending if pending is not None else i, 'Artículo '+match[1], 'ordinario', chapter, section))
        pending = None
assert [s[1] for s in sections[2:]] == [f'Artículo {i}' for i in range(1, 52)]
assert len({s[3] for s in sections[2:]}) == 6 and len({s[4] for s in sections if s[4]}) == 3
assert paragraphs[191] == 'TRANSITORIOS'
for i, name in zip([191, 193, 194, 195, 196, 198, 200, 201],
                   'primero segundo tercero cuarto quinto sexto séptimo octavo'.split()):
    assert paragraphs[max(i, 192)].startswith(name.upper()+'.')
    sections.append((i, 'Transitorio '+name, 'transitorio', None, None))
sections.append((202, 'Firma', 'apartado', None, None))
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
for (first, label, typ, chapter, section), end in zip(sections, [s[0] for s in sections[1:]]+[203]):
    content = '\n'.join('<p>'+html.escape(t)+'</p>' for t in paragraphs[first:end])
    target = key(BeautifulSoup(content, 'html.parser').get_text())
    seen, anchors = '', []
    while len(seen) < len(target):
        token, position = lines[cursor]
        seen += token
        anchors.append(position)
        cursor += 1
    assert seen == target and anchors, label
    register(label, typ, chapter, section, content, anchors, texto_sin_espacios_sha256=sha(seen.encode()))
assert cursor == len(lines)

# Las hojas del formato están divididas en bandas en el PDF. Comparar contra las seis
# imágenes de SIDOF, conservar el detalle del impreso y excluir los encabezados del diario.
folder = 'dacg-seguros-asea-2026'
assets = out.parents[1]/'public'/'reader-sources'/folder
assets.mkdir(parents=True, exist_ok=True)
captions = [
    'Solicitud de la Constancia de Evaluación de las pólizas de seguro. Datos generales, identificación y domicilio',
    'Modalidad, actividades, pólizas y límites de responsabilidad',
    'Límites de responsabilidad, Estudio de Pérdida Máxima Probable y documentación',
    'Reportes de ejecución de pólizas y declaración bajo protesta de decir verdad',
    'Instructivo para el llenado del formato, campos 1 a 8',
    'Instructivo para el llenado del formato, campos 9 a 14',
]
hashes = [
    'e6d7e8dc07e3a1dae0e4d40e10df80066a09938aff6eb48903e188e59f248e76',
    'eace21c88f8d043aadc62085290b2c0b1aee4570cc06cdfee808106090b31e81',
    '115a911f52aae1419bbaf7f1767936b40dbbb7199c3e3b8e47eb665da6f32024',
    'fa783d29dfeea64937c2d22a91c418488494e8d9bc8b81f33a3ed1b32bfeec79',
    '107f5c272830e361082ef1cf5972e021152d975990ff957f48520c77b1f08379',
    '4a2646c6759cde8ea34f91af270a9a2e57ce44c80bace22f2af73aa95317257a',
]
refs = []
for i, node in enumerate(nodes[203:209], 1):
    png = get(f'ff{i}.png', node.img['src'].replace('sidofqa.', 'sidof.'), hashes[i-1])
    refs.append(Image.open(BytesIO(png)).convert('L').resize((90, 120)))
for i, caption in enumerate(captions, 1):
    pg = 194+i
    page = pdf[pg-1]
    area = pymupdf.Rect()
    images = page.get_image_info()
    assert len(images) == 32
    for image in images:
        area |= pymupdf.Rect(image['bbox'])
    assert area.width > 440 and area.height > 610 and page.rect.contains(area)
    pix = page.get_pixmap(matrix=pymupdf.Matrix(4, 4), clip=area)
    sheet = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
    thumb = sheet.convert('L').resize((90, 120))
    errors = [ImageStat.Stat(ImageChops.difference(thumb, ref)).mean[0] for ref in refs]
    assert errors[i-1] < 9 and sum(e < 9 for e in errors) == 1, errors
    name = f'ff-asea-066-{i}.webp'
    sheet.save(assets/name, quality=95, method=4)
    label = f'FF-ASEA-066 · Hoja {i} de 6'
    content = (f'<p>{label} · {caption}</p>\n'
               f'<p><img src="/reader-sources/{folder}/{name}" alt="{label}. {caption}"></p>')
    register(label, 'anexo', 'Formato FF-ASEA-066', None, content,
             [dict(page=pg, bbox=[round(v, 2) for v in area])],
             sidof_sha256=hashes[i-1], grafico_sha256=sha((assets/name).read_bytes()))
assert len(records) == len(maps) == 68
batch.append(dict(ley=law, articulos=records))
print(code, law['id'], len(records), cursor)
source = dict(id=sid, title='DOF · 18 de diciembre de 2026', instrumentIds=[g['ley']['id'] for g in batch],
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
