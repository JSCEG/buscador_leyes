"""Reproduce la carga y los mapas desde los originales oficiales. Uso: python preparar.py DIRECTORIO_CACHE"""
import hashlib, html, json, re, sys, unicodedata, uuid
from pathlib import Path
from collections import Counter
from bs4 import BeautifulSoup
import pymupdf as fitz
import requests
from PIL import Image

root = Path(__file__).resolve().parent
assets = root.parents[1] / 'public/reader-sources/se-contenido-2026'
cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)
assets.mkdir(parents=True, exist_ok=True)
batch, maps, sources, audit = [], {}, {}, []
base = 'https://www.cenace.gob.mx/DocsMEM/OpeMdo/BuzonNotificaciones/'
sidof = 'https://sidof.segob.gob.mx/notas/'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def uid(key):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, key))


def read(file, url, digest):
    path = cache / file
    if not path.exists():
        r = requests.get(url, timeout=120)
        r.raise_for_status()
        assert sha(r.content) == digest, url
        path.write_bytes(r.content)
    data = path.read_bytes()
    assert sha(data) == digest, file
    return data


def source(file, url, digest, prefix, title):
    global pdf, sid
    pdf = fitz.open(stream=read(file, url, digest), filetype='pdf')
    sid = prefix + '-' + digest[:12]
    sources[sid] = dict(id=sid, title=title, instrumentIds=[], sha256=digest, transport='remote-pdf',
                        pdfUrl='/api/reader/'+sid, originalUrl=url, pageCount=len(pdf),
                        pages=[dict(number=p.number+1,width=p.rect.width,height=p.rect.height) for p in pdf])


def law(title, code, kind, date, topics, url=None):
    url = url or sources[sid]['originalUrl']
    record = dict(id=uid(url), titulo=title, siglas=code, tipo=kind, fecha_publicacion=date,
                  vigente=None, url_original=url, temas_clave=topics)
    sources[sid]['instrumentIds'].append(record['id'])
    batch.append(dict(ley=record, articulos=[]))
    return record['id']


def anchor(pg, box):
    rect = fitz.Rect(box) & pdf[pg-1].rect
    assert not rect.is_empty, (pg,box)
    return dict(page=pg, bbox=[round(x,2) for x in rect])


def add(label, typ, content, anchors):
    group = batch[-1]
    l, rows = group['ley'], group['articulos']
    aid = uid(l['url_original']+'#'+label)
    content = content.strip().replace('\r','')
    assert aid not in maps and anchors and content, label
    rows.append(dict(id=aid,ley_id=l['id'],orden=len(rows)+1,identificador=label,tipo_articulo=typ,
                     contenido=content,titulo_nombre=l['siglas']))
    pages = sorted(set(a['page'] for a in anchors))
    maps[aid] = dict(sourceId=sid,label=label,type=typ,pageNumbers=pages,contentSha256=sha(content.encode()),anchors=anchors)
    audit.append(dict(instrumento=l['siglas'],id=aid,fragmento=label,paginas=pages,anclas=len(anchors),
                      tablas=content.count('<table'),imagenes=content.count('<img')))


def para(s):
    return '<p>'+html.escape(s)+'</p>'


def table(headers, rows):
    assert all(len(r)==len(headers) for r in rows)
    return ('<table><thead><tr>'+''.join('<th>'+html.escape(c)+'</th>' for c in headers)+'</tr></thead><tbody>'+
            ''.join('<tr>'+''.join('<td>'+html.escape(c)+'</td>' for c in r)+'</tr>' for r in rows)+'</tbody></table>')


topics = ['CENACE','Confiabilidad','Peninsular-Tabasco','MAC 2027']
source('of.pdf',base+'Of.%20CENACE-DOPS-492-2026.pdf',
       '2a8ba665dd150ba1bfe42e7473f5093a968cc8f632dcc8b2447e3c5458b519b4','cenace-dops-492','CENACE/DOPS/492/2026')
oficio = law('Convocatoria de Adquisición de energía eléctrica y productos asociados por Confiabilidad, verano 2027 · Región Peninsular-Tabasco',
             'CENACE/DOPS/492/2026','convocatoria','2026-11-27',topics)
# Transcripción cotejada visualmente. Coordenadas verticales en la imagen de referencia de 900 px de ancho.
lines = json.loads((root/'oficio.json').read_bytes())
marks = {0:'Oficio y fundamento',7:'Numeral 1 · Capacidad y horarios',8:'Numeral 2 · Ubicación',
         10:'Numeral 3 · Interconexión',11:'Numeral 4 · Combustible',12:'Manifestación de interés',
         13:'Inciso a · Precio',14:'Inciso b · Puntos de interconexión',15:'Inciso c · Ofertas parciales',
         16:'Inciso d · Oferta total',17:'Inciso e · Características del proyecto',19:'Selección de ofertas',
         23:'i · Documentación legal',27:'ii · Cuestionario',28:'iii · Envío de ofertas',29:'iv · Fecha límite',
         30:'v · Fechas relevantes',35:'Reunión de aclaraciones',37:'Fundamento jurídico',39:'Firma y distribución'}
for (i,label),end in zip(marks.items(),list(marks)[1:]+[len(lines)]):
    anchors, pars = [], []
    for n in range(i,end):
        pg,y,t = lines[n]
        k = pdf[pg-1].rect.width/900
        bottom = lines[n+1][1]-2 if n+1<len(lines) and lines[n+1][0]==pg else [0,998,1000,964,1008,855][pg]
        anchors.append(anchor(pg,(61*k,(y-2)*k,843*k,bottom*k)))
        if n in (9,18,38):pars[-1]+=' '+t
        else:pars.append(t)
    body = ''.join(map(para,pars))
    if i==30:
        body=para(pars[0])+table(['Actuación','Fecha'],[re.split(r' [–-] ',r) for r in pars[1:]])
    add(label,'preambulo' if i==0 else 'apartado',body,anchors)

source('min.pdf',base+'Minuta%20y%20Lista%20de%20Asistencia%20_%20Reuni%C3%B3n%20de%20Aclaraciones%20MAC%202027_01dic2026.pdf',
       '6e33d026bb6180d1abbf3f8c58df200553b2cf47ac0664cf3da373def1cd5834','cenace-mac-20261201','CENACE · Minuta 01/2026')
minuta = law('Minuta y lista de asistencia de la reunión de aclaraciones del Mecanismo de Adquisición por Confiabilidad para la Región Tabasco-Peninsular 2027 · CENACE/DOPS/492/2026',
             'CENACE-MAC-01-2026','aviso','2026-12-01',topics)
# La página 8 contiene una captura de asistencia. La página 10 sólo tiene membrete y foliación.
def lines_on(pg):
    for block in pdf[pg-1].get_text('dict')['blocks']:
        for l in block.get('lines',[]):
            s=' '.join(''.join(t['text'] for t in l['spans']).replace('\u200b','').split())
            if s and s not in ('www.gob.mx/cenace','Descripción de la reunión',str(pg if pg<=8 else pg-8 if pg<=10 else pg-10)):
                yield ('◦' if s=='o' else s.replace('','•')), anchor(pg,l['bbox'])


def body(rows):
    parts=[]
    for s,a in rows:
        if not parts or re.match(r'^(?:[•◦]|[PR]\.|[a-z]\)|\(|Atención a preguntas|Conclusiones y cierre|Concluye la reunión|El Ing\.|Minuta$|ANEXO ÚNICO|Banco de preguntas|Fecha:|Nombre de la Reunión|Objetivo de la reunión|El 13 de noviembre)',s):
            parts.append(s)
        else:parts[-1]+=' '+s
    return ''.join(map(para,parts))


rows=[r for pg in range(1,8) for r in lines_on(pg)]
at=next(i for i,(s,a) in enumerate(rows) if s.startswith('Conexiones Virtuales'))
starts=[0]+[i-(rows[i-1][0].startswith('(')) for i,(s,a) in enumerate(rows[:at]) if s.startswith('P. ')]
for n,marker in [(1,'Atención a preguntas'),(8,'Sesión abierta')]:
    starts[n]=next(i for i,(s,a) in enumerate(rows) if s.startswith(marker))-1
starts.append(next(i for i,(s,a) in enumerate(rows) if s.startswith('Conclusiones y cierre'))-1)
for n,(i,j) in enumerate(zip(starts,starts[1:]+[at])):
    label={0:'Minuta · Presentación y condiciones',11:'Conclusiones y cierre'}.get(n,'Aclaración '+str(n))
    add(label,'apartado',body(rows[i:j]),[a for s,a in rows[i:j]])
att=[s for s,a in rows[at:]]
assert att[4::3]==[str(i)+'.' for i in range(1,36)],att
add('Lista de asistencia','anexo',para(att[0])+table(att[1:4],[att[i:i+3] for i in range(4,len(att),3)]),[a for s,a in rows[at:]])
add('Asistencia · Microsoft Teams','anexo',table(['Asistieron','Hora de inicio y finalización','Duración de la reunión','Tiempo medio de asistencia'],
    [['35','10:44 a.m. - 11:42 a.m.','57m 53s','37m 20s']]),[anchor(8,(53,137,527,305))])
for pg in [9,11,12,13,14,15,16,17]:
    rr=list(lines_on(pg))
    txt=[s for s,a in rr]
    content=body(rr)
    label={9:'Anexo único · Preguntas de convocatorias pasadas',11:'Presentación · Portada',12:'Presentación · Autorización',
           13:'Presentación · Capacidad a contratar',14:'Presentación · Modelo de contrato',15:'Presentación · Plan de activación',
           16:'Presentación · Preguntas y respuestas',17:'Presentación · Cierre'}[pg]
    if pg==13:
        content=para(' '.join(txt[:2]))+'<table><thead><tr><th colspan="8">2027</th></tr></thead><tbody><tr>'
        content+=''.join('<td>'+html.escape(s)+'</td>' for s in txt[3:10]+['←31 de Octubre'])
        content+='</tr><tr><th>Horas de Operación</th><td colspan="7">'+html.escape(txt[14])+'</td></tr></tbody></table>'
        content+=para(' '.join(txt[15:]))
    if pg==15:
        dates=' '.join(txt[1:]).replace('Requerimiento s','Requerimientos')
        parts=re.split(r'(\d{2} de \w+ 2026) ',dates.split('Inicio de Operaciones')[0].strip())
        assert len(parts)==17,parts
        content=para(txt[0])+table(['Fecha','Actuación'],list(zip(parts[1::2],parts[2::2]))+
                   [('15 de abril 2027','Inicio de Operaciones del MAC'),('31 de octubre 2027','Fin de Operaciones MAC')])
    add(label,'anexo',content,[a for s,a in rr])

for g,dest,caption in [(batch[0],minuta,'Minuta de aclaraciones y lista de asistencia'),(batch[1],oficio,'Texto original de la convocatoria')]:
    key=g['ley']['id']
    g['articulos'].append(dict(id=uid(key+'#'+dest),ley_id=key,orden=len(g['articulos'])+1,identificador='Nota editorial · documentos relacionados',
                               tipo_articulo='complementario',contenido=f'<p><a href="#ley-{dest}">{caption}</a></p>'))


def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKD',s.lower()) if c.isalnum())


def text(n):
    return ' '.join(n.get_text().split())


def cells(n):
    return [(text(c),c.get('rowspan'),c.get('colspan')) for c in n.select('td,th')]


def clean(soup):
    for t in soup.body.find_all(True):
        if t.name in ('a','font','span'):
            attr=t.get('style','').replace(' ','')
            if 'vertical-align:super' in attr:t.name='sup'
            elif 'vertical-align:sub' in attr:t.name='sub'
            else:
                t.unwrap()
                continue
        if t.name!='img':
            t.attrs={k:v for k,v in t.attrs.items() if k in ('colspan','rowspan')}
    for table_node in soup.find_all('table'):
        rows=table_node.find_all('tr')
        first=rows[0]
        cols=first.find_all(['td','th'])
        title=len(cols)==1 and len(text(first))<135
        ishead=title or (len(cols)>1 and re.match(r'^(?:No\b|N[°.°]|Posición|Mes\b|RFC\b|Nombre\b|Número de|País de|Año\b|# |Clave\b|Fracción arancelaria|Fecha\b|Producto\b|Tipo de|Entidad\b|Actividad\b|Domicilio\b)',text(first)))
        header=int(bool(ishead and all(int(c.get('rowspan',1))==1 for c in cols)))
        for section,part in [('thead',rows[:header]),('tbody',rows[header:])]:
            if not part:continue
            container=soup.new_tag(section)
            for r in part:
                if section=='thead':
                    for c in r.find_all('td'):c.name='th'
                container.append(r.extract())
            table_node.append(container)


def segment(j, nodes):
    marks={0:('Preámbulo','preambulo'),2:('Considerandos','apartado')}
    if j<3:
        start=[14,15,15][j]
        count=[57,59,60][j]
        numbers=[]
        for i,n in enumerate(nodes):
            m=re.match(r'Artículo (\d+)',text(n))
            if m:
                num=int(m[1])
                numbers.append(num)
                marks[start if start is not None else i]=(f'Artículo {num}','ordinario')
                start=None
            if re.match(r'^(Título|Capítulo) ',text(n)):
                if start is None:start=i
        assert numbers==list(range(1,count+1)),numbers
        first=[299,327,327][j]
        marks[first]=('Transitorio primero','transitorio')
        for i in range(first+2, [304,331,333][j]):
            if m:=re.match(r'^(Segundo|Tercero|Cuarto|Quinto)',text(nodes[i])):
                marks[i]=('Transitorio '+m[1].lower(),'transitorio')
        marks[[304,331,333][j]]=('Firma','apartado')
    else:
        for i,n in enumerate(nodes):
            if m:=re.match(r'^(PRIMERO|SEGUNDO|TERCERO|CUARTO|QUINTO|SEXTO)\.',text(n)):
                trans=i>=[29,22][j-3]
                start=i-(m[1]=='PRIMERO')
                marks[start]=(('Transitorio ' if trans else 'Punto ')+m[1].lower(),'transitorio' if trans else 'apartado')
        marks[34 if j==3 else 28]=('Firma','apartado')
        if j==3:
            for i in [35,38,102,115,130,141,160,241,330,364,369,376]:
                label='Anexo único · '+('Formato guía' if i==35 else 'Notas 1 a 16' if i==376 else text(nodes[i]))
                marks[i]=(label,'anexo')
        else:
            marks[29]=('Anexo I · Siniestros y contingencias','anexo')
            marks[32]=('Anexo II · Emanaciones de hidrocarburos','anexo')
    return [(label,typ,nodes[i:k]) for (i,(label,typ)),k in zip(marks.items(),list(marks)[1:]+[len(nodes)])]


def process(j, note, digest, code, topics, begin, end):
    raw=read(f'{note}.html' if j<3 else 'url'+str(j),sidof+'docFuente/'+str(note),digest)
    soup=BeautifulSoup(raw.decode(),'html.parser')
    nodes=[n for n in soup.find_all(['div','h1','p','table']) if not n.find_parent('table')
           and (n.name=='table' or not n.find(['div','h1','p','table'])) and (text(n) or n.img)]
    if soup.h2:
        nodes[0].name='div'
        nodes[0].append(soup.h2.extract())
    for symbol in soup.select('span[style*="font-family:Symbol"]'):
        if symbol.text=='o':symbol.string='☐'
    orig=text(soup.body)
    original_cells=cells(soup.body)
    clean(soup)
    day='2026-11-27' if j<3 else '2026-12-15'
    law(' '.join(nodes[0].get_text().split()).split('Al margen un sello')[0].strip(),code,'acuerdo',day,topics,sidof+str(note))
    if j<3:
        nodes=nodes[:[305,332,334][j]]
    groups=segment(j,nodes)
    lines,notes,graphics=[],[],[]
    stream=''
    for pg in range(begin,end+1):
        p=pdf[pg-1]
        graphics.extend((pg,x) for x in p.get_image_info())
        for b in p.get_text('dict',flags=fitz.TEXTFLAGS_DICT & ~fitz.TEXT_PRESERVE_IMAGES)['blocks']:
            for l in b.get('lines',[]):
                token=norm(''.join(x['text'] for x in l['spans']))
                if l['bbox'][1]<50 or not token or token in ('secretariadeeconomia','secretariadeenergia') and pg==begin and not lines:continue
                a=anchor(pg,l['bbox'])
                if j==3 and l['bbox'][1]>{138:713,140:671,141:655,143:702,146:712,148:702,151:712,154:702}.get(pg,999):
                    notes.append((a,token))
                    continue
                lines.append((len(stream),a,token))
                stream+=token
    indices=[]
    for label,typ,ns in groups:
        if label.endswith('Notas 1 a 16'):break
        marker=norm(text(ns[0]))
        start=indices[-1]+1 if indices else 0
        k=next((k for size in [80,45,25,16,10] for k in range(start,len(lines)) if stream.startswith(marker[:size],lines[k][0])),None)
        assert k is not None,(label,marker[:90],stream[lines[start][0]:][:100])
        indices.append(k)
    assert indices[0]==0
    ims=[t for n in nodes for t in n.find_all('img')]
    assert len(ims)==len(graphics),(len(ims),len(graphics))
    pics={}
    for n,(t,(pg,g)) in enumerate(zip(ims,graphics),1):
        box=fitz.Rect(g['bbox'])
        h,w=map(float,re.findall(r'([\d.]+)pt',t['style']))
        assert max(abs(box.width-w),abs(box.height-h))<1
        name=f'{note}-{n}.png'
        pix=pdf[pg-1].get_pixmap(matrix=fitz.Matrix(3,3),clip=box)
        pix.save(assets/name)
        t.attrs=dict(src='/reader-sources/'+assets.name+'/'+name,width=str(round(w*1.55)),alt=f'Expresión {n} · DOF p. {pg}')
        pics[name]=anchor(pg,box)
    contents=[]
    for ix,(label,typ,ns) in enumerate(groups):
        if ix==len(indices):
            aa,tokens=zip(*notes)
            aa=list(aa)
        else:
            part=lines[indices[ix]:(indices+[len(lines)])[ix+1]]
            aa=[a for _,a,_ in part]
            tokens=[s for _,_,s in part]
        for n in ns:
            for im in n.find_all('img'):
                aa.append(pics[im['src'].split('/')[-1]])
        content='\n'.join(str(n) for n in ns)
        contents.append(content)
        seen=''.join(tokens)
        wanted=norm(''.join(text(n) for n in ns))
        assert Counter(seen)==Counter(wanted),(code,label,Counter(wanted)-Counter(seen),Counter(seen)-Counter(wanted))
        if not any(n.name=='table' for n in ns):
            assert seen==wanted,(code,label)
        aa.sort(key=lambda a:(a['page'],a['bbox'][1]))
        add(label,typ,content,aa)
    result=BeautifulSoup(''.join(contents),'html.parser')
    assert cells(result)==original_cells,code
    assert norm(text(result))==norm(orig),(code,len(norm(text(result))),len(norm(orig)))
    print(code,len(groups),len(original_cells),len(ims),flush=True)


source('url0',sidof+'getNewsletter/27-11-2026/Matutina/331208','f701d6a0a0df33ffcc07c5dbb4cfa0e408bad703848e049d461f8a48b9ca3cb4',
       'dof-matutina-20261127','DOF · 27 de noviembre de 2026')
params=[
    ('4be045cc7c43abac3386a140af928b5deb27021e910d3b4ea869bacbc2b9bcfc','SE-CN-ELECTRICO','Sector eléctrico',536,552,574),
    ('c705aae7559d0c3e06e28c9bf6d42ff7e70fd2032f41f9870ecc1bfad96bf08b','SE-CN-BIOMASA','Biomasa y biocombustibles',575,592,616),
    ('900af6b3d1f702b819c0c614b3c758c6a976525fde11da87c614ff149cb16679','SE-CN-EXTRACCION','Exploración y extracción',617,635,658)]
for j,(digest,code,sector,first,last,final) in enumerate(params):
    process(j,5805736+j,digest,code,['Secretaría de Economía','Contenido nacional',sector],first,last)
    # En estas hojas el DOF publica mosaicos de imágenes, no celdas ni texto.
    topics=['Contenido nacional','Bienes','Servicios','Mano de obra','Capacitación',
            'Transferencia de tecnología','Infraestructura física local y regional']
    if j==1:topics.insert(3,'Materia prima')
    start=[561,601,645][j]
    for pg in range(last+1,final+1):
        p=pdf[pg-1]
        area=fitz.Rect()
        for im in p.get_image_info():
            area |= fitz.Rect(im['bbox'])*p.rotation_matrix
        assert area.width>400 and area.height>100
        if pg<start:
            label=f'Formato de informe · Hoja {pg-last} de {start-last-1}'
        else:
            number,ins=divmod(pg-start,2)
            label=f'Anexo {number+1} · '+topics[number]+(' · Instructivo' if ins else '')
        name=f'formato-{pg}.webp'
        pix=p.get_pixmap(matrix=fitz.Matrix(3,3),clip=area+(-1,-1,1,1))
        Image.frombytes('RGB',(pix.width,pix.height),pix.samples).save(assets/name,quality=94,method=3)
        body_html=para(label)+f'<p><img loading="lazy" src="/reader-sources/{assets.name}/{name}" alt="{label}, DOF p. {pg}"></p>'
        add(label,'anexo',body_html,[anchor(pg,area)])

source('sener.pdf',sidof+'getNewsletter/15-12-2026/Matutina/331505','06748ed5a70ed405595c55d650fc898f69b5c0b8bf6a9c038f903e36c65552c8',
       'dof-matutina-20261215','DOF · 15 de diciembre de 2026')
process(3,5807611,'d106143f4ff3706e3598bc9993b2b2f479f2245222b7d85d4a2bdd3da0201078','SENER-PERMISOS-IE-2026',
        ['SENER','Importación','Exportación','Hidrocarburos','Petrolíferos','Petroquímicos'],125,155)
process(4,5807612,'5b77498cca0086d21df80467a8a72636018ebd309e59ac49421b8f14d0097251','SENER-SIMPLIFICACION-EE-2026',
        ['SENER','Exploración y extracción','Hidrocarburos','Reconocimiento y exploración superficial'],156,160)


def literal(value):
    if value is None:return 'NULL'
    if isinstance(value,list):return 'ARRAY['+','.join(map(literal,value))+']'
    return "'"+str(value).replace("'","''")+"'"


def insert(table_name,row):
    return 'INSERT INTO public.'+table_name+' ('+','.join(row)+') VALUES ('+','.join(map(literal,row.values()))+');'


sql=['BEGIN;']
for group in batch:
    l=group['ley']
    print(l['siglas'],l['id'],len(group['articulos']),flush=True)
    sql.append("DO $$ BEGIN IF EXISTS (SELECT FROM public.leyes WHERE siglas="+literal(l['siglas'])+" OR url_original="+literal(l['url_original'])+") THEN RAISE EXCEPTION 'Ya registrado'; END IF; END $$;")
    sql.append(insert('leyes',l))
    sql.extend(insert('articulos',row) for row in group['articulos'])
assert len(maps)==len(audit)==sum(len(g['articulos']) for g in batch)-2
for name,obj in [('carga',batch),('map',dict(sources=sources,articles=maps)),('cotejo',audit)]:
    (root/(name+'.json')).write_bytes((json.dumps(obj,ensure_ascii=False,indent=1)+'\n').encode())
(root/'aplicar.sql').write_bytes(('\n'.join(sql+['COMMIT;'])+'\n').encode())

