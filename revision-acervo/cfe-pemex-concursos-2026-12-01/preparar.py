"""Reproduce el lote con el PDF del diario 331253 y las notas SIDOF {codNota}.html."""
from pathlib import Path
import hashlib
import html
import json
import re
import sys
import uuid

from bs4 import BeautifulSoup
import pymupdf

ROOT = Path(__file__).resolve().parent
pdf_path, html_dir = map(Path,sys.argv[1:])
PDF = "https://sidof.segob.gob.mx/notas/getNewsletter/01-12-2026/Matutina/331253"
SHA = "6c965f06af473aa41fcd3ece0962c76c2c832ef8b8510c965aa4bad39bd5fc85"
SOURCE = "dof-matutina-20261201-" + SHA[:12]
ORIGINAL = "f8611348-77a2-5c54-a802-2ae860e7694f"
CABLES = "CFE-0001-CAAAA-0014-2026"
# nota, registro del DOF, páginas físicas, folio, objeto breve
SPECS = [
    (5806203,582928,263,263,"CFE-0200-CASAN-0004-2026","Transporte de personal para las zonas de transmisión Tuxtla y Malpaso"),
    (5806239,582977,264,264,"CFE-0100-CASAT-0008-2026","Maniobras de carga y descarga en almacenes Sureste"),
    (5806285,582950,265,265,"CFE-0700-CAAAT-0031-2026","Regulador automático de tensión de la unidad 5 de la CT General Francisco Villa"),
    (5806288,582955,265,265,"CFE-0001-CASAN-0050-2026","Limpieza de instalaciones y zonas de transmisión del Sureste"),
    (5806201,582974,266,266,"CFE-0001-CASAT-0083-2026","Reparación de transformador de potencia de subestación móvil de 45 MVA"),
    (5806264,582940,266,266,"CFE-0001-CASAT-0084-2026","Mantenimiento correctivo de palas de aerogenerador de la Central Eólica La Venta"),
    (5806261,582956,267,267,"CFE-0001-CAAAT-0207-2026","Refacciones y servicios para compresores de aire de la central General Manuel Álvarez Moreno"),
    (5806195,582973,267,267,"CFE-0001-CAAAT-0208-2026","Sistema de medición de recepción de combustible diésel"),
    (5806190,583097,268,268,"CFE-0001-CAAAT-0214-2026","Adquisición de unidades generadoras móviles"),
    (5806231,582947,268,268,CABLES,"Cables de potencia de las unidades 1 y 3 de Chicoasén"),
    (5806231,582947,268,268,"CFE-0001-CAAAT-0126-2026","Generador de hipoclorito de sodio para las unidades 5 y 6 de la CT Presidente Adolfo López Mateos"),
    (5806258,582990,269,269,"CFE-0001-CAAAT-0042-2026","Sistema de control del precipitador electrostático de las unidades 1 y 2 de la CT Plutarco Elías Calles"),
    (5806199,582957,269,269,"CFE-0001-CAAAT-0100-2026","Refacciones para bombas de circulación principal de la central General Manuel Álvarez Moreno"),
    (5806273,583095,270,270,"CFE-0600-CASAT-0015-2026","Rehabilitación del rotor de alta presión de la turbina de vapor de la unidad 2 de Hermosillo"),
    (5806248,583059,270,271,"DPI-CAT-B-GCTEL-3-107615-338-26-1","Catalizadores K, X-12 y A"),
    (5806263,583066,272,273,"DTE-CAT-B-GCTEL-4-107446-352-26-1","Intercambiadores de calor de la planta fraccionadora"),
]


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def uid(s):
    return str(uuid.uuid5(uuid.NAMESPACE_URL,s))


def text(node):
    return " ".join(node.get_text().split())


def compact(s):
    return "".join(s.split()).replace("·","•")


def official_lines(doc, first, last, reg):
    lines = []
    for pg in range(first,last+1):
        page = doc[pg-1]
        raw = [l for b in page.get_text("dict")["blocks"] for l in b.get("lines",[])]
        for line in raw[3:]:  # Fecha, cabecera del diario y folio de página.
            token = compact("".join(s["text"] for s in line["spans"]))
            if token == f"(R.-{reg})":
                lines.append((token,dict(page=pg,bbox=list(pymupdf.Rect(line["bbox"])*page.rotation_matrix))))
                return lines
            if re.fullmatch(r"\(R\.-\d+\)",token):
                lines.clear()
            elif token:
                lines.append((token,dict(page=pg,bbox=list(pymupdf.Rect(line["bbox"])*page.rotation_matrix))))
    raise ValueError(reg)


def render(node):
    if node.name != "table":
        return "<p>"+html.escape(text(node))+"</p>",[text(node)]
    heads,body,values=[],[],[]
    for i,row in enumerate(node.find_all("tr")):
        cells=row.find_all(["td","th"])
        is_head=(len(cells)==1 and i<2 and cells[0].has_attr("colspan")) or (i==0 and text(cells[0]).lower() in ("evento","actividad"))
        out=[]
        for j,cell in enumerate(cells):
            value=text(cell)
            tag="th" if is_head or j==0 else "td"
            attrs=' scope="row"' if not is_head and j==0 else ""
            for attr in ("rowspan","colspan"):
                if cell.has_attr(attr):
                    attrs+=f' {attr}="{int(cell[attr])}"'
            out.append(f"<{tag}{attrs}>{html.escape(value)}</{tag}>")
            values.append(value)
        (heads if is_head else body).append("<tr>"+"".join(out)+"</tr>")
    heading="<thead>"+"".join(heads)+"</thead>" if heads else ""
    return "<table>"+heading+"<tbody>"+"".join(body)+"</tbody></table>",values


def lit(v):
    if isinstance(v,list):
        return "ARRAY["+ ",".join(map(lit,v))+"]"
    return "'"+str(v).replace("'","''")+"'"

def insert(table,row):
    return f"INSERT INTO public.{table} ("+",".join(row)+") VALUES ("+",".join(map(lit,row.values()))+");"


assert sha(pdf_path.read_bytes())==SHA
batch,maps,audit=[],{},[]
sql=["BEGIN;"]
with pymupdf.open(pdf_path) as doc:
    for note,reg,first,last,folio,title in SPECS:
        raw=(html_dir/f"{note}.html").read_bytes()
        soup=BeautifulSoup(raw.decode(),"html.parser")
        nodes=[n for n in soup.body.find_all(["p","table"]) if not n.find_parent("table")
               and (n.name=="table" or not n.find(["p","table"])) and n.get_text(strip=True)]
        lines=official_lines(doc,first,last,reg)
        parts,anchors=[],[]
        pos=cell_count=0
        for node in nodes:
            part,values=render(node)
            # El aviso múltiple comparte encabezado y firma. Cada ficha resalta sólo su propio fallo.
            include=not (note==5806231 and "CFE-" in text(node) and folio not in text(node))
            if include:
                parts.append(part)
            if node.name=="table":
                cell_count+=len(values)
            for value in values:
                wanted=compact(value)
                found=""
                while len(found)<len(wanted) and pos<len(lines):
                    token,anchor=lines[pos]
                    pos+=1
                    found+=token
                    if include:
                        anchors.append(anchor)
                assert found==wanted,(folio,pos,wanted[:180],found[:180])
        assert pos==len(lines) and anchors
        content="\n".join(parts)
        assert folio in content and f"(R.- {reg})" in content
        url=f"https://sidof.segob.gob.mx/notas/{note}"
        agency="CFE" if folio.startswith("CFE") else "PEMEX"
        award=reg in (582947,582990,582957)
        assert bool(cell_count)!=award
        label="Fallo" if award else "Convocatoria"
        law_id=ORIGINAL if folio==CABLES else uid(url+"#"+folio)
        law=dict(id=law_id,siglas=folio,titulo=f"{label} de contratación {agency} · {folio} · {title}",
                 tipo="aviso" if award else "convocatoria",fecha_publicacion="2026-12-01",url_original=url,
                 temas_clave=["Contratación de "+agency,title])
        typ="fallo" if award else "convocatoria"
        if folio==CABLES:
            typ="complementario"
            content=(f'<p data-publicacion="resultados">Aviso múltiple de adjudicación publicado el <time datetime="2026-12-01">1 de diciembre de 2026</time> en el <a href="{PDF}#page=268">Diario Oficial de la Federación</a>.</p>\n'+content)
            sql.append("DO $$ BEGIN PERFORM 1 FROM public.leyes WHERE id="+lit(ORIGINAL)+" AND siglas="+lit(CABLES)+" FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Convocatoria de origen ausente'; END IF; END $$;")
        else:
            sql.append(insert("leyes",law))
        aid=uid(url+"#"+folio+"/"+label.lower())
        article=dict(id=aid,ley_id=law_id,orden=2 if folio==CABLES else 1,identificador=label+" · "+folio,
                     contenido=content,tipo_articulo=typ,titulo_nombre=folio,capitulo_nombre=title)
        sql.append(insert("articulos",article))
        batch.append(dict(ley=law if folio!=CABLES else None,ley_id=law_id,articulos=[article]))
        maps[aid]=dict(sourceId=SOURCE,label=article["identificador"],type=typ,pageNumbers=sorted({a["page"] for a in anchors}),
                       anchors=anchors,contentSha256=sha(content.encode()))
        audit.append(dict(folio=folio,nota=note,registro=reg,fuente=url,sha256Html=sha(raw),paginas=maps[aid]["pageNumbers"],
                          celdas=cell_count,anclas=len(anchors),id=aid,ley_id=law_id))
assert len(maps)==len(batch)==16 and sum(a["celdas"]>0 for a in audit)==12
for name,obj in [("carga",batch),("map",dict(articles=maps)),("cotejo",dict(pdf=PDF,sha256=SHA,avisos=audit))]:
    (ROOT/(name+".json")).write_bytes((json.dumps(obj,ensure_ascii=False,indent=2)+"\n").encode())
(ROOT/"aplicar.sql").write_bytes(("\n".join(sql+["COMMIT;"])+"\n").encode())
