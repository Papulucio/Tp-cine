import { Injectable } from '@angular/core';
import { Compra, Funcion, Pelicula } from './models';
import { urlValidacionQR } from './utils/qr';

@Injectable({ providedIn: 'root' })
export class PdfService {
  async entrada(compra: Compra, funcion: Funcion | undefined, pelicula: Pelicula | undefined, salaNombre: string): Promise<void> {
    const [{ jsPDF }, moduloQR] = await Promise.all([import('jspdf'), import('qrcode')]);
    const QRCode = moduloQR.default;
    const doc = new jsPDF();
    const url = urlValidacionQR(compra.codigo_qr);

    doc.setFillColor(11, 13, 23);
    doc.rect(0, 0, 210, 32, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text('CINE - ENTRADA', 14, 20);
    doc.setTextColor(20, 20, 20);
    doc.setFontSize(16);
    doc.text(pelicula?.titulo ?? 'Película', 14, 45);
    doc.setFontSize(11);
    doc.text(`Función: ${funcion ? new Date(funcion.fecha_hora_inicio).toLocaleString('es-AR') : '-'}`, 14, 55);
    doc.text(`Sala: ${salaNombre}  |  Formato: ${funcion?.formato ?? '-'}  |  Idioma: ${funcion?.idioma ?? '-'}`, 14, 62);
    doc.text(`Butacas: ${(compra.butacas ?? []).join(', ')}`, 14, 69);
    doc.text(`Total pagado: $${compra.total_pagado}`, 14, 76);

    let y = 90;
    if (pelicula && pelicula.clasificacion_edad !== 'ATP') {
      doc.setTextColor(180, 40, 40);
      doc.text('Requiere acompañamiento de un adulto responsable', 14, y);
      y += 8;
    }
    if ((compra.butacas ?? []).some((b) => b.startsWith('R-') || b.startsWith('S-') || b.startsWith('T-'))) {
      doc.setTextColor(150, 100, 0);
      doc.text('Recargo VIP aplicado', 14, y);
      y += 8;
    }

    doc.setTextColor(20, 20, 20);
    const candy = compra.candy ?? [];
    if (candy.length) {
      doc.setFontSize(12);
      doc.text('Candy Bar', 14, y + 4);
      for (const item of candy) {
        y += 7;
        doc.setFontSize(10);
        doc.text(`${item.cantidad} x ${item.nombre}  $${item.subtotal}`, 18, y);
      }
      y += 8;
    }

    const qr = await QRCode.toDataURL(url, { width: 320, margin: 1 });
    doc.addImage(qr, 'PNG', 14, y + 6, 45, 45);
    doc.setFontSize(9);
    doc.text(`Código: ${compra.codigo_qr}`, 65, y + 24);
    doc.text(url, 65, y + 31, { maxWidth: 120 });
    doc.save(`entrada-${compra.codigo_qr}.pdf`);
  }

  async reporte(titulo: string, encabezados: string[], filas: (string | number)[][], formato: 'pdf' | 'xlsx'): Promise<void> {
    if (formato === 'xlsx') {
      const XLSX = await import('xlsx');
      const hoja = XLSX.utils.aoa_to_sheet([encabezados, ...filas]);
      const libro = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(libro, hoja, 'Reporte');
      XLSX.writeFile(libro, `${titulo.replace(/\s+/g, '-').toLowerCase()}.xlsx`);
      return;
    }

    const [{ jsPDF }, moduloTabla] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const autoTable = moduloTabla.default;
    const doc = new jsPDF();
    doc.text(titulo, 14, 18);
    autoTable(doc, { head: [encabezados], body: filas.map((f) => f.map(String)), startY: 24 });
    doc.save(`${titulo.replace(/\s+/g, '-').toLowerCase()}.pdf`);
  }
}
