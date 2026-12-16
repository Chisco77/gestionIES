import jsPDF from "jspdf";
import { drawHeader, drawFooter, addPageWithHeader } from "./utils";

/**
 * Genera un PDF con el acumulado de impresiones por profesor durante el curso:
 * B/N, Color y Total de páginas.
 *
 * @param {Array} registros - Lista de objetos { uid, apellidos, nombre, paginas_bn, paginas_color, total_paginas }
 * @param {string} nombrePdf - Nombre del archivo PDF a generar
 * @param {string} logoUrl - URL del logo del centro
 * @param {string} subtituloRango - Texto opcional del periodo (ej. "Curso 2026-2027")
 */
export function generarPdfAcumuladoImpresionesDocentes(
  registros = [],
  nombrePdf = "acumulado_impresiones_docentes",
  logoUrl,
  subtituloRango = ""
) {
  if (!registros || !registros.length) {
    alert("No hay datos de impresión para generar el informe.");
    return;
  }

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginLeft = 15;
  const marginRight = 15;
  const marginBottom = 15;
  const lineHeight = 7;

  const colDocenteX = marginLeft; // Apellidos, Nombre
  const colBnX = marginLeft + 105; // Páginas B/N
  const colColorX = marginLeft + 135; // Páginas Color
  const colTotalX = pageHeight ? marginLeft + 165 : 180; // Total páginas

  const tituloInforme = subtituloRango
    ? `Acumulado de Impresiones por Profesor (${subtituloRango})`
    : "Acumulado de Impresiones por Profesor";

  const ordenados = [...registros].sort((a, b) => {
    const labelA =
      `${a.apellidos || ""} ${a.nombre || ""} ${a.uid || ""}`.trim();
    const labelB =
      `${b.apellidos || ""} ${b.nombre || ""} ${b.uid || ""}`.trim();
    return labelA.localeCompare(labelB, "es");
  });

  let y = drawHeader(doc, tituloInforme, logoUrl);

  const drawTableHeader = () => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);

    doc.text("Profesor/a", colDocenteX, y);
    doc.text("B/N", colBnX, y, { align: "right" });
    doc.text("Color", colColorX, y, { align: "right" });
    doc.text("Total", colTotalX, y, { align: "right" });

    y += 3;
    doc.setLineWidth(0.5);
    doc.line(marginLeft, y, 210 - marginRight, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
  };

  drawTableHeader();

  let sumaBn = 0;
  let sumaColor = 0;
  let sumaTotal = 0;

  ordenados.forEach((item) => {
    if (y + lineHeight > pageHeight - marginBottom) {
      y = addPageWithHeader(doc, tituloInforme, logoUrl);
      drawTableHeader();
    }

    const bn = Number(item.paginas_bn) || 0;
    const color = Number(item.paginas_color) || 0;
    const total = Number(item.total_paginas) || bn + color;

    sumaBn += bn;
    sumaColor += color;
    sumaTotal += total;

    const docenteTexto =
      item.apellidos || item.nombre
        ? `${item.apellidos || ""}${item.nombre ? `, ${item.nombre}` : ""}`
        : item.uid || "";

    const docenteTruncado = doc.splitTextToSize(docenteTexto, 95)[0] || "";

    doc.text(docenteTruncado, colDocenteX, y);
    doc.text(bn.toLocaleString("es-ES"), colBnX, y, { align: "right" });
    doc.text(color.toLocaleString("es-ES"), colColorX, y, { align: "right" });

    doc.setFont("helvetica", "bold");
    doc.text(total.toLocaleString("es-ES"), colTotalX, y, { align: "right" });
    doc.setFont("helvetica", "normal");

    y += lineHeight;
  });

  // Fila de totales generales
  if (y + lineHeight * 2 > pageHeight - marginBottom) {
    y = addPageWithHeader(doc, tituloInforme, logoUrl);
  } else {
    y += 3;
  }

  doc.setLineWidth(0.5);
  doc.line(marginLeft, y, 210 - marginRight, y);
  y += 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("TOTAL GENERAL", colDocenteX, y);
  doc.text(sumaBn.toLocaleString("es-ES"), colBnX, y, { align: "right" });
  doc.text(sumaColor.toLocaleString("es-ES"), colColorX, y, { align: "right" });
  doc.text(sumaTotal.toLocaleString("es-ES"), colTotalX, y, { align: "right" });

  drawFooter(doc);

  const nombreFinal = nombrePdf.endsWith(".pdf")
    ? nombrePdf
    : `${nombrePdf}.pdf`;
  doc.save(nombreFinal);
}
