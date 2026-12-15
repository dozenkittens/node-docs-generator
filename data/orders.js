const longTitle =
  "Профессиональный ноутбук для инженерных расчётов и 3D-моделирования с расширенной гарантией";

function makeItems(count) {
  const items = [];
  for (let i = 1; i <= count; i++) {
    items.push({
      title: i % 3 === 0 ? longTitle + " #" + i : "Товар позиция №" + i,
      qty: (i % 5) + 1,
      price: 1000 + i * 350,
    });
  }
  return items;
}

const orders = [
  {
    id: 1,
    number: "INV-2026-001",
    date: "2026-12-01",
    customer: { name: "Иванов Иван Иванович", email: "ivanov@example.com" },
    status: "new",
    items: makeItems(5),
  },
  {
    id: 2,
    number: "INV-2026-002",
    date: "2026-12-05",
    customer: { name: "Петрова Анна Сергеевна", email: "petrova@example.com" },
    status: "paid",
    items: makeItems(28),
  },
  {
    id: 3,
    number: "INV-2026-003",
    date: "2026-12-10",
    customer: { name: "Сидоров Пётр Алексеевич", email: "sidorov@example.com" },
    status: "cancelled",
    items: makeItems(3),
  },
];

module.exports = { orders };
