"""Reproduce la ficha con dof.pdf (diario 331270) y cfe.html (nota 5806533)."""
import hashlib
import html
import json
import sys
import uuid
from pathlib import Path

import pymupdf
from bs4 import BeautifulSoup

out = Path(__file__).resolve().parent
cache = Path(sys.argv[1])
folio = "CFE-0700-CAAAT-0034-2026"
url = "https://sidof.segob.gob.mx/notas/5806533"
remote = "https://sidof.segob.gob.mx/notas/getNewsletter/03-12-2026/Matutina/331270"
digest = "1ab3ad181755dfbe5281fac9b753a25d8f468c0ef5462d323bbe19f4f08adc4e"
sid = "dof-matutina-20261203-" + digest[:12]
label = "Convocatoria · " + folio


def sha(data):
    return hashlib.sha256(data).hexdigest()


def uid(key):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, key))


data = (cache/"dof.pdf").read_bytes()
raw = (cache/"cfe.html").read_bytes()
assert sha(data) == digest and sha(raw) == "76d282ec770a816c2b9d2d072f0b37a1b29653929e794d38d4a84008dcd5eae5"
pdf = pymupdf.open(stream=data,filetype="pdf")
page = pdf[192]
lines = [l for b in page.get_text("dict")["blocks"] for l in b.get("lines", [])]
# En la misma página empieza otro concurso inmediatamente después del registro 583136.
tokens, anchors = [], []
for line in lines[4:42]:
    t = " ".join("".join(s["text"] for s in line["spans"]).split())
    if t:
        tokens.append(t)
        anchors.append(dict(page=193,bbox=list(line["bbox"])))
assert tokens[-1] == "(R.- 583136)"
soup = BeautifulSoup(raw.decode(), "html.parser")
nodes = [n for n in soup.body.find_all(["p","table"]) if not n.find_parent("table")
         and (n.name=="table" or not n.find(["p","table"])) and n.get_text(strip=True)]
stream = iter(tokens)


def checked_text(node):
    wanted = "".join(node.get_text().split())
    parts = []
    length = 0
    while length < len(wanted):
        line = next(stream)
        parts.append(line)
        length += len("".join(line.split()))
    actual = " ".join(parts)
    assert "".join(actual.split()) == wanted,(actual,wanted)
    return html.escape(actual)


parts = []
for node in nodes:
    if node.name != "table":
        parts.append("<p>"+checked_text(node)+"</p>")
        continue
    rows = node.find_all("tr")
    assert len(rows)==7
    heads, body = [], []
    for i,tr in enumerate(rows):
        cells=tr.find_all(["td","th"])
        if i<2:
            assert len(cells)==1 and cells[0].get("colspan")=="2"
            heads.append('<tr><th colspan="2">'+checked_text(cells[0])+'</th></tr>')
        else:
            assert len(cells)==2
            body.append('<tr><th scope="row">'+checked_text(cells[0])+'</th><td>'+checked_text(cells[1])+'</td></tr>')
    parts.append("<table><thead>"+ "".join(heads)+"</thead><tbody>"+"".join(body)+"</tbody></table>")
assert next(stream,None) is None and len(soup.find_all("table"))==1
content="\n".join(parts)
law=dict(id=uid(url),siglas=folio,titulo=label+" · Válvulas de control y admisión de vapor de baja presión para la Central Ciclo Combinado Samalayuca II",
         tipo="convocatoria",fecha_publicacion="2026-12-03",vigente=None,url_original=url,
         temas_clave=["Contratación de CFE","Samalayuca II","Ciclo combinado","Válvulas"])
article=dict(id=uid(url+"#"+label),ley_id=law["id"],identificador=label,tipo_articulo="convocatoria",orden=1,contenido=content,titulo_nombre=folio)
source=dict(id=sid,title="DOF · 3 de diciembre de 2026",instrumentIds=[law["id"]],transport="remote-pdf",originalUrl=remote,
            pdfUrl="/api/reader/"+sid,sha256=digest,pageCount=len(pdf),pages=[dict(number=p.number+1,width=p.rect.width,height=p.rect.height) for p in pdf])
mapping=dict(sourceId=sid,label=label,type="convocatoria",pageNumbers=[193],anchors=anchors,contentSha256=sha(content.encode()))
audit=dict(folio=folio,id=article["id"],nota=url,registro=583136,pdf=remote,sha256Pdf=digest,sha256Html=sha(raw),pagina=193,
           filas=7,celdas=12,lineas=len(anchors))
for filename,obj in [("carga",[dict(ley=law,articulos=[article])]),("map",dict(sources={sid:source},articles={article["id"]:mapping})),("cotejo",audit)]:
    (out/(filename+".json")).write_bytes((json.dumps(obj,ensure_ascii=False,indent=2)+"\n").encode())


def literal(v):
    if v is None:return "NULL"
    if isinstance(v,list):return "ARRAY["+ ",".join(map(literal,v))+"]"
    return "'"+str(v).replace("'","''")+"'"


def insert(table,row):
    return "INSERT INTO public."+table+" ("+",".join(row)+") VALUES ("+",".join(map(literal,row.values()))+");"


(out/"aplicar.sql").write_bytes(("\n".join(["BEGIN;",insert("leyes",law),insert("articulos",article),"COMMIT;"])+"\n").encode())
