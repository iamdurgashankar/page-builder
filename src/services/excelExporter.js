import ExcelJS from 'exceljs';
import { SHEET_NAME, TEMPLATE_COLUMNS } from '../constants/templateColumns';
import { buildRows } from './templateMapper';
import { downloadBlob, pageFilename } from '../utils/download';

export function buildWorkbook(state) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Page Builder';
  wb.created = new Date();
  const ws = wb.addWorksheet(SHEET_NAME);
  ws.addRow(TEMPLATE_COLUMNS);
  buildRows(state).forEach((r) => ws.addRow(r));
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  TEMPLATE_COLUMNS.forEach((name, i) => {
    ws.getColumn(i + 1).width = Math.min(Math.max(name.length + 2, 16), 40);
  });
  return wb;
}

export async function exportXlsx(state) {
  const wb = buildWorkbook(state);
  const buffer = await wb.xlsx.writeBuffer();
  const filename = pageFilename(state, 'xlsx');
  downloadBlob(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    filename
  );
  return filename;
}
