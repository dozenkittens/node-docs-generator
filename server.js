const express = require("express");
const path = require("path");
const { orders } = require("./data/orders");
const { streamOrderPdf } = require("./services/pdfService");
const { streamOrdersExcel } = require("./services/excelService");

const app = express();
const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

app.use(express.static(PUBLIC_DIR));

app.get("/api/orders", (req, res) => {
  const { status } = req.query;
  const list = status ? orders.filter((o) => o.status === status) : orders;
  res.json(list);
});

app.get("/api/orders/export/xlsx", async (req, res, next) => {
  try {
    const { status } = req.query;
    const list = status ? orders.filter((o) => o.status === status) : orders;
    if (list.length === 0)
      return res.status(404).json({ error: "Нет заказов по фильтру" });
    await streamOrdersExcel(list, res);
  } catch (e) {
    next(e);
  }
});

app.get("/api/orders/:id", (req, res) => {
  const order = orders.find((o) => String(o.id) === String(req.params.id));
  if (!order) return res.status(404).json({ error: "Заказ не найден" });
  res.json(order);
});

app.get("/api/orders/:id/pdf", async (req, res, next) => {
  try {
    const order = orders.find((o) => String(o.id) === String(req.params.id));
    if (!order) return res.status(404).json({ error: "Заказ не найден" });

    const verifyUrl = `http://localhost:${PORT}/api/orders/${order.id}`;
    const download = req.query.download === "1";
    const filename = download ? `order-${order.number}.pdf` : null;
    await streamOrderPdf(order, verifyUrl, res, filename);
  } catch (e) {
    next(e);
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  if (!res.headersSent) res.status(500).json({ error: "Server error" });
  else res.end();
});

app.listen(PORT, () => console.log(`Server: http://localhost:${PORT}`));
