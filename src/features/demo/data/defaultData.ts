import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { APP_TIMEZONE } from "@/lib/date-utils";

export const DEMO_DURATION_MS = 30 * 60 * 1000;

export const demoAccounts = {
  bank: { name: "Banco", type: "BANK" },
  wallet: { name: "Mercado Pago", type: "BANK" },
  cash: { name: "Efectivo", type: "CASH" },
} as const;

export const demoCategories = {
  salary: { name: "Sueldo", type: "INCOME", icon: "Wallet", color: "#34d399" },
  freelance: {
    name: "Trabajos freelance",
    type: "INCOME",
    icon: "Laptop",
    color: "#38bdf8",
  },
  sales: {
    name: "Ventas personales",
    type: "INCOME",
    icon: "Gift",
    color: "#a78bfa",
  },
  housing: {
    name: "Vivienda",
    type: "EXPENSE",
    icon: "Home",
    color: "#fbbf24",
  },
  food: {
    name: "Alimentación",
    type: "EXPENSE",
    icon: "ShoppingCart",
    color: "#34d399",
  },
  transport: {
    name: "Transporte",
    type: "EXPENSE",
    icon: "Car",
    color: "#38bdf8",
  },
  leisure: {
    name: "Ocio",
    type: "EXPENSE",
    icon: "Gamepad2",
    color: "#a78bfa",
  },
  services: {
    name: "Servicios",
    type: "EXPENSE",
    icon: "Laptop",
    color: "#fb923c",
  },
} as const;

type AccountKey = keyof typeof demoAccounts;
type CategoryKey = keyof typeof demoCategories;
type MovementTemplate = {
  accountKey: AccountKey;
  categoryKey: CategoryKey;
  amount: number;
  description: string;
  day: number;
};

// The current month is a compact example distributed across days already elapsed.
// Amounts and dates are deterministic, so charts and budgets always agree.
const movementTemplates: MovementTemplate[] = [
  {
    accountKey: "bank",
    categoryKey: "salary",
    amount: 1100000,
    description: "Sueldo mensual",
    day: 1,
  },
  {
    accountKey: "wallet",
    categoryKey: "freelance",
    amount: 220000,
    description: "Diseño de sitio web",
    day: 2,
  },
  {
    accountKey: "cash",
    categoryKey: "sales",
    amount: 60000,
    description: "Venta de libros usados",
    day: 3,
  },
  {
    accountKey: "bank",
    categoryKey: "housing",
    amount: 320000,
    description: "Alquiler",
    day: 4,
  },
  {
    accountKey: "bank",
    categoryKey: "services",
    amount: 35000,
    description: "Internet",
    day: 5,
  },
  {
    accountKey: "wallet",
    categoryKey: "food",
    amount: 42000,
    description: "Compra semanal de supermercado",
    day: 6,
  },
  {
    accountKey: "cash",
    categoryKey: "transport",
    amount: 6000,
    description: "Carga de SUBE",
    day: 8,
  },
  {
    accountKey: "wallet",
    categoryKey: "leisure",
    amount: 48000,
    description: "Salida al cine y cena",
    day: 10,
  },
  {
    accountKey: "bank",
    categoryKey: "food",
    amount: 48000,
    description: "Supermercado",
    day: 12,
  },
  {
    accountKey: "cash",
    categoryKey: "transport",
    amount: 6000,
    description: "Viajes de la semana",
    day: 16,
  },
  {
    accountKey: "bank",
    categoryKey: "services",
    amount: 28000,
    description: "Electricidad",
    day: 18,
  },
  {
    accountKey: "wallet",
    categoryKey: "food",
    amount: 36000,
    description: "Verdulería y almacén",
    day: 20,
  },
  {
    accountKey: "bank",
    categoryKey: "leisure",
    amount: 48000,
    description: "Entradas para un recital",
    day: 22,
  },
  {
    accountKey: "cash",
    categoryKey: "transport",
    amount: 6000,
    description: "Carga de transporte",
    day: 24,
  },
  {
    accountKey: "bank",
    categoryKey: "food",
    amount: 54000,
    description: "Compra de fin de mes",
    day: 28,
  },
];

export function buildDemoData(now: Date = new Date()) {
  const [year, month, today] = formatInTimeZone(now, APP_TIMEZONE, "yyyy-MM-dd")
    .split("-")
    .map(Number);

  const transactions = Array.from({ length: 6 }, (_, index) => {
    const monthsAgo = 5 - index;
    const calendar = new Date(Date.UTC(year, month - 1 - monthsAgo, 1));
    const monthKey = calendar.toISOString().slice(0, 7);
    const lastDay = new Date(
      Date.UTC(calendar.getUTCFullYear(), calendar.getUTCMonth() + 1, 0),
    ).getUTCDate();
    const availableDays = monthsAgo === 0 ? today : lastDay;
    const factor = 100 - monthsAgo * 4;

    return movementTemplates.map(
      ({ day, amount, categoryKey, ...movement }) => {
        const calendarDay =
          1 + Math.floor(((day - 1) * (availableDays - 1)) / 27);
        return {
          ...movement,
          categoryKey,
          type: demoCategories[categoryKey].type,
          amount: Math.round(amount * factor) / 100,
          date: fromZonedTime(
            `${monthKey}-${String(calendarDay).padStart(2, "0")}T00:00:00`,
            APP_TIMEZONE,
          ),
        };
      },
    );
  }).flat();

  const budgets = [
    { categoryKey: "food" as const, amount: 200000, month, year },
    { categoryKey: "leisure" as const, amount: 80000, month, year },
    { categoryKey: "transport" as const, amount: 45000, month, year },
  ];

  const scheduleTemplates: (Omit<MovementTemplate, "day"> & {
    inDays: number;
  })[] = [
    {
      accountKey: "bank",
      categoryKey: "services",
      amount: 35000,
      description: "Abono de internet",
      inDays: 3,
    },
    {
      accountKey: "wallet",
      categoryKey: "leisure",
      amount: 12000,
      description: "Suscripción de música",
      inDays: 7,
    },
    {
      accountKey: "bank",
      categoryKey: "salary",
      amount: 1100000,
      description: "Próximo sueldo",
      inDays: 10,
    },
  ];
  const schedules = scheduleTemplates.map(
    ({ inDays, categoryKey, ...schedule }) => {
      const calendar = new Date(Date.UTC(year, month - 1, today + inDays));
      return {
        ...schedule,
        categoryKey,
        type: demoCategories[categoryKey].type,
        frequency: "MONTHLY" as const,
        dayOfMonth: calendar.getUTCDate(),
        nextRunAt: fromZonedTime(
          `${calendar.toISOString().slice(0, 10)}T12:00:00`,
          APP_TIMEZONE,
        ),
        isActive: true,
      };
    },
  );

  const notifications = [
    {
      title: "Bienvenido a la demo",
      message:
        "Estos datos son ficticios. Podés editarlos para explorar Vaulty durante 30 minutos.",
      type: "SYSTEM" as const,
      link: "/",
      createdAt: now,
    },
    {
      title: "Revisá tu presupuesto de Ocio",
      message:
        "Los gastos de ejemplo suman $96.000 y superan el límite mensual de $80.000.",
      type: "BUDGET_WARNING" as const,
      link: "/presupuestos",
      createdAt: now,
    },
  ];

  return { transactions, budgets, schedules, notifications };
}
