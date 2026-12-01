import { useEffect, useState } from "react";
import {
  NavLink,
  Routes,
  Route,
  useNavigate,
  Navigate,
} from "react-router-dom";

import RealSavingsPage from "./pages/SavingsPage";
import RealTransactionsPage from "./pages/TransactionsPage";
import ReportsPage from "./pages/ReportsPage";
import CategoriesPage from "./pages/CategoriesPage";
import SettingsPage from "./pages/SettingsPage";
import LoginPage from "./pages/LoginPage";

import { getDashboardSummary } from "./services/dashboardService";
import { getTransactions } from "./services/transactionService";
import { getCategories } from "./services/categoryService";

import { getCurrentUser, logout } from "./services/authService";

import { isAuthenticated } from "./services/api";

import {
  LayoutDashboard,
  ArrowLeftRight,
  PiggyBank,
  ChartNoAxesCombined,
  Tags,
  Settings,
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Search,
  Bell,
  ArrowUpRight,
  ArrowDownLeft,
  Coffee,
  ShoppingBag,
  Car,
  GraduationCap,
  MoreHorizontal,
  RefreshCw,
  LoaderCircle,
  ExternalLink,
  LogOut,
} from "lucide-react";

// ==============================
// MENU SIDEBAR
// ==============================

const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/" },
  { label: "Transaksi", icon: ArrowLeftRight, path: "/transactions" },
  { label: "Tabungan", icon: PiggyBank, path: "/savings" },
  { label: "Laporan", icon: ChartNoAxesCombined, path: "/reports" },
  { label: "Kategori", icon: Tags, path: "/categories" },
];

// ==============================
// FORMAT RUPIAH
// ==============================

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatDate(dateString) {
  if (!dateString) return "-";

  return new Date(
    `${String(dateString).slice(0, 10)}T00:00:00`,
  ).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getTodayDate() {
  return new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ==============================
// IKON TRANSAKSI
// ==============================

function getTransactionIcon(categoryName = "", type = "expense") {
  const category = categoryName.toLowerCase();

  if (
    category.includes("makan") ||
    category.includes("kopi") ||
    category.includes("jajan")
  ) {
    return Coffee;
  }

  if (category.includes("belanja")) return ShoppingBag;
  if (category.includes("transport")) return Car;
  if (category.includes("pendidikan")) return GraduationCap;
  if (type === "income") return Wallet;

  return MoreHorizontal;
}

function getTransactionColor(type) {
  return type === "income"
    ? "bg-emerald-100 text-emerald-600"
    : "bg-orange-100 text-orange-600";
}

// ==============================
// SIDEBAR
// ==============================

function Sidebar({ onLogout, username }) {
  return (
    <aside className="fixed left-0 top-0 z-20 hidden h-screen w-64 flex-col border-r border-gray-100 bg-white px-5 py-6 lg:flex">
      <div className="mb-10 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <Wallet size={21} />
        </div>

        <div>
          <h1 className="text-lg font-bold tracking-tight text-gray-900">
            Yudis Finance
          </h1>
          <p className="text-xs text-gray-400">Personal Finance</p>
        </div>
      </div>

      <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
        Menu
      </p>

      <nav className="space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.label}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                }`
              }
            >
              <Icon size={19} />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
              isActive
                ? "bg-emerald-50 text-emerald-700"
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
            }`
          }
        >
          <Settings size={19} />
          Pengaturan
        </NavLink>

        <div className="mt-5 rounded-2xl bg-emerald-50 p-4">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <PiggyBank size={19} />
          </div>

          <p className="text-sm font-semibold text-gray-800">
            Kelola keuanganmu
          </p>

          <p className="mt-1 text-xs leading-5 text-gray-500">
            Catat setiap pemasukan dan pengeluaran agar keuangan lebih teratur.
          </p>
        </div>

        {/* IDENTITAS DEVELOPER */}
        <div className="mt-5 border-t border-gray-100 pt-4">
          <a
            href="https://github.com/septian169"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-xl p-2 transition hover:bg-gray-50"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-700 transition group-hover:bg-emerald-50 group-hover:text-emerald-700">
              <ExternalLink size={18} />
            </div>

            <div className="min-w-0">
              <p className="text-[11px] text-gray-400">Developed by</p>

              <p className="truncate text-sm font-semibold text-gray-700 transition group-hover:text-emerald-600">
                septian169
              </p>
            </div>

            <ExternalLink
              size={14}
              className="ml-auto shrink-0 text-gray-300 transition group-hover:text-emerald-600"
            />
          </a>
        </div>

        {/* LOGOUT SIDEBAR */}
        <button
          onClick={onLogout}
          className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-red-500 transition hover:bg-red-50"
        >
          <LogOut size={19} />
          Logout
        </button>
      </div>
    </aside>
  );
}

// ==============================
// HEADER DASHBOARD
// ==============================

function Header({ onRefresh, loading, onLogout, username }) {
  return (
    <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <p className="text-sm text-gray-500">{getTodayDate()}</p>

        <h2 className="mt-1 text-2xl font-bold tracking-tight text-gray-900">
          Dashboard
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Ringkasan kondisi keuanganmu hari ini.
        </p>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={onRefresh}
          disabled={loading}
          title="Refresh data"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50"
        >
          {loading ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <RefreshCw size={18} />
          )}
        </button>

        <button
          title="Cari"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
        >
          <Search size={18} />
        </button>

        <button
          title="Notifikasi"
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
        >
          <Bell size={18} />
        </button>

        <div className="flex items-center gap-2 rounded-xl border border-gray-100 bg-white p-1.5 pr-2 sm:pr-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
            {(username || "Y").charAt(0).toUpperCase()}
          </div>

          <span className="hidden max-w-24 truncate text-sm font-medium text-gray-700 sm:block">
            {username || "Yudis"}
          </span>

          <button
            onClick={onLogout}
            title="Logout"
            className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}

// ==============================
// KARTU SALDO
// ==============================

function BalanceCard({ balance, onAddTransaction, onViewReports }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 p-6 text-white shadow-lg shadow-emerald-900/10 sm:p-8">
      <div className="absolute -right-14 -top-20 h-64 w-64 rounded-full border border-white/10" />
      <div className="absolute -right-5 -top-12 h-48 w-48 rounded-full border border-white/10" />

      <div className="relative">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-emerald-100">Saldo tersedia</p>

          <div className="rounded-lg bg-white/10 p-2">
            <Wallet size={20} />
          </div>
        </div>

        <h3 className="mt-4 break-words text-3xl font-bold tracking-tight sm:text-4xl">
          {formatRupiah(balance)}
        </h3>

        <p className="mt-2 text-sm text-emerald-100">
          Saldo dari pemasukan dikurangi pengeluaran dan setoran tabungan.
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          <button
            onClick={onAddTransaction}
            className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-50"
          >
            <Plus size={17} />
            Tambah transaksi
          </button>

          <button
            onClick={onViewReports}
            className="flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20"
          >
            <ArrowUpRight size={17} />
            Lihat laporan
          </button>
        </div>
      </div>
    </div>
  );
}

// ==============================
// KARTU RINGKASAN
// ==============================

function SummaryCards({ summary, monthly }) {
  const cards = [
    {
      title: "Total Pemasukan",
      amount: summary.total_income,
      icon: TrendingUp,
      color: "bg-emerald-50 text-emerald-600",
      subtitle: `Bulan ini: ${formatRupiah(monthly.income)}`,
    },
    {
      title: "Total Pengeluaran",
      amount: summary.total_expense,
      icon: TrendingDown,
      color: "bg-rose-50 text-rose-600",
      subtitle: `Bulan ini: ${formatRupiah(monthly.expense)}`,
    },
    {
      title: "Total Tabungan",
      amount: summary.total_savings,
      icon: PiggyBank,
      color: "bg-blue-50 text-blue-600",
      subtitle: `Setoran bulan ini: ${formatRupiah(monthly.savings_deposit)}`,
    },
  ];

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.title}
            className="min-w-0 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex min-w-0 items-center gap-2">
              <p className="min-w-0 flex-1 text-sm leading-5 text-gray-500">
                {card.title}
              </p>

              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${card.color}`}
              >
                <Icon size={15} />
              </div>
            </div>

            <div className="mt-3 min-w-0 overflow-hidden">
              <h3 className="whitespace-nowrap text-base font-bold leading-snug tracking-tight text-gray-900 sm:text-[17px]">
                {formatRupiah(card.amount)}
              </h3>
            </div>

            <p className="mt-3 min-h-8 break-words text-xs leading-5 text-gray-400">
              {card.subtitle}
            </p>
          </div>
        );
      })}
    </div>
  );
}

// ==============================
// GRAFIK KEUANGAN
// ==============================

function FinanceChart({ chartData = [] }) {
  const maxValue = Math.max(
    1,
    ...chartData.flatMap((item) => [
      Number(item.income || 0),
      Number(item.expense || 0),
    ]),
  );

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h3 className="font-semibold text-gray-900">Ringkasan keuangan</h3>

        <p className="mt-1 text-sm text-gray-500">
          Pemasukan dan pengeluaran 6 bulan terakhir
        </p>
      </div>

      <div className="mt-6 flex items-center gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          Pemasukan
        </span>

        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />
          Pengeluaran
        </span>
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-56 items-center justify-center text-sm text-gray-400">
          Belum ada data grafik.
        </div>
      ) : (
        <div className="mt-6 flex h-56 items-end justify-between gap-2 border-b border-gray-100 px-1 sm:gap-4">
          {chartData.map((data, index) => {
            const incomeHeight = (Number(data.income || 0) / maxValue) * 100;

            const expenseHeight = (Number(data.expense || 0) / maxValue) * 100;

            return (
              <div
                key={`${data.month}-${data.year}-${index}`}
                className="flex h-full flex-1 flex-col items-center justify-end"
              >
                <div className="mb-1 text-center text-[9px] text-gray-400 sm:text-[10px]">
                  {data.income > 0 || data.expense > 0 ? `${data.year}` : ""}
                </div>

                <div className="flex h-full w-full items-end justify-center gap-1 sm:gap-2">
                  <div
                    title={`Pemasukan: ${formatRupiah(data.income)}`}
                    className="w-3/12 max-w-7 rounded-t-md bg-emerald-500 transition hover:bg-emerald-600 sm:w-5/12"
                    style={{
                      height: `${Math.max(
                        incomeHeight,
                        data.income > 0 ? 2 : 0,
                      )}%`,
                    }}
                  />

                  <div
                    title={`Pengeluaran: ${formatRupiah(data.expense)}`}
                    className="w-3/12 max-w-7 rounded-t-md bg-orange-400 transition hover:bg-orange-500 sm:w-5/12"
                    style={{
                      height: `${Math.max(
                        expenseHeight,
                        data.expense > 0 ? 2 : 0,
                      )}%`,
                    }}
                  />
                </div>

                <span className="py-3 text-xs text-gray-400">{data.month}</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ==============================
// TRANSAKSI TERBARU
// ==============================

function Transactions({ transactions = [], loading }) {
  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-900">Transaksi terbaru</h3>

          <p className="mt-1 text-sm text-gray-500">
            Aktivitas keuangan terakhir
          </p>
        </div>

        <NavLink
          to="/transactions"
          className="text-sm font-medium text-emerald-600 hover:text-emerald-700"
        >
          Lihat semua
        </NavLink>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-400">
          <LoaderCircle size={18} className="animate-spin" />
          Memuat transaksi...
        </div>
      ) : transactions.length === 0 ? (
        <div className="py-10 text-center text-sm text-gray-400">
          Belum ada transaksi.
        </div>
      ) : (
        <div className="mt-5 divide-y divide-gray-100">
          {transactions.map((transaction) => {
            const type = transaction.type;

            const categoryName =
              transaction.category_name ||
              transaction.category?.name ||
              transaction.category ||
              (type === "income" ? "Pemasukan" : "Pengeluaran");

            const Icon = getTransactionIcon(categoryName, type);
            const isIncome = type === "income";

            return (
              <div
                key={transaction.id}
                className="flex items-center justify-between gap-3 py-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${getTransactionColor(type)}`}
                  >
                    <Icon size={18} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-800">
                      {transaction.description ||
                        (isIncome ? "Pemasukan" : "Pengeluaran")}
                    </p>

                    <p className="mt-1 truncate text-xs text-gray-400">
                      {categoryName} ·{" "}
                      {formatDate(transaction.transaction_date)}
                    </p>
                  </div>
                </div>

                <p
                  className={`shrink-0 text-sm font-semibold ${
                    isIncome ? "text-emerald-600" : "text-gray-800"
                  }`}
                >
                  {isIncome ? "+" : "-"} {formatRupiah(transaction.amount)}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ==============================
// AKSI CEPAT
// ==============================

function QuickActions({ onIncome, onExpense, onSavings, onOther }) {
  const actions = [
    {
      label: "Pemasukan",
      icon: ArrowDownLeft,
      color: "bg-emerald-100 text-emerald-700",
      hover: "hover:border-emerald-200 hover:bg-emerald-50",
      action: onIncome,
    },
    {
      label: "Pengeluaran",
      icon: ArrowUpRight,
      color: "bg-rose-100 text-rose-700",
      hover: "hover:border-rose-200 hover:bg-rose-50",
      action: onExpense,
    },
    {
      label: "Tabungan",
      icon: PiggyBank,
      color: "bg-blue-100 text-blue-700",
      hover: "hover:border-blue-200 hover:bg-blue-50",
      action: onSavings,
    },
    {
      label: "Lainnya",
      icon: MoreHorizontal,
      color: "bg-gray-100 text-gray-700",
      hover: "hover:bg-gray-50",
      action: onOther,
    },
  ];

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <h3 className="font-semibold text-gray-900">Aksi cepat</h3>

      <p className="mt-1 text-sm text-gray-500">Catat aktivitas keuangan</p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.label}
              onClick={action.action}
              className={`flex flex-col items-start gap-3 rounded-xl border border-gray-100 p-4 transition ${action.hover}`}
            >
              <div className={`rounded-lg p-2 ${action.color}`}>
                <Icon size={20} />
              </div>

              <span className="text-sm font-medium text-gray-700">
                {action.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// ==============================
// DASHBOARD
// ==============================

function DashboardPage({ username, onLogout }) {
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchDashboard() {
    try {
      setLoading(true);
      setError("");

      const [summaryResponse, transactionResponse, categoryResponse] =
        await Promise.all([
          getDashboardSummary(),
          getTransactions({
            limit: 5,
            offset: 0,
          }),
          getCategories(),
        ]);

      const transactionList = Array.isArray(transactionResponse)
        ? transactionResponse
        : transactionResponse.items || transactionResponse.data || [];

      const categories = Array.isArray(categoryResponse)
        ? categoryResponse
        : categoryResponse.items || categoryResponse.data || [];

      const enrichedTransactions = transactionList.map((transaction) => {
        const category = categories.find(
          (item) => Number(item.id) === Number(transaction.category_id),
        );

        return {
          ...transaction,
          category_name:
            category?.name ||
            transaction.category_name ||
            transaction.category?.name ||
            "",
        };
      });

      setDashboardData(summaryResponse);
      setTransactions(enrichedTransactions);
    } catch (err) {
      setError(err.message || "Gagal memuat Dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDashboard();
  }, []);

  const summary = dashboardData?.summary || {};
  const monthly = dashboardData?.monthly || {};
  const chartData = dashboardData?.chart || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <Header
        onRefresh={fetchDashboard}
        loading={loading}
        onLogout={onLogout}
        username={username}
      />

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}

          <button
            onClick={fetchDashboard}
            className="ml-3 font-semibold underline"
          >
            Coba lagi
          </button>
        </div>
      )}

      {loading && !dashboardData ? (
        <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
          <LoaderCircle size={22} className="animate-spin" />
          Mengambil data Dashboard...
        </div>
      ) : (
        <>
          <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
            <BalanceCard
              balance={summary.available_balance}
              onAddTransaction={() => navigate("/transactions")}
              onViewReports={() => navigate("/reports")}
            />

            <SummaryCards summary={summary} monthly={monthly} />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
            <FinanceChart chartData={chartData} />

            <QuickActions
              onIncome={() => navigate("/transactions")}
              onExpense={() => navigate("/transactions")}
              onSavings={() => navigate("/savings")}
              onOther={() => navigate("/transactions")}
            />
          </div>

          <div className="mt-6">
            <Transactions transactions={transactions} loading={loading} />
          </div>

          <div className="mt-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                <Wallet size={20} />
              </div>

              <div>
                <p className="text-sm text-gray-500">Total seluruh keuangan</p>

                <h3 className="mt-1 text-xl font-bold text-gray-900">
                  {formatRupiah(summary.total_finances)}
                </h3>

                <p className="mt-1 text-xs text-gray-400">
                  Saldo tersedia + saldo tabungan
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      <footer className="py-8 text-center text-xs text-gray-400">
        © 2026 Yudis Finance · Kelola keuangan dengan lebih baik
      </footer>
    </div>
  );
}

// ==============================
// APP UTAMA / AUTH / ROUTING
// ==============================

function App() {
  const [authStatus, setAuthStatus] = useState("checking");
  const [username, setUsername] = useState("");

  // CEK AUTHENTICATION SAAT APLIKASI DIBUKA
  useEffect(() => {
    let mounted = true;

    async function checkAuthentication() {
      if (!isAuthenticated()) {
        if (mounted) {
          setAuthStatus("unauthenticated");
          setUsername("");
        }

        return;
      }

      try {
        const user = await getCurrentUser();

        if (mounted) {
          setUsername(user.username || "");
          setAuthStatus("authenticated");
        }
      } catch {
        logout();

        if (mounted) {
          setUsername("");
          setAuthStatus("unauthenticated");
        }
      }
    }

    checkAuthentication();

    // Listener token invalid atau expired
    const handleUnauthorized = () => {
      logout();
      setUsername("");
      setAuthStatus("unauthenticated");
    };

    window.addEventListener("yudis-finance-unauthorized", handleUnauthorized);

    return () => {
      mounted = false;

      window.removeEventListener(
        "yudis-finance-unauthorized",
        handleUnauthorized,
      );
    };
  }, []);

  // LOGIN BERHASIL
  async function handleLoginSuccess() {
    try {
      const user = await getCurrentUser();

      setUsername(user.username || "");
      setAuthStatus("authenticated");
    } catch {
      logout();
      setUsername("");
      setAuthStatus("unauthenticated");
    }
  }

  // LOGOUT
  function handleLogout() {
    logout();
    setUsername("");
    setAuthStatus("unauthenticated");
  }

  // LOADING PEMERIKSAAN LOGIN
  if (authStatus === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <LoaderCircle size={32} className="animate-spin text-emerald-600" />

          <p className="text-sm">Memeriksa sesi login...</p>
        </div>
      </div>
    );
  }

  // BELUM LOGIN
  if (authStatus !== "authenticated") {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  // SUDAH LOGIN
  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar onLogout={handleLogout} username={username} />

      <main className="min-h-screen lg:ml-64">
        <Routes>
          <Route
            path="/"
            element={
              <DashboardPage username={username} onLogout={handleLogout} />
            }
          />

          <Route path="/transactions" element={<RealTransactionsPage />} />

          <Route path="/savings" element={<RealSavingsPage />} />

          <Route path="/reports" element={<ReportsPage />} />

          <Route path="/categories" element={<CategoriesPage />} />

          <Route path="/settings" element={<SettingsPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
