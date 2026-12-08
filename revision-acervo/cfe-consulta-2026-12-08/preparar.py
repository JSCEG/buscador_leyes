"""Genera el lote a partir de dof.pdf (331366), cfe.html (5807078) y aviso.html (5806910)."""
import hashlib
import html
import json
import sys
import uuid
from pathlib import Path

import pymupdf
from bs4 import BeautifulSoup

root = Path(__file__).resolve().parent
cache = Path(sys.argv[1])
remote = "https://sidof.segob.gob.mx/notas/getNewsletter/08-12-2026/Matutina/331366"
digest = "0d03f301de88c937068027395f99d03771f6ea36ab694cc974541dd3cd243bef"
source_id = "dof-matutina-20261208-" + digest[:12]
batch, maps, audit = [], {}, []


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def uid(key):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, key))


def compact(text):
    return "".join(text.split()).replace("—", "-").replace("–", "-")


def prepare(name, note, acronym, title, kind, topics, fingerprint, bounds, groups):
    raw = (cache / (name + ".html")).read_bytes()
    assert sha(raw) == fingerprint
    soup = BeautifulSoup(raw.decode(), "html.parser")
    tags = ("p", "div", "table", "h1", "h2")
    nodes = [n for n in soup.body.find_all(tags) if not n.find_parent("table") and n.get_text(strip=True)
             and (n.name == "table" or not n.find(tags))]
    lines = []
    for pg, start, end in bounds:
        page = pdf[pg-1]
        extracted = [l for b in page.get_text("dict")["blocks"] for l in b.get("lines", [])]
        for l in extracted[start:end]:
            t = " ".join("".join(s["text"] for s in l["spans"]).split())
            if t:
                lines.append((t, dict(page=pg, bbox=list(l["bbox"]))))
    url = f"https://sidof.segob.gob.mx/notas/{note}"
    law = dict(id=uid(url), titulo=title or " ".join(nodes[0].get_text().split()), siglas=acronym, tipo=kind,
               fecha_publicacion="2026-12-08", vigente=None, url_original=url, temas_clave=topics)
    cursor = 0
    def consume(node):
        nonlocal cursor
        wanted = compact(node.get_text())
        fragments = []
        while len(compact("".join(fragments))) < len(wanted) and cursor < len(lines):
            fragments.append(lines[cursor][0])
            cursor += 1
        observed = " ".join(fragments)
        assert compact(observed) == wanted, (acronym, wanted, observed)
        return html.escape(observed)

    articles = []
    assert groups[0][0] == 0 and groups[-1][1] == len(nodes)
    for start, end, label, typ in groups:
        pos = cursor
        parts = []
        cell_count = 0
        for n in nodes[start:end]:
            if n.name != "table":
                val = consume(n)
                if val == "https://platiica.economia.gob.mx/proyectos-de-nom/":
                    val = f'<a href="{val}">{val}</a>'
                parts.append("<p>" + val + "</p>")
                continue
            headers, body = [], []
            for i, row in enumerate(n.find_all("tr")):
                cells = []
                for j, cell in enumerate(row.find_all(["th", "td"])):
                    val = consume(cell)
                    cell_count += 1
                    if kind == "convocatoria":
                        tag = 'th scope="row"' if j == 0 else "td"
                    elif i == 0:
                        tag = 'th scope="col"'
                    elif i in (2, 4, 6):
                        tag = "th"
                    else:
                        tag = "td"
                    attrs = "".join(f' {a}="{int(cell[a])}"' for a in ("colspan","rowspan") if cell.get(a))
                    cells.append(f"<{tag}{attrs}>{val}</{tag.split()[0]}>")
                (headers if kind=="aviso" and i==0 else body).append("<tr>"+"".join(cells)+"</tr>")
            parts.append("<table>"+("<thead>"+"".join(headers)+"</thead>" if headers else "")+"<tbody>"+"".join(body)+"</tbody></table>")
        content = "\n".join(parts)
        anchors = [a for _,a in lines[pos:cursor]]
        assert anchors
        aid = uid(url+"#"+label)
        article = dict(id=aid, ley_id=law["id"], identificador=label, orden=len(articles)+1,
                       tipo_articulo=typ, contenido=content, titulo_nombre=acronym)
        articles.append(article)
        pages = sorted({a["page"] for a in anchors})
        maps[aid] = dict(sourceId=source_id, label=label, type=typ, contentSha256=sha(content.encode()),
                         pageNumbers=pages, anchors=anchors)
        audit.append(dict(nota=note, id=aid, apartado=label, paginas=pages, celdas=cell_count, lineas=len(anchors)))
    assert cursor == len(lines)
    batch.append(dict(ley=law,articulos=articles))


data = (cache/"dof.pdf").read_bytes()
assert sha(data) == digest
pdf = pymupdf.open(stream=data,filetype="pdf")
prepare("cfe",5807078,"CFE-0001-CAAAT-0217-2026",
        "Convocatoria de contratación CFE · CFE-0001-CAAAT-0217-2026 · Plantas de tratamiento de agua por ultrafiltración en Emilio Portes Gil y Villa de Reyes",
        "convocatoria",["Contratación de CFE","Ultrafiltración","Centrales termoeléctricas"],
        "9a2893ed4b3163b8d8127525150f1dbd685132b7996cea92192ee968f48944e5",
        [(337,4,51)],[(0,9,"Convocatoria · CFE-0001-CAAAT-0217-2026","convocatoria")])
prepare("aviso",5806910,"PROY-NOM-263-SE-2026",None,"aviso",["Consulta pública","Proyecto de NOM","Calentadores de agua","Gas LP","Gas natural"],
        "dd8bb8eab49f26e04510cd758cdc577f2a08ad691716cf93fd0d225b4f6b5e5f",
        [(45,44,53),(46,3,52)],[(0,4,"Aviso de consulta pública y fundamento","apartado"),
        (4,7,"Plazo, recepción de comentarios y acceso al proyecto","apartado"),
        (7,8,"Ficha del proyecto · Objeto, campo de aplicación y concordancia","apartado"),(8,10,"Firma","apartado")])
source = dict(id=source_id,title="DOF · 8 de diciembre de 2026",instrumentIds=[g["ley"]["id"] for g in batch],
              sha256=digest,transport="remote-pdf",originalUrl=remote,pdfUrl="/api/reader/"+source_id,
              pageCount=len(pdf),pages=[dict(number=p.number+1,width=p.rect.width,height=p.rect.height) for p in pdf])
for name,obj in [("carga",batch),("map",dict(sources={source_id:source},articles=maps)),("cotejo",audit)]:
    (root/(name+".json")).write_bytes((json.dumps(obj,ensure_ascii=False,indent=2)+"\n").encode())


def literal(value):
    if value is None:return "NULL"
    if isinstance(value,list):return "ARRAY["+ ",".join(map(literal,value))+"]"
    return "'"+str(value).replace("'","''")+"'"


def insert(table,row):
    return "INSERT INTO public."+table+" ("+",".join(row)+") VALUES ("+",".join(map(literal,row.values()))+");"


sql=["BEGIN;"]
for group in batch:
    sql.append(insert("leyes",group["ley"]))
    sql.extend(insert("articulos",a) for a in group["articulos"])
(root/"aplicar.sql").write_bytes(("\n".join(sql+["COMMIT;"])+"\n").encode())
