# Lineamientos de proyectos de obra y servicios de PEMEX

La [nota 5807982](https://sidof.segob.gob.mx/notas/5807982) corresponde a las páginas 250 a 269 de la [edición matutina del DOF del 17 de diciembre de 2026](https://sidof.segob.gob.mx/notas/getNewsletter/17-12-2026/Matutina/331568). El lector usa esa edición directamente. La fecha de publicación en el DOF se registra por separado de la vigencia, que queda sin determinar. Las disposiciones transitorias originales y la de la modificación se conservan por separado.

Los 130 fragmentos conservan las seis secciones y la numeración romana y decimal. Un encabezado que introduce inmediatamente una subdivisión se incluye en el primer fragmento de esa subdivisión. Los incisos y las enumeraciones internas se mantienen en el numeral correspondiente.

El generador contrasta los párrafos y las 96 celdas con el texto del PDF tras normalizar espacios y comillas. Comprueba también la columna de cada celda. Los encabezados de I.2 se repiten en las páginas 251 y 252 del PDF y se resaltan en cada una. En el HTML el glosario forma una sola tabla con 41 definiciones. I.5 contiene las cinco filas de responsabilidades.

Para reproducir el cotejo, ejecutar `python preparar.py DIRECTORIO_CACHE` con PyMuPDF, BeautifulSoup y requests. Se validan las huellas del PDF y de la nota. La generación de archivos no modifica Supabase ni publica el manifiesto. La transacción `aplicar.sql` rechaza una segunda carga por siglas o URL.
