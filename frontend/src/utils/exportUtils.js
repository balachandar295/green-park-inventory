import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Export array of objects to CSV
export function exportToCSV(filename, rows) {
  if (!rows || !rows.length) return;
  const separator = ',';
  const keys = Object.keys(rows[0]);
  const csvContent =
    keys.join(separator) +
    '\n' +
    rows
      .map(row => {
        return keys
          .map(k => {
            let cell = row[k] === null || row[k] === undefined ? '' : row[k];
            cell = cell instanceof Date ? cell.toLocaleString() : cell.toString().replace(/"/g, '""');
            if (cell.search(/("|,|\n)/g) >= 0) {
              cell = `"${cell}"`;
            }
            return cell;
          })
          .join(separator);
      })
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Export array of objects to Excel .xlsx
export function exportToExcel(filename, rows, sheetName = 'Inventory') {
  if (!rows || !rows.length) return;
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

// Export table to PDF with Green Park Restaurant Header and Table Styling
export function exportToPDF(title, columns, rows, filename) {
  const doc = new jsPDF('landscape');

  // Green header bar
  doc.setFillColor(20, 83, 45); // Deep Forest Green #14532D
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 25, 'F');

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Green Park Restaurant', 14, 12);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Store Inventory Management System - ' + title, 14, 19);

  // Sub metadata
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(9);
  const dateStr = new Date().toLocaleString();
  doc.text(`Generated on: ${dateStr}`, 14, 33);

  // Table
  doc.autoTable({
    startY: 38,
    head: [columns],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [22, 163, 74], // Emerald #16A34A
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 249],
    },
  });

  doc.save(`${filename}.pdf`);
}
