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
for pg in range(201, 208):
    for block in pdf[pg-1].get_text('dict')['blocks']:
        for line in block.get('lines', []):
            bbox = line['bbox']
            txt = ''.join(x['text'] for x in line['spans'])
            if bbox[1] < 50 or not key(txt):
                continue
            if pg == 201 and txt.strip() == 'SECRETARIA DE ENERGIA':
                continue
            lines.append((key(txt), dict(page=pg, bbox=[round(v, 2) for v in bbox])))
# El segundo acuerdo empieza después de la firma del primero, en la misma página.
boundary, = [i for i, (t, a) in enumerate(lines) if a['page'] == 204 and t.startswith('ACUERDOpor')]
assert lines[boundary-1][0].endswith('Rúbrica.')
assert lines[boundary-1][1]['bbox'][3] < lines[boundary][1]['bbox'][1]


def process(note, checksum, code, sector, topics, segment):
    raw = get(note+'.html', base+'docFuente/'+note, checksum)
    soup = BeautifulSoup(raw.decode('utf8'), 'html.parser')
    assert not soup.select('table,img')
    nodes = [n for n in soup.body.select('div,p,h1,h2')
             if not n.find(['div','p','h1','h2']) and n.text.strip()]
    paragraphs = [' '.join(n.text.split()) for n in nodes]
    assert sector.lower() in paragraphs[0].lower()
    assert key(soup.body.text) == key(''.join(paragraphs)) == ''.join(t for t, _ in segment)
    origin = base+note
    law = dict(id=uid(origin), titulo=paragraphs[0], siglas=code, tipo='dacg',
               fecha_publicacion='2026-12-18', vigente=None, url_original=origin,
               temas_clave=['SENER', 'Planeación vinculante', sector, 'Permisos'] + topics)
    sections = [(0, 'Preámbulo', 'preambulo')]
    for i, p in enumerate(paragraphs):
        if p == 'CONSIDERANDO':
            sections.append((i, 'Considerandos', 'apartado'))
        elif p.startswith('ACUERDO POR EL QUE'):
            assert paragraphs[i+1].startswith('Artículo Único.')
            sections.append((i, 'Artículo Único', 'ordinario'))
        elif p.startswith('DISPOSICIONES ADMINISTRATIVAS'):
            assert paragraphs[i+1].startswith('Artículo 1.')
            sections.append((i, 'Artículo 1', 'ordinario'))
        elif match := re.match(r'Artículo (\d+)\.', p):
            if match[1] != '1':
                sections.append((i, 'Artículo '+match[1], 'ordinario'))
        elif p == 'TRANSITORIOS':
            assert paragraphs[i+1].startswith('Primero.') and paragraphs[i+2].startswith('Segundo.')
            sections.extend([(i, 'Transitorio primero', 'transitorio'),
                             (i+2, 'Transitorio segundo', 'transitorio')])
        elif p.startswith('Ciudad de México,'):
            sections.append((i, 'Firma', 'apartado'))
    assert [s[1] for s in sections] == ['Preámbulo','Considerandos','Artículo Único',
        *[f'Artículo {i}' for i in range(1,8)],'Transitorio primero','Transitorio segundo','Firma']
    cursor = 0
    records = []
    for (first, label, typ), end in zip(sections, [s[0] for s in sections[1:]]+[len(nodes)]):
        group = paragraphs[first:end]
        content = '\n'.join('<p>'+html.escape(t)+'</p>' for t in group)
        target = key(BeautifulSoup(content,'html.parser').get_text())
        seen, anchors = '', []
        while len(seen) < len(target):
            token, position = segment[cursor]
            seen += token
            anchors.append(position)
            cursor += 1
        assert target == seen, (note, label)
        aid = uid(origin+'#'+label)
        pages = sorted({a['page'] for a in anchors})
        records.append(dict(id=aid, ley_id=law['id'], orden=len(records)+1, identificador=label,
                            tipo_articulo=typ, contenido=content, titulo_nombre=code))
        maps[aid] = dict(sourceId=sid, label=label, type=typ, pageNumbers=pages,
                         contentSha256=sha(content.encode()), anchors=anchors)
        audit.append(dict(instrumento=code, id=aid, fragmento=label, paginas=pages,
                          anclas=len(anchors), texto_sin_espacios_sha256=sha(seen.encode())))
    assert cursor == len(segment)
    batch.append(dict(ley=law, articulos=records))
    print(code, law['id'], len(records), cursor)


process('5808119','bbf431b6f517a3434407aa4e24270b6ec038325186700c743af0e91c72549dc1',
        'DACG-PV-BIOCOMBUSTIBLES','Biocombustibles',['Autorizaciones'],lines[:boundary])
process('5808120','478b595bcf8fa61d745b3816441f451014320702379b1c658b227f983a1646b7',
        'DACG-PV-GEOTERMIA','Geotermia',['Concesiones'],lines[boundary:])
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
