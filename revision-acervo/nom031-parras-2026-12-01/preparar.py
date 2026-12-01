"""Reproduce la carga con dof.pdf (diario 331253), nom.html (5806115) y parras.html (5806136)."""
import hashlib
import json
import re
import sys
import unicodedata
import uuid
from collections import Counter
from pathlib import Path

import pymupdf
from bs4 import BeautifulSoup, Tag

root = Path(__file__).resolve().parent
cache = Path(sys.argv[1])
remote = "https://sidof.segob.gob.mx/notas/getNewsletter/01-12-2026/Matutina/331253"
digest = "6c965f06af473aa41fcd3ece0962c76c2c832ef8b8510c965aa4bad39bd5fc85"
source_id = "dof-matutina-20261201-" + digest[:12]
batch, maps, audit = [], {}, []


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def uid(name):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, name))


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s.lower()) if c.isalnum())


def txt(tag):
    return " ".join(tag.get_text().split())


def read_html(name, expected):
    data = (cache / (name + ".html")).read_bytes()
    assert sha(data) == expected
    soup = BeautifulSoup(data.decode(), "html.parser")
    nodes = []
    def visit(tag):
        if not isinstance(tag, Tag):
            return
        if tag.name == "table" or (tag.name in ("h1", "h2", "p", "div")
                and not tag.find(["h1", "h2", "p", "div", "table"])):
            if txt(tag):
                nodes.append(tag)
        else:
            for child in tag.children:
                visit(child)
    visit(soup.body)
    for tag in list(soup.body.find_all(True)):
        if tag.name == "span":
            style = tag.get("style", "")
            if "vertical-align:super" in style:
                tag.name = "sup"
            elif "vertical-align:sub" in style:
                tag.name = "sub"
            else:
                tag.unwrap()
                continue
        if tag.name in ("a","font"):
            tag.unwrap()
            continue
        tag.attrs = {k:v for k,v in tag.attrs.items() if k in ("colspan","rowspan")}
    return soup, nodes


def split_table(soup, rows, head=0):
    table = soup.new_tag("table")
    for name, group in (("thead",rows[:head]),("tbody",rows[head:])):
        if group:
            section = soup.new_tag(name)
            for row in group:
                if name == "thead":
                    for cell in row.find_all("td"):
                        cell.name = "th"
                section.append(row.extract())
            table.append(section)
    return table


def nom_sections(soup, nodes):
    groups = []
    marks = {0:"Preámbulo",4:"Considerandos",14:"Prefacio",58:"Índice",
             146:"Transitorio primero",148:"Transitorio segundo",149:"Firma"}
    for i in range(74,146):
        match = re.match(r"(\d+(?:\.\d+)*)(\.?)\s+(.+)",txt(nodes[i]))
        if match:
            num, dot, rest = match.groups()
            marks[i] = txt(nodes[i]) if dot or i in (81,83,86,118,120) else "Numeral " + num
    marks[150] = "Apéndice A (Normativo)"
    # La primera celda de 7.1 atraviesa encabezados y datos: conserva un único grupo de filas.
    for row_index,row in enumerate(nodes[133].find_all("tr")):
        cells = row.find_all("td",recursive=False)
        if row_index < 2 or any(txt(c).startswith("DISPOSICIÓN") for c in cells):
            for cell in cells:
                cell.name = "th"
        elif len(cells) == 2 and [txt(c) for c in cells] == ["SÍ","NO"]:
            for cell in cells:
                cell.name = "th"
    for start,end in zip(sorted(marks),sorted(marks)[1:]):
        label = marks[start]
        typ = "transitorio" if start in (146,148) else "preambulo" if start == 0 else "ordinario"
        groups.append((label,typ,nodes[start:end],txt(nodes[start])))
    for start,letter in ((150,"A"),(156,"B"),(162,"C")):
        base = f"Apéndice {letter}"
        groups.append((base+" (Normativo)","anexo",nodes[start:start+4],txt(nodes[start])))
        rows = nodes[start+4].find_all("tr")
        starts = [j for j,r in enumerate(rows) if re.fullmatch(r"Tema\s+\d+",txt(r.find("td")))]
        assert starts[0] == 0
        for j,end in zip(starts,starts[1:]+[len(rows)]):
            cells = rows[j].find_all("td")
            marker = txt(cells[0])
            label = f"{base} · {marker} · {txt(cells[1])}"
            groups.append((label,"anexo",[split_table(soup,rows[j:end],2)],marker))
        groups.append((base+" · Prácticas","anexo",[split_table(soup,nodes[start+5].find_all("tr"),2)],"PRÁCTICAS"))
    return groups


def court_sections(soup,nodes):
    sections = {0:"Ficha y problemas jurídicos",12:"Índice temático",15:"Identificación y presentación de la sentencia"}
    for i in (26,48,50,53,59,70,74,98,120,133,169,173,182,201,206):
        sections[i] = txt(nodes[i])
    sections.update({208:"Resolutivo PRIMERO",209:"Resolutivo SEGUNDO",210:"Resolutivo TERCERO",
                     211:"Notificaciones, votación y firmas",217:"Certificación de la sentencia",
                     218:"Voto concurrente de la ministra Lenia Batres Guadarrama",
                     233:"Certificación del voto concurrente",235:"Notas al pie de la sentencia"})
    # La segunda porción del índice continúa las filas de la primera tabla en el HTML oficial.
    for i,n in enumerate(nodes):
        if n.name == "table":
            rs=n.find_all("tr")
            if i == 13:
                rs += nodes[14].find_all("tr")
            if not rs:continue
            heads = 1 if i in (13,56,89,95,171) else 0
            nodes[i] = split_table(soup,rs,heads)
    return [(label,"apartado",nodes[i:j],txt(nodes[i])) for (i,label),j in
            zip(sections.items(),list(sections)[1:]+[len(nodes)])]


def prepare(name,note,siglas,kind,topics,pages,expected):
    soup,nodes=read_html(name,expected)
    title=txt(nodes[0])
    cells=lambda el:[(txt(c),c.get("colspan"),c.get("rowspan")) for c in el.find_all(["td","th"])]
    original_cells=cells(soup.body)
    original_text=norm(soup.body.get_text())
    groups=nom_sections(soup,nodes) if name=="nom" else court_sections(soup,nodes)
    notes=[]; lines=[]; footnums=[]; stream=""
    for pg in pages:
        for block in pdf[pg-1].get_text("dict")["blocks"]:
            for line in block.get("lines",[]):
                if line["bbox"][1]<50:continue
                spans=[s for s in line["spans"] if s["text"].strip()]
                raw="".join(s["text"] for s in spans)
                token=norm(raw)
                if not token:continue
                anchor=dict(page=pg,bbox=line["bbox"])
                if name=="parras" and max(round(s["size"]) for s in spans)<=7 and pg>=103:
                    notes.append(anchor)
                    if round(spans[0]["size"])==6 and spans[0]["text"].strip().isdigit():
                        footnums.append(int(spans[0]["text"]))
                    continue
                lines.append((len(stream),anchor,token))
                stream+=token
    if notes: assert footnums==list(range(1,67)),footnums
    url=f"https://sidof.segob.gob.mx/notas/{note}"
    law=dict(id=uid(url),titulo=title,siglas=siglas,tipo=kind,fecha_publicacion="2026-12-01",vigente=None,url_original=url,temas_clave=topics)
    regular = groups[:-1] if notes else groups
    idx=[]
    for label,typ,ns,marker in regular:
        marker=norm(marker)
        start=idx[-1]+1 if idx else 0
        if name=="nom" and (re.fullmatch(r"tema\d+",marker) or marker=="practicas"):
            j=next((k for k in range(start,len(lines)) if lines[k][2]==marker),None)
        else:
            if label == "0. Introducción": start=next(k for k,(_,a,_) in enumerate(lines) if a["page"]==30)
            j=next((k for length in (90,65,40,25) for k in range(start,len(lines)) if stream.startswith(marker[:length],lines[k][0])),None)
        assert j is not None,(label,marker[:80])
        idx.append(j)
    articles=[];allcontent=[]
    for i,(label,typ,ns,marker) in enumerate(groups):
        content="\n".join(str(n) for n in ns if txt(n)).replace("\r","")
        allcontent.append(content)
        if i==len(regular):
            anchors=notes
        else:
            segment=lines[idx[i]:(idx+[len(lines)])[i+1]]
            anchors=[a for _,a,_ in segment]
            body=norm(BeautifulSoup(content,"html.parser").get_text())
            seen="".join(t for _,_,t in segment)
            if name=="nom":
                assert Counter(body)==Counter(seen),(label,Counter(body)-Counter(seen),Counter(seen)-Counter(body))
            if label.startswith(("Resolutivo","Voto concurrente")):
                assert seen==body,label
        aid=uid(url+"#"+label)
        article=dict(id=aid,ley_id=law["id"],orden=i+1,identificador=label,tipo_articulo=typ,contenido=content,titulo_nombre=siglas)
        articles.append(article)
        mapped=sorted({a["page"] for a in anchors})
        maps[aid]=dict(sourceId=source_id,label=label,type=typ,pageNumbers=mapped,contentSha256=sha(content.encode()),anchors=anchors)
        audit.append(dict(instrumento=siglas,id=aid,fragmento=label,paginas=mapped,anclas=len(anchors)))
    rendered=BeautifulSoup("".join(allcontent),"html.parser")
    assert original_cells==cells(rendered)
    assert original_text==norm(rendered.get_text())
    batch.append(dict(ley=law,articulos=articles))
    print(siglas,len(articles),len(original_cells),flush=True)


data=(cache/"dof.pdf").read_bytes()
assert sha(data)==digest
pdf=pymupdf.open(stream=data,filetype="pdf")
prepare("nom",5806115,"NOM-031-NUCL-2026","nom",["Protección radiológica","Capacitación","CNSNS"],range(27,58),"a7ea77bd81a5474d4f0b1461fbb194b676acab149b686406fbe1e4d05f0404ed")
prepare("parras",5806136,"SCJN-CC-111-2026","sentencia",["Parras, Coahuila","SCJN","Electricidad","Hidrocarburos","Competencia federal"],range(101,127),"32d99d574573c45d9b2f521ab8b6f54b13fd772ffb647be424d3cdcb56ed3fd7")
source=dict(id=source_id,title="DOF · 1 de diciembre de 2026",instrumentIds=[g["ley"]["id"] for g in batch],
            sha256=digest,transport="remote-pdf",pdfUrl="/api/reader/"+source_id,originalUrl=remote,
            pageCount=len(pdf),pages=[dict(number=p.number+1,width=p.rect.width,height=p.rect.height) for p in pdf])
for name,obj in [("carga",batch),("map",dict(sources={source_id:source},articles=maps)),("cotejo",audit)]:
    (root/(name+".json")).write_bytes((json.dumps(obj,ensure_ascii=False,indent=1)+"\n").encode())

def literal(value):
    if value is None:return "NULL"
    if isinstance(value,list):return "ARRAY["+ ",".join(map(literal,value))+"]"
    return "'"+str(value).replace("'","''")+"'"

def insert(table,row):
    return "INSERT INTO public."+table+" ("+",".join(row)+") VALUES ("+",".join(map(literal,row.values()))+");"

sql=["BEGIN;"]
for group in batch:
    sql.append(insert("leyes",group["ley"]))
    sql.extend(insert("articulos",row) for row in group["articulos"])
(root/"aplicar.sql").write_bytes(("\n".join(sql+["COMMIT;"])+"\n").encode())



