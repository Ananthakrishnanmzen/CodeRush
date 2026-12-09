import ExcelJS from 'exceljs';
import type { RegisteredStudentRow } from '../types';

export async function exportResultsToExcel(students: RegisteredStudentRow[]): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('CodeRush Results');

  const headers = [
    'Sl. No.',
    'Name',
    'Roll Number',
    'Batch',
    'Email',
    'Score',
    'Total Marks',
    'Violations',
    'Completion Status',
  ];

  const thinBorder: Partial<ExcelJS.Borders> = {
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  };

  const headerRow = sheet.addRow(headers);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0B132B' },
    };
    cell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: 'FFFFFFFF' },
    };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = thinBorder;
  });

  const sorted = [...students].sort((a, b) => {
    const batchCmp = a.batch.localeCompare(b.batch);
    if (batchCmp !== 0) return batchCmp;
    return a.roll_number.localeCompare(b.roll_number, undefined, { numeric: true });
  });

  const centerCols = new Set([1, 4, 6, 7, 8, 9]);

  sorted.forEach((student, idx) => {
    const fr = Array.isArray(student.final_results)
      ? student.final_results[0]
      : student.final_results;
    const score = student.is_disqualified ? 0 : fr ? fr.total_score : 0;
    const totalMarks = fr ? fr.total_marks : 30;
    const violations = student.violation_count ?? 0;
    const status = student.is_disqualified
      ? 'Disqualified'
      : fr && fr.is_completed
        ? 'Completed'
        : 'Not Completed';

    const row = sheet.addRow([
      idx + 1,
      student.name,
      student.roll_number,
      student.batch,
      student.email,
      score,
      totalMarks,
      violations,
      status,
    ]);

    row.eachCell((cell, colNumber) => {
      cell.border = thinBorder;
      cell.alignment = {
        horizontal: centerCols.has(colNumber) ? 'center' : 'left',
        vertical: 'middle',
      };
    });
  });

  // Auto-adjust column widths matching openpyxl logic
  sheet.columns.forEach((column) => {
    let maxLen = 0;
    column.eachCell?.({ includeEmpty: true }, (cell) => {
      const valStr = String(cell.value ?? '');
      if (valStr.length > maxLen) {
        maxLen = valStr.length;
      }
    });
    column.width = Math.max(maxLen + 4, 12);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'CodeRush_Student_Results.xlsx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
