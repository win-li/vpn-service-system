// 报表导出服务 - PDF 和 Excel 导出
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { PassThrough } from 'stream';

export interface ReportData {
  title: string;
  subtitle?: string;
  dateRange?: { start: Date; end: Date };
  sections: ReportSection[];
}

export interface ReportSection {
  title: string;
  type: 'table' | 'chart' | 'text';
  data: any;
  columns?: { header: string; key: string; width?: number }[];
}

export class ReportExportService {
  // 导出 PDF
  static async exportPDF(data: ReportData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // 标题
      doc.fontSize(24).font('Helvetica-Bold').text(data.title, { align: 'center' });
      
      if (data.subtitle) {
        doc.fontSize(14).font('Helvetica').text(data.subtitle, { align: 'center' });
      }

      if (data.dateRange) {
        doc.fontSize(10).text(
          `日期范围: ${data.dateRange.start.toLocaleDateString()} - ${data.dateRange.end.toLocaleDateString()}`,
          { align: 'center' }
        );
      }

      doc.moveDown(2);

      // 各部分
      data.sections.forEach((section, index) => {
        if (index > 0) doc.addPage();

        doc.fontSize(16).font('Helvetica-Bold').text(section.title);
        doc.moveDown();

        switch (section.type) {
          case 'table':
            this.renderTable(doc, section);
            break;
          case 'text':
            doc.fontSize(10).font('Helvetica').text(section.data);
            break;
          case 'chart':
            // 图表导出为图片需要额外处理
            doc.fontSize(10).text('[图表数据]');
            this.renderTable(doc, { ...section, type: 'table' });
            break;
        }
      });

      doc.end();
    });
  }

  private static renderTable(doc: PDFDocument, section: ReportSection): void {
    const { data, columns } = section;
    if (!data || !data.length || !columns) return;

    const tableTop = doc.y;
    const cellPadding = 5;
    const rowHeight = 20;
    const columnWidths = columns.map(col => col.width || 100);
    const tableWidth = columnWidths.reduce((a, b) => a + b, 0);

    // 表头
    doc.font('Helvetica-Bold').fontSize(10);
    columns.forEach((col, i) => {
      const x = 50 + columnWidths.slice(0, i).reduce((a, b) => a + b, 0);
      doc.rect(x, tableTop, columnWidths[i], rowHeight).fill('#f0f0f0');
      doc.fillColor('black').text(col.header, x + cellPadding, tableTop + cellPadding, {
        width: columnWidths[i] - cellPadding * 2,
      });
    });

    // 数据行
    doc.font('Helvetica').fontSize(9);
    data.forEach((row: any, rowIndex: number) => {
      const y = tableTop + (rowIndex + 1) * rowHeight;

      columns.forEach((col, colIndex) => {
        const x = 50 + columnWidths.slice(0, colIndex).reduce((a, b) => a + b, 0);
        const value = row[col.key]?.toString() || '';
        doc.rect(x, y, columnWidths[colIndex], rowHeight).stroke();
        doc.text(value, x + cellPadding, y + cellPadding, {
          width: columnWidths[colIndex] - cellPadding * 2,
        });
      });
    });

    doc.y = tableTop + (data.length + 1) * rowHeight + 20;
  }

  // 导出 Excel
  static async exportExcel(data: ReportData): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    
    // 添加元数据
    workbook.creator = 'VPN Service System';
    workbook.created = new Date();

    data.sections.forEach((section, index) => {
      const worksheet = workbook.addWorksheet(section.title.substring(0, 31));

      if (section.type === 'table' && section.columns && section.data) {
        // 表头
        worksheet.columns = section.columns.map(col => ({
          header: col.header,
          key: col.key,
          width: col.width ? col.width / 7 : 15,
        }));

        // 数据
        worksheet.addRows(section.data);

        // 样式
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE0E0E0' },
        };
      } else if (section.type === 'text') {
        worksheet.getCell('A1').value = section.data;
      }
    });

    // 添加汇总页
    const summarySheet = workbook.addWorksheet('汇总');
    summarySheet.addRow([data.title]);
    if (data.subtitle) {
      summarySheet.addRow([data.subtitle]);
    }
    if (data.dateRange) {
      summarySheet.addRow([
        `日期范围: ${data.dateRange.start.toLocaleDateString()} - ${data.dateRange.end.toLocaleDateString()}`,
      ]);
    }

    return workbook.xlsx.writeBuffer() as Promise<Buffer>;
  }

  // 导出 CSV
  static exportCSV(data: any[], columns: { key: string; header: string }[]): string {
    const headerRow = columns.map(col => col.header).join(',');
    const dataRows = data.map(row =>
      columns.map(col => {
        const value = row[col.key]?.toString() || '';
        // 转义包含逗号或引号的值
        if (value.includes(',') || value.includes('"')) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    );

    return [headerRow, ...dataRows].join('\n');
  }

  // 生成分析报表
  static generateAnalyticsReport(data: {
    users: any[];
    orders: any[];
    traffic: any[];
    nodes: any[];
  }): ReportData {
    return {
      title: 'VPN 服务分析报表',
      subtitle: '系统运营数据汇总',
      dateRange: {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        end: new Date(),
      },
      sections: [
        {
          title: '用户统计',
          type: 'table',
          data: data.users,
          columns: [
            { header: '日期', key: 'date', width: 100 },
            { header: '新增用户', key: 'newUsers', width: 80 },
            { header: '活跃用户', key: 'activeUsers', width: 80 },
            { header: '累计用户', key: 'totalUsers', width: 80 },
          ],
        },
        {
          title: '订单统计',
          type: 'table',
          data: data.orders,
          columns: [
            { header: '日期', key: 'date', width: 100 },
            { header: '订单数', key: 'orders', width: 60 },
            { header: '收入', key: 'revenue', width: 80 },
            { header: '平均订单额', key: 'avgOrderValue', width: 80 },
          ],
        },
        {
          title: '流量统计',
          type: 'table',
          data: data.traffic,
          columns: [
            { header: '日期', key: 'date', width: 100 },
            { header: '上传 (GB)', key: 'upload', width: 80 },
            { header: '下载 (GB)', key: 'download', width: 80 },
            { header: '总计 (GB)', key: 'total', width: 80 },
          ],
        },
        {
          title: '节点状态',
          type: 'table',
          data: data.nodes,
          columns: [
            { header: '节点名称', key: 'name', width: 120 },
            { header: '地区', key: 'region', width: 80 },
            { header: '在线用户', key: 'onlineUsers', width: 80 },
            { header: '负载', key: 'load', width: 60 },
          ],
        },
      ],
    };
  }
}