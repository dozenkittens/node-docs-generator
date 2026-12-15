const ExcelJS = require("exceljs");

const STATUS_MAP = { new: "Новый", paid: "Оплачен", cancelled: "Отменён" };

function autoFitColumns(sheet, min = 10, max = 50) {
  sheet.columns.forEach((col) => {
    let width = min;
    col.eachCell({ includeEmpty: true }, (cell) => {
      const v = cell.value;
      let len = 0;
      if (v == null) len = 0;
      else if (typeof v === "object" && v.formula) len = 12;
      else if (typeof v === "object" && v.richText) len = 12;
      else len = String(v).length;
      if (len + 2 > width) width = len + 2;
    });
    col.width = Math.min(max, width);
  });
}

function styleHeader(row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1F1F1F" },
  };
  row.alignment = { vertical: "middle", horizontal: "center" };
}

function applyBorders(sheet, fromRow, toRow, fromCol, toCol) {
  for (let r = fromRow; r <= toRow; r++) {
    for (let c = fromCol; c <= toCol; c++) {
      const cell = sheet.getCell(r, c);
      cell.border = {
        top: { style: "thin", color: { argb: "FFCCCCCC" } },
        left: { style: "thin", color: { argb: "FFCCCCCC" } },
        bottom: { style: "thin", color: { argb: "FFCCCCCC" } },
        right: { style: "thin", color: { argb: "FFCCCCCC" } },
      };
    }
  }
}

async function streamOrdersExcel(orders, res) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Docs Generator";
  workbook.created = new Date();

  const sheet1 = workbook.addWorksheet("Сводка по заказам", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet1.columns = [
    { header: "Номер", key: "number", width: 16 },
    { header: "Дата", key: "date", width: 14 },
    { header: "Клиент", key: "customer", width: 30 },
    { header: "Статус", key: "status", width: 14 },
    { header: "Позиций", key: "itemsCount", width: 10 },
    { header: "Итоговая сумма", key: "total", width: 18 },
  ];
  styleHeader(sheet1.getRow(1));

  orders.forEach((o) => {
    const total = o.items.reduce((s, it) => s + it.qty * it.price, 0);
    sheet1.addRow({
      number: o.number,
      date: o.date,
      customer: o.customer.name,
      status: STATUS_MAP[o.status] || o.status,
      itemsCount: o.items.length,
      total,
    });
  });

  const lastDataRow1 = 1 + orders.length;
  const totalRow1 = lastDataRow1 + 1;
  sheet1.getCell(`A${totalRow1}`).value = "Итого";
  sheet1.getCell(`A${totalRow1}`).font = { bold: true };
  sheet1.getCell(`E${totalRow1}`).value = {
    formula: `COUNTA(E2:E${lastDataRow1})`,
  };
  sheet1.getCell(`F${totalRow1}`).value = {
    formula: `SUM(F2:F${lastDataRow1})`,
  };
  sheet1.getCell(`E${totalRow1}`).font = { bold: true };
  sheet1.getCell(`F${totalRow1}`).font = { bold: true };

  sheet1.getColumn("total").numFmt = '#,##0.00 "₽"';
  sheet1.autoFilter = "A1:F1";
  applyBorders(sheet1, 1, totalRow1, 1, 6);
  autoFitColumns(sheet1);

  const sheet2 = workbook.addWorksheet("Детализация позиций", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet2.columns = [
    { header: "№ заказа", key: "number", width: 16 },
    { header: "Позиция", key: "title", width: 40 },
    { header: "Кол-во", key: "qty", width: 10 },
    { header: "Цена", key: "price", width: 14 },
    { header: "Сумма", key: "total", width: 16 },
  ];
  styleHeader(sheet2.getRow(1));

  let rowIdx = 2;
  for (const o of orders) {
    for (const it of o.items) {
      sheet2.addRow({
        number: o.number,
        title: it.title,
        qty: Number(it.qty),
        price: Number(it.price),
        total: { formula: `C${rowIdx}*D${rowIdx}` },
      });
      rowIdx++;
    }
  }
  const lastDataRow2 = rowIdx - 1;
  const totalRow2 = rowIdx;
  sheet2.getCell(`A${totalRow2}`).value = "Итого";
  sheet2.getCell(`A${totalRow2}`).font = { bold: true };
  sheet2.getCell(`E${totalRow2}`).value = {
    formula: `SUM(E2:E${lastDataRow2})`,
  };
  sheet2.getCell(`E${totalRow2}`).font = { bold: true };

  sheet2.getColumn("price").numFmt = '#,##0.00 "₽"';
  sheet2.getColumn("total").numFmt = '#,##0.00 "₽"';
  sheet2.autoFilter = "A1:E1";
  applyBorders(sheet2, 1, totalRow2, 1, 5);
  autoFitColumns(sheet2);

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="orders-report.xlsx"',
  );

  await workbook.xlsx.write(res);
  res.end();
}

module.exports = { streamOrdersExcel };
