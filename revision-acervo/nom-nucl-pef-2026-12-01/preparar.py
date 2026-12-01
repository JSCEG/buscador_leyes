"""Genera el cotejo con los archivos oficiales nom.html, nom.pdf, shcp.pdf y pef0.pdf de la carpeta indicada."""
import hashlib
import html
import json
import re
import sys
import uuid
from collections import defaultdict
from pathlib import Path

import pymupdf
from bs4 import BeautifulSoup, NavigableString

root = Path(__file__).resolve().parent
cache = Path(sys.argv[1])
assets = root.parents[1] / "public/reader-sources/nom-001-nucl-2026"
batch, sources, mappings, audit = [], {}, {}, []


def sha(data):
    return hashlib.sha256(data).hexdigest()


def uid(text):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, text))


def issue(filename, source_url, date, title, name, note, siglas, kind, topics):
    data = (cache / filename).read_bytes()
    pdf = pymupdf.open(stream=data, filetype="pdf")
    url = f"https://sidof.segob.gob.mx/notas/{note}"
    law = dict(id=uid(url), titulo=name, siglas=siglas, tipo=kind, fecha_publicacion=date,
               vigente=None, url_original=url, temas_clave=topics)
    entry = dict(ley=law, articulos=[])
    batch.append(entry)
    sid = f"{siglas.lower()}-{sha(data)[:12]}"
    sources[sid] = dict(id=sid, title=title, instrumentIds=[law["id"]], sha256=sha(data),
                        transport="remote-pdf", originalUrl=source_url, pdfUrl="/api/reader/"+sid,
                        pageCount=len(pdf), pages=[dict(number=p.number+1,width=p.rect.width,height=p.rect.height) for p in pdf])
    return pdf, entry, sid


def add(entry, sid, label, typ, text, anchors, title):
    law = entry["ley"]
    aid = uid(law["url_original"]+"#"+label)
    assert aid not in mappings and anchors and text.strip()
    entry["articulos"].append(dict(id=aid, ley_id=law["id"], identificador=label, tipo_articulo=typ,
                                  contenido=text, orden=len(entry["articulos"])+1, titulo_nombre=title))
    pages = sorted({a["page"] for a in anchors})
    mappings[aid] = dict(sourceId=sid, label=label, type=typ, pageNumbers=pages,
                         contentSha256=sha(text.encode()), anchors=anchors)
    audit.append(dict(instrumento=law["siglas"], fragmento=label, id=aid, paginas=pages, anclas=len(anchors)))


def lines(page):
    return [(line["bbox"], "".join(s["text"] for s in line["spans"]).strip())
            for block in page.get_text("dict")["blocks"] for line in block.get("lines", [])]


def compact(text):
    return "".join(text.split()).translate(str.maketrans({"\uf067":"γ","“":'"',"”":'"',"–":"-"}))


def prepare_nom():
    soup = BeautifulSoup((cache/"nom.html").read_bytes().decode(), "html.parser")
    nodes = [n for n in soup.body.find_all(["div","table","h1","h2"]) if not n.find_parent("table")
             and (n.name=="table" or n.get("class") and not n.find(["div","table","h1","h2"]))]
    clean = lambda n: " ".join(n.get_text().split())
    pdf, entry, sid = issue("nom.pdf", "https://sidof.segob.gob.mx/notas/getNewsletter/30-11-2026/Matutina/331225",
                            "2026-11-30", "DOF · 30 de noviembre de 2026 · NOM-001-NUCL-2026", clean(nodes[0]),
                            5805844, "NOM-001-NUCL-2026", "nom", ["Seguridad nuclear", "Protección radiológica", "CNSNS"])
    # Primer nodo SIDOF y primera línea del PDF de cada fragmento. Se excluyen las cabeceras del diario.
    boundaries = [
        (0,17,4,"Preámbulo"),(4,17,20,"Considerandos"),(14,18,10,"Prefacio"),(52,19,3,"Índice"),
        (63,19,23,"0. Introducción"),(68,19,43,"1. Objetivo y campo de aplicación"),
        (69,19,44,"1.1 Objetivo"),(71,19,47,"1.2 Campo de aplicación"),(73,19,50,"2. Objetivo legítimo de interés público"),
        (75,19,53,"3. Definiciones y abreviaturas"),(77,19,57,"3.1 Dosis Absorbida"),(81,20,3,"3.2 Factor de Calidad"),
        (82,20,5,"3.3 Equivalente de Dosis"),(89,20,20,"3.4 Factor de Ponderación del Tejido"),
        (91,20,25,"3.5 Equivalente de Dosis Efectivo"),(94,20,31,"3.6 Efectos Estocásticos"),
        (95,20,34,"3.7 Efectos No Estocásticos"),(96,20,36,"4. Factores para el cálculo"),
        (97,20,37,"4.1 Factor de Calidad"),(99,20,40,"Tabla 1. Factores de Calidad Q"),
        (101,21,3,"Tabla 2. Factor de Calidad Q para neutrones"),(106,21,49,"4.2 Cálculo del Equivalente de Dosis Efectivo"),
        (108,21,52,"Tabla 3. Factores de Ponderación del Tejido"),(113,22,3,"5. Procedimiento de evaluación de la conformidad"),
        (114,22,4,"Numeral 5.1"),(115,22,5,"Numeral 5.1.1"),(116,22,6,"Numeral 5.1.1.1"),(117,22,9,"Numeral 5.1.1.2"),
        (118,22,11,"6. Verificación"),(120,22,17,"7. Concordancia con normas internacionales"),
        (123,22,22,"8. Bibliografía"),(126,22,27,"Transitorio primero"),(128,22,30,"Transitorio segundo"),
        (129,22,34,"Firma"),(130,22,37,"Fin")]
    # Las dos publicaciones contienen las mismas seis imágenes de fórmulas y símbolos en el mismo orden.
    imgs = [im for n in nodes for im in n.find_all("img")]
    graphics = [(pg,im) for pg in (19,20) for im in pdf[pg-1].get_image_info(xrefs=True)]
    assert len(imgs)==len(graphics)==6
    assets.mkdir(parents=True, exist_ok=True)
    for j,(tag,(pg,im)) in enumerate(zip(imgs,graphics),1):
        box = pymupdf.Rect(im["bbox"])
        file = f"formula-{j}.png"
        pymupdf.Pixmap(pdf,im["xref"]).save(str(assets/file))
        tag.attrs = dict(src="/reader-sources/nom-001-nucl-2026/"+file, width=str(round(box.width)),
                         alt=["Ecuación 1 de dosis absorbida","Diferencial de energía media","Diferencial de masa",
                              "Ecuación 2 de equivalente de dosis","Ecuación 3 de ponderación","Ecuación 4 de dosis efectiva"][j-1])
    for span in soup.find_all("span"):
        style=span.get("style","")
        if "font-family:Symbol;" in style:
            assert span.get_text()=="g"
            span.string="γ"
        for position,tag in [("super","sup"),("sub","sub")]:
            if "vertical-align:"+position+";" in style:
                span.name=tag
                span.attrs={}
                break
        else:
            span.unwrap()
    # El HTML plano pierde el exponente en la conversión del gray; preservarlo como potencia.
    for st in list(nodes[80].strings):
        if st.strip()=="-2":
            sup=soup.new_tag("sup");st.wrap(sup)

    def inline(n):
        if isinstance(n,NavigableString): return html.escape(str(n))
        if n.name=="img": return str(n)
        inner="".join(inline(c) for c in n.children)
        if n.name in ("sup","sub"):return f"<{n.name}>{inner}</{n.name}>"
        return inner

    for (i,pg,k,label),(end,last,stop,_) in zip(boundaries,boundaries[1:]):
        parts,anchors,words=[],[],[]
        for num in range(pg,last+1):
            for box,t in lines(pdf[num-1])[k if num==pg else 3:stop if num==last else None]:
                if t:words.append(t);anchors.append(dict(page=num,bbox=list(box)))
        for j in range(i,end):
            node=nodes[j]
            if node.find("img"):
                for im in node.find_all("img"):
                    n,info=graphics[int(re.search(r"formula-(\d+)",im["src"])[1])-1]
                    anchors.append(dict(page=n,bbox=list(info["bbox"]),kind="graphic"))
            if j in (100,102,109):
                trs=node.find_all("tr")+(nodes[104].find_all("tr") if j==102 else [])
                def render(tr,tag):
                    return "<tr>"+"".join(f"<{tag}>"+inline(c).strip()+f"</{tag}>" for c in tr.find_all("td"))+"</tr>"
                parts.append("<table><thead>"+render(trs[0],"th")+"</thead><tbody>"+
                             "".join(render(tr,"td") for tr in trs[1:])+"</tbody></table>")
            elif j!=104 and (clean(node) or node.find("img")):
                parts.append("<p>"+inline(node).strip()+"</p>")
        content="\n".join(parts)
        expected=compact(BeautifulSoup(content,"html.parser").get_text())
        observed=compact("".join(words))
        assert expected==observed,(label,expected,observed)
        typ="transitorio" if i in (126,128) else "preambulo" if i==0 else "ordinario"
        add(entry,sid,label,typ,content,anchors,label)
    pdf.close()


def prepare_pef():
    pdf,entry,sid=issue("shcp.pdf","https://www.finanzaspublicas.hacienda.gob.mx/work/models/Finanzas_Publicas/docs/paquete_economico/pef/dpef_2027.pdf",
                        "2026-11-27","PEF 2027 · Publicación del DOF reproducida por Hacienda",
                        "Presupuesto de Egresos de la Federación para el Ejercicio Fiscal 2027 · Anexo 1. Gasto neto total",
                        5805517,"PEF-2027","decreto",["Presupuesto de Egresos","Ramo 18 Energía","PEMEX","CFE"])
    bounds=[(33,69,"Ramos autónomos"),(33,298,"Ramo 40"),(33,327,"Ramo 32"),(33,357,"Ramos administrativos"),
            (34,123,"Ramos generales"),(34,329,"Entidades sujetas a control presupuestario directo"),
            (34,388,"Empresas públicas del Estado"),(34,506,"Neteo y gasto neto total"),(34,544,"Notas del Anexo 1")]
    with pymupdf.open(cache/"pef0.pdf") as diario:
        blocks=defaultdict(list)
        for pg in (33,34):
            assert pdf[pg-1].get_text()==diario[pg+2].get_text()
            for box,t in lines(pdf[pg-1]):
                y=round(box[3])
                if t and y>46:
                    b=max(i for i,(n,start,_) in enumerate(bounds) if (pg,y)>=(n,start))
                    blocks[b].append((pg,y,box,t))
        for i,(_,__,title) in enumerate(bounds):
            anchors=[];rows=defaultdict(list);parts=[]
            for pg,y,box,t in blocks[i]:
                anchors.append(dict(page=pg,bbox=list(box)))
                if pg==33 and y==69:
                    parts.append("<p>"+html.escape(t)+"</p>");continue
                if pg==34:
                    for mid in [103,187,269,309,511]:
                        if abs(y-mid)<=5:y=mid;break
                rows[(pg,y)].append((box[0],t))
            if i==8:
                notes=[]
                for cells in rows.values():
                    t=" ".join(v for _,v in cells)
                    if re.match(r"\d+_/",t):notes.append(t)
                    else:notes[-1]+=" "+t
                assert len(notes)==8
                parts.extend("<p>"+html.escape(n)+"</p>" for n in notes)
            else:
                trs=[]
                for cells in rows.values():
                    columns=["","",""]
                    for x,t in cells:
                        col=2 if x>450 else 0 if 180<x<199 else 1
                        columns[col]=(columns[col]+" "+t).strip()
                    if columns[0]:
                        row="<td>"+html.escape(columns[0])+"</td><th scope=\"row\">"+html.escape(columns[1])+"</th>"
                    else:row='<th scope="row" colspan="2">'+html.escape(columns[1])+"</th>"
                    trs.append("<tr>"+row+"<td>"+html.escape(columns[2])+"</td></tr>")
                parts.append("<table><tbody>"+"".join(trs)+"</tbody></table>")
            add(entry,sid,"Anexo 1 · "+title,"anexo","\n".join(parts),anchors,"Anexo 1. Gasto neto total (pesos)")
    pdf.close()


prepare_nom()
prepare_pef()
for filename,data in [("carga",batch),("map",dict(sources=sources,articles=mappings)),("cotejo",audit)]:
    (root/(filename+".json")).write_bytes((json.dumps(data,ensure_ascii=False,indent=2)+"\n").encode())
