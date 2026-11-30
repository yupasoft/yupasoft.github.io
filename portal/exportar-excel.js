/* =====================================================================
   YUPASOFT · Exportar a Excel (reutilizable por todas las herramientas)

   Uso en cualquier página de Yupasoft:
     <script src="https://yupasoft.github.io/portal/exportar-excel.js"></script>
     YupaExcel.descargar({
       archivo: 'Yupasoft_Mi-tienda_2026-11-08',          // sin .xlsx
       hojas: [{
         nombre: 'Ventas',                                  // máx. 31 letras
         titulo: 'Ventas del mes',                          // franja superior, debajo del logo
         columnas: [
           { clave: 'fecha',  titulo: 'Fecha',   tipo: 'fechahora' },
           { clave: 'codigo', titulo: 'Código',  tipo: 'texto' },     // texto: Excel NO lo convierte en fecha
           { clave: 'cant',   titulo: 'Cant.',   tipo: 'entero' },
           { clave: 'total',  titulo: 'Total',   tipo: 'moneda' },
           { clave: 'margen', titulo: 'Margen',  tipo: 'porcentaje' }  // valor como fracción: 0.25 = 25 %
         ],
         filas: [ { fecha: '2026-11-08T15:30:00Z', codigo: '0012', cant: 3, total: 45.5, margen: 0.25 } ]
       }]
     });
   Tipos: texto, entero, decimal, moneda (S/), porcentaje, fecha (AAAA-MM-DD), fechahora (ISO, se muestra en hora de Lima).
   Formato Yupasoft (igual en todas las herramientas): fila 1 franja Tinta con el logo, fila 2 el título, fila 3 la fecha y
   el conteo, fila 4 los encabezados en turquesa con filtro, datos desde la fila 5 con filas alternas. Las 4 primeras filas
   quedan congeladas y se repiten al imprimir.
   Los datos que llegan aquí ya vienen filtrados por la base de datos: este archivo no decide quién puede ver qué.
   ===================================================================== */
(function () {
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
  const TINTA = 'FF0C1A2E', TURQ = 'FF159C86', CLARO = 'FFF4F7FA', BORDE = 'FFD5DFEA', GRIS = 'FF5A7086';
  const FORMATOS = {
    texto: '@', entero: '#,##0', decimal: '#,##0.00', moneda: '"S/" #,##0.00',
    porcentaje: '0.00%', fecha: 'dd/mm/yyyy', fechahora: 'dd/mm/yyyy hh:mm'
  };
  // Logo Yupasoft (isotipo + letras: YUPA en blanco y SOFT en turquesa, fondo transparente) para la franja Tinta. 711 × 101 px.
  const LOGO = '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';
  const LOGO_ALTO = 24, LOGO_ANCHO = Math.round(LOGO_ALTO * 711 / 101), ANCHO_MIN = 30;   // ANCHO_MIN: letras; para que el logo no se salga de la franja
  const ENC = 4;                                                                          // fila de los encabezados
  let cargando = null;

  function cargarLibreria() {
    if (window.ExcelJS) return Promise.resolve();
    if (!cargando) cargando = new Promise((ok, mal) => {
      const s = document.createElement('script'); s.src = CDN;
      s.onload = ok; s.onerror = () => { cargando = null; mal(new Error('No se pudo preparar el Excel. Revisa tu internet e inténtalo otra vez.')); };
      document.head.appendChild(s);
    });
    return cargando;
  }

  // Un instante se muestra como la hora de Lima (Excel no guarda zona horaria)
  function limaComoUTC(iso) {
    const d = new Date(iso); if (isNaN(d)) return null;
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).reduce((a, x) => (a[x.type] = x.value, a), {});
    return new Date(Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second));
  }
  function soloFecha(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v)); if (!m) return null;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  }
  function valor(tipo, v) {
    if (v === null || v === undefined || v === '') return null;
    switch (tipo) {
      case 'entero': case 'decimal': case 'moneda': case 'porcentaje': { const n = Number(v); return isNaN(n) ? String(v) : n; }
      case 'fecha': return soloFecha(v) || String(v);
      case 'fechahora': return limaComoUTC(v) || String(v);
      default: return typeof v === 'boolean' ? (v ? 'Sí' : 'No') : String(v);
    }
  }
  const nombreHoja = t => String(t || 'Hoja').replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 31) || 'Hoja';
  const nombreArchivo = t => String(t || 'Yupasoft').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'Yupasoft';

  function armarHoja(wb, h, logo) {
    const cols = h.columnas || [], filas = h.filas || [];
    const ws = wb.addWorksheet(nombreHoja(h.nombre), { views: [{ state: 'frozen', ySplit: ENC, showGridLines: false }], properties: { tabColor: { argb: TURQ } } });
    const n = Math.max(1, cols.length);
    const tinta = { type: 'pattern', pattern: 'solid', fgColor: { argb: TINTA } };

    // Fila 1: franja con el logo. Fila 2: título. Fila 3: fecha y conteo. Fila 4: encabezados.
    ws.mergeCells(1, 1, 1, n);
    ws.getCell(1, 1).fill = tinta;
    ws.getRow(1).height = 36;
    ws.addImage(logo, { tl: { col: 0.12, row: 0.25 }, ext: { width: LOGO_ANCHO, height: LOGO_ALTO }, editAs: 'oneCell' });
    ws.mergeCells(2, 1, 2, n);
    const t = ws.getCell(2, 1); t.value = h.titulo || h.nombre || '';
    t.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    t.fill = tinta;
    t.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ws.getRow(2).height = 26;
    ws.mergeCells(3, 1, 3, n);
    const st = ws.getCell(3, 1);
    st.value = 'Generado el ' + new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', dateStyle: 'long', timeStyle: 'short' }).format(new Date()) + ' · ' + filas.length + (filas.length === 1 ? ' fila' : ' filas') + ' · Yupasoft';
    st.font = { name: 'Calibri', size: 10, italic: true, color: { argb: GRIS } };
    st.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CLARO } };
    st.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ws.getRow(3).height = 20;
    const enc = ws.getRow(ENC); enc.height = 24;
    cols.forEach((c, i) => {
      const cell = enc.getCell(i + 1); cell.value = c.titulo || c.clave;
      cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TURQ } };
      cell.alignment = { vertical: 'middle', horizontal: ['entero', 'decimal', 'moneda', 'porcentaje'].includes(c.tipo) ? 'right' : 'left', wrapText: true };
      cell.border = { bottom: { style: 'thin', color: { argb: BORDE } }, right: { style: 'thin', color: { argb: 'FF3BB5A2' } } };
    });

    // Datos
    filas.forEach((f, r) => {
      const row = ws.getRow(ENC + 1 + r);
      cols.forEach((c, i) => {
        const cell = row.getCell(i + 1); const tipo = c.tipo || 'texto';
        cell.value = valor(tipo, f[c.clave]);
        cell.numFmt = FORMATOS[tipo] || '@';
        cell.font = { name: 'Calibri', size: 11 };
        cell.alignment = { vertical: 'middle', horizontal: ['entero', 'decimal', 'moneda', 'porcentaje'].includes(tipo) ? 'right' : (['fecha', 'fechahora'].includes(tipo) ? 'center' : 'left'), wrapText: tipo === 'texto' };
        cell.border = { bottom: { style: 'thin', color: { argb: BORDE } }, right: { style: 'thin', color: { argb: BORDE } } };
        if (r % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CLARO } };
      });
    });

    // Anchos y filtro
    let total = 0;
    cols.forEach((c, i) => {
      let w = c.ancho;
      if (!w) {
        w = String(c.titulo || c.clave || '').length + 6;   // + la flecha del filtro
        filas.slice(0, 200).forEach(f => { const v = f[c.clave]; const l = v == null ? 0 : (c.tipo === 'fechahora' ? 16 : String(v).length); if (l + 3 > w) w = l + 3; });
        w = Math.min(Math.max(w, 11), 55);
      }
      if (i === cols.length - 1 && total + w < ANCHO_MIN) w = ANCHO_MIN - total;
      total += w;
      ws.getColumn(i + 1).width = w;
    });
    if (!cols.length) ws.getColumn(1).width = ANCHO_MIN;
    if (cols.length) ws.autoFilter = { from: { row: ENC, column: 1 }, to: { row: ENC, column: cols.length } };
    ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '1:' + ENC };
  }

  async function descargar(cfg) {
    await cargarLibreria();
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Yupasoft'; wb.created = new Date();
    wb.company = 'Yupasoft';
    const logo = wb.addImage({ base64: LOGO, extension: 'png' });
    (cfg.hojas || []).forEach(h => armarHoja(wb, h, logo));
    if (!wb.worksheets.length) throw new Error('No hay nada que exportar');
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = nombreArchivo(cfg.archivo) + '.xlsx';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  window.YupaExcel = { descargar, nombreArchivo };
})();
