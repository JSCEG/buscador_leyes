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
url = base + 'getNewsletter/16-12-2026/Vespertina/331548'
digest = 'e11d523d151b218e630b403980547e70e7a3893f737f3acef9290a9d23ffd8a0'
sid = 'dof-vespertina-20261216-' + digest[:12]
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
for pg in range(5, 16):
    for block in pdf[pg-1].get_text('dict')['blocks']:
        for line in block.get('lines', []):
            bbox = line['bbox']
            txt = ''.join(x['text'] for x in line['spans'])
            if bbox[1] < 50 or not key(txt) or (pg == 5 and txt.strip() == 'SECRETARIA DE ENERGIA'):
                continue
            lines.append((key(txt), dict(page=pg, bbox=[round(v, 2) for v in bbox])))

note = '5807903'
origin = base + note
code = 'CNE-REGISTRO-AUP-2026'
raw = get(note+'.html', base+'docFuente/'+note, 'ac7e270f8430803dbca53a1c440d4eecf3cdbfb0b3ba359cfb021d6f9cec437c')
soup = BeautifulSoup(raw.decode('utf8'), 'html.parser')
for br in soup.select('br'):
    br.replace_with(' ')
tags = ['div', 'p', 'h1', 'h2', 'table']
nodes = [n for n in soup.body.select(','.join(tags)) if n.name == 'table' or
         (not n.find(tags) and (n.text.strip() or n.img) and not n.find_parent('table'))]
assert len(nodes) == 218 and len(soup.select('img')) == 10 and all(n.img for n in nodes[207:217])
assert set(nodes[-1].text.strip()) == {'_'}
paragraphs = [' '.join(n.text.split()) for n in nodes[:207]]
assert key(soup.body.text).rstrip('_') == key(''.join(paragraphs)) == ''.join(t for t, _ in lines)
assert soup.select('table') == [nodes[150]]
rows = [[' '.join(c.text.split()) for c in tr.select('th,td')] for tr in nodes[150].select('tr')]
assert rows == [['Ejemplo:'], ['CNE/AUP/PL/000000/2026']]
blocks = ['<p>'+html.escape(t)+'</p>' for t in paragraphs]
blocks[150] = ('<table><thead><tr><th>'+html.escape(rows[0][0])+'</th></tr></thead>'
               '<tbody><tr><td>'+html.escape(rows[1][0])+'</td></tr></tbody></table>')
law = dict(id=uid(origin), titulo=paragraphs[0], siglas=code, tipo='acuerdo',
           fecha_publicacion='2026-12-16', vigente=None, url_original=origin,
           temas_clave=['CNE', 'Petrolíferos', 'Almacenamiento para Usos Propios', 'Registro',
                        'Constancia de registro', 'Hidrocarburos'])
sections = [(0, 'Preámbulo', 'preambulo', None), (3, 'Considerandos', 'apartado', None),
            (35, 'Artículo Único', 'ordinario', 'Acuerdo')]
assert paragraphs[36].startswith('Artículo Único.') and paragraphs[37].startswith('PROGRAMA DE REGISTRO')
chapter = pending = None
for i, t in enumerate(paragraphs):
    if t.startswith('Capítulo '):
        chapter = t+' · '+paragraphs[i+1]
        pending = 37 if i == 38 else i
    elif match := re.match(r'Artículo (\d+)\.', t):
        sections.append((pending if pending is not None else i, 'Artículo '+match[1], 'ordinario', chapter))
        pending = None
assert [s[1] for s in sections[3:]] == [f'Artículo {i}' for i in range(1, 22)]
assert len({s[3] for s in sections[3:]}) == 6
assert paragraphs[199] == 'Transitorios'
for i, name in zip([199, 201, 202, 204], 'primero segundo tercero cuarto'.split()):
    assert paragraphs[max(i, 200)].startswith(name.upper()+'.')
    sections.append((i, 'Transitorio '+name, 'transitorio', None))
sections.append((206, 'Firma', 'apartado', None))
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
for (first, label, typ, chapter), end in zip(sections, [s[0] for s in sections[1:]]+[207]):
    content = '\n'.join(blocks[first:end])
    target = key(BeautifulSoup(content, 'html.parser').get_text())
    seen, anchors = '', []
    while len(seen) < len(target):
        token, position = lines[cursor]
        seen += token
        anchors.append(position)
        cursor += 1
    assert seen == target and anchors, label
    register(label, typ, chapter, None, content, anchors, texto_sin_espacios_sha256=sha(seen.encode()))
assert cursor == len(lines)

# Cada PNG de SIDOF corresponde a una o dos bandas del PDF. Verificar dimensiones,
# orden y error medio de luminancia antes de publicar los PNG sin recodificar.
folder = 'cne-registro-aup-2026'
assets = out.parents[1]/'public'/'reader-sources'/folder
assets.mkdir(parents=True, exist_ok=True)
captions = [
    ('I', 'Inscripción', 'Registro en línea e información de la Persona Interesada'),
    ('I', 'Inscripción', 'Persona física e información de las instalaciones'),
    ('I', 'Inscripción', 'Tipo de petrolífero, capacidad y volumen anual'),
    ('I', 'Inscripción', 'Impacto ambiental, observaciones, autorizaciones y firma electrónica'),
    ('I', 'Instructivo', 'Indicaciones generales, registro en línea e información de la Persona Interesada'),
    ('I', 'Instructivo', 'Información de las instalaciones, tipo de petrolífero y capacidad'),
    ('I', 'Instructivo', 'Volumen anual, impacto ambiental, observaciones y manifestaciones'),
    ('II', 'Constancia de registro', 'Folio, identificación de la persona registrada y datos de la instalación'),
    ('III', 'Corrección', 'Solicitud de corrección de errores tipográficos en la Constancia de registro e instructivo'),
    ('IV', 'Cancelación', 'Solicitud de cancelación en el Registro e instructivo'),
]
hashes = [
    '1d434a13a9cb5f55a308c0be41eb0fac0fd92ab0aa101375101260b11217fcad',
    'd80ecd6b1f0aa856d30386bb7bb1248eb3fcf8ccf102b5c7bfa4e99340059e26',
    '1e8c54064216be85dedb113fd3c45af1595ed68b888d1ddccbb728bbb1c2ef04',
    '07b96d34a4f13dd2315943f02d5aa2913957cc79e6c1661b87209a3f812e324a',
    '01b1b813c2854eb7cc8fec919cf0f92892626a53b730ec9d9a5eef5c67012a72',
    'f96f0c3d492501271007390129f677ddd89cacb2415eccee52fb32cff7d30ce5',
    'd962314a9b97866d09774ef38a75e4c214fabad3005f00994dfedbd19ef0abd4',
    '01d6c61421be2e0619c1c9ed9d00a703aa72162a12d61081cd20c6acd5308512',
    'd669b7f4fb6aa7e39759b262bc5cb9ffa33bacc08c3128be4db77dc72259b38c',
    '069e9223323179628cbcc7b13bd0601ca63e7618c342f4984dfceaecdcd5fa8a',
]
for i, (number, title, caption) in enumerate(captions, 1):
    png = get(f'f{i}.png', nodes[206+i].img['src'].replace('sidofqa.', 'sidof.'), hashes[i-1])
    sheet = Image.open(BytesIO(png)).convert('L')
    pg = 15+i
    page = pdf[pg-1]
    area = pymupdf.Rect()
    images = sorted(page.get_image_info(xrefs=True), key=lambda im: im['bbox'][1])
    assert len(images) in (1, 2)
    offset = 0
    errors = []
    for im in images:
        area |= pymupdf.Rect(im['bbox'])
        band = Image.open(BytesIO(pdf.extract_image(im['xref'])['image'])).convert('L')
        assert sheet.width == band.width
        crop = sheet.crop((0, offset, sheet.width, offset+band.height))
        errors.append(round(ImageStat.Stat(ImageChops.difference(band, crop)).mean[0], 3))
        offset += band.height
    assert sheet.height == offset and max(errors) < 7 and page.rect.contains(area)
    name = f'anexo-{number.lower()}-{i if i <= 7 else 1}.png'
    (assets/name).write_bytes(png)
    label = f'Anexo {number} · {title}'+(f' · Hoja {i} de 7' if i <= 7 else '')
    content = (f'<p>{label} · {caption}</p>\n'
               f'<p><img src="/reader-sources/{folder}/{name}" alt="{label}. {caption}"></p>')
    register(label, 'anexo', 'Anexo '+number, None, content,
             [dict(page=pg, bbox=[round(v, 2) for v in area])],
             sidof_sha256=hashes[i-1], error_medio_por_banda=errors)
assert len(records) == len(maps) == 39
batch.append(dict(ley=law, articulos=records))
print(code, law['id'], len(records), cursor)
source = dict(id=sid, title='DOF · 16 de diciembre de 2026 · Edición vespertina', instrumentIds=[g['ley']['id'] for g in batch],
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
