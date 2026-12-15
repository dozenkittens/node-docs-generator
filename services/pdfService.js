const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");
const path = require("path");

const regularFont = path.join(__dirname, "..", "fonts", "regular.ttf");
const boldFont = path.join(__dirname, "..", "fonts", "bold.ttf");

const STATUS_MAP = { new: "Новый", paid: "Оплачен", cancelled: "Отменён" };

async function streamOrderPdf(order, verifyUrl, res, filename) {
  const qrBuffer = await QRCode.toBuffer(verifyUrl, { width: 140, margin: 1 });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `${filename ? "attachment" : "inline"}; filename="${filename || order.number + ".pdf"}"`,
  );

  const doc = new PDFDocument({ size: "A4", margin: 40, bufferPages: true });
  doc.pipe(res);

  doc.registerFont("Regular", regularFont);
  doc.registerFont("Bold", boldFont);

  const left = doc.page.margins.left;
  const right = doc.page.width - doc.page.margins.right;
  const tableWidth = right - left;

  doc
    .font("Bold")
    .fontSize(18)
    .text("Счёт / Накладная " + order.number, left, 40);
  doc.font("Regular").fontSize(10).fillColor("#333333");
  doc.text("Дата: " + order.date, left, 70);
  doc.text("Клиент: " + order.customer.name, left, 84);
  doc.text("Email: " + order.customer.email, left, 98);
  doc.text("Статус: " + (STATUS_MAP[order.status] || order.status), left, 112);

  const qrSize = 90;
  doc.image(qrBuffer, right - qrSize, 40, { width: qrSize });
  doc
    .font("Regular")
    .fontSize(8)
    .fillColor("#666666")
    .text("Проверить заказ", right - qrSize, 40 + qrSize + 2, {
      width: qrSize,
      align: "center",
    });

  let y = 150;
  const colX = [left, left + 25, left + 280, left + 335, left + 400];
  const colW = [25, 255, 55, 65, tableWidth - 465];

  function drawTableHeader(y) {
    doc.font("Bold").fontSize(9).fillColor("#000000");
    const h = 20;
    doc.rect(left, y, tableWidth, h).fill("#e5e5e5");
    doc.fillColor("#000000");
    doc.text("№", colX[0] + 2, y + 5, { width: colW[0] });
    doc.text("Наименование", colX[1] + 2, y + 5, { width: colW[1] });
    doc.text("Кол-во", colX[2], y + 5, { width: colW[2], align: "right" });
    doc.text("Цена", colX[3], y + 5, { width: colW[3], align: "right" });
    doc.text("Сумма", colX[4], y + 5, { width: colW[4], align: "right" });
    return y + h;
  }

  y = drawTableHeader(y);
  const bottomLimit = doc.page.height - doc.page.margins.bottom - 40;
  let total = 0;
  let rowIndex = 0;

  for (const item of order.items) {
    rowIndex++;
    const sum = item.qty * item.price;
    total += sum;

    doc.font("Regular").fontSize(9);
    const titleH = doc.heightOfString(item.title, { width: colW[1] - 4 });
    const rowH = Math.max(titleH + 10, 22);

    if (y + rowH > bottomLimit) {
      doc.addPage();
      y = doc.page.margins.top;
      y = drawTableHeader(y);
    }

    if (rowIndex % 2 === 0) {
      doc.rect(left, y, tableWidth, rowH).fill("#f7f7f7");
    }
    doc.fillColor("#000000").font("Regular").fontSize(9);

    doc.text(String(rowIndex), colX[0] + 2, y + 5, { width: colW[0] });
    doc.text(item.title, colX[1] + 2, y + 5, { width: colW[1] - 4 });
    doc.text(String(item.qty), colX[2], y + 5, {
      width: colW[2],
      align: "right",
    });
    doc.text(item.price.toFixed(2), colX[3], y + 5, {
      width: colW[3],
      align: "right",
    });
    doc.text(sum.toFixed(2), colX[4], y + 5, {
      width: colW[4],
      align: "right",
    });

    y += rowH;
  }

  if (y + 40 > bottomLimit) {
    doc.addPage();
    y = doc.page.margins.top;
  }

  y += 10;
  doc.moveTo(left, y).lineTo(right, y).stroke("#999999");
  y += 8;
  doc
    .font("Bold")
    .fontSize(13)
    .fillColor("#000000")
    .text("ИТОГО: " + total.toFixed(2) + " руб.", right - 260, y, {
      width: 260,
      align: "right",
    });

  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const oldBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc
      .font("Regular")
      .fontSize(9)
      .fillColor("#666666")
      .text(`Страница ${i + 1} из ${range.count}`, left, doc.page.height - 30, {
        align: "center",
        width: tableWidth,
        lineBreak: false,
      });
    doc.page.margins.bottom = oldBottom;
  }

  doc.end();
}

module.exports = { streamOrderPdf };
