import { useState } from "react";
import {
  Wallet,
  LockKeyhole,
  UserRound,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import { login } from "../services/authService";

export default function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      await login(username.trim(), password);

      if (onLoginSuccess) {
        onLoginSuccess();
      }
    } catch (err) {
      setError(err.message || "Login gagal. Periksa kembali data Anda.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f7f5] px-4 py-8">
      <div className="w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-emerald-900/5 border border-gray-100">
        <div className="grid md:grid-cols-2">
          {/* PANEL KIRI */}
          <div className="hidden md:flex flex-col justify-between bg-[#123b2b] p-10 text-white relative overflow-hidden">
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-emerald-400/10" />
            <div className="absolute -bottom-24 -left-20 h-80 w-80 rounded-full bg-emerald-300/10" />

            <div className="relative z-10">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400 text-[#123b2b]">
                  <Wallet size={25} />
                </div>

                <div>
                  <h1 className="text-xl font-bold">Yudis Finance</h1>
                  <p className="text-xs text-emerald-100/70">
                    Personal Finance Management
                  </p>
                </div>
              </div>

              <div className="mt-20">
                <h2 className="text-4xl font-bold leading-tight">
                  Kelola uangmu,
                  <br />
                  <span className="text-emerald-300">raih tujuanmu.</span>
                </h2>

                <p className="mt-5 max-w-sm text-sm leading-7 text-emerald-50/75">
                  Pantau pemasukan, pengeluaran, tabungan, dan kondisi
                  keuanganmu dalam satu tempat.
                </p>
              </div>
            </div>

            <div className="relative z-10 flex items-center gap-2 text-sm text-emerald-100/70">
              <ShieldCheck size={18} />
              <span>Privat dan terlindungi</span>
            </div>
          </div>

          {/* PANEL KANAN */}
          <div className="flex items-center justify-center px-6 py-10 sm:px-10 md:px-12">
            <div className="w-full max-w-md">
              {/* LOGO MOBILE */}
              <div className="mb-8 flex items-center gap-3 md:hidden">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#123b2b] text-white">
                  <Wallet size={24} />
                </div>

                <div>
                  <h1 className="text-xl font-bold text-gray-900">
                    Yudis Finance
                  </h1>
                  <p className="text-xs text-gray-500">
                    Personal Finance Management
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-emerald-700">
                  WELCOME BACK
                </p>

                <h2 className="mt-2 text-3xl font-bold text-gray-900">
                  Selamat datang!
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  Silakan login untuk mengakses keuanganmu.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                {/* USERNAME */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Username
                  </label>

                  <div className="relative">
                    <UserRound
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Masukkan username"
                      autoComplete="username"
                      required
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </div>
                </div>

                {/* PASSWORD */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Password
                  </label>

                  <div className="relative">
                    <LockKeyhole
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password"
                      autoComplete="current-password"
                      required
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-12 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                      aria-label={
                        showPassword
                          ? "Sembunyikan password"
                          : "Tampilkan password"
                      }
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {/* ERROR */}
                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                    {error}
                  </div>
                )}

                {/* LOGIN BUTTON */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#176b45] py-3.5 font-semibold text-white transition hover:bg-[#125638] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    "Memproses login..."
                  ) : (
                    <>
                      Login
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-7 flex items-start gap-2 rounded-xl bg-emerald-50 p-3.5">
                <ShieldCheck
                  size={18}
                  className="mt-0.5 shrink-0 text-emerald-700"
                />

                <p className="text-xs leading-5 text-emerald-800">
                  Akun ini hanya untuk penggunaan pribadi. Jangan bagikan
                  username dan password kepada orang lain.
                </p>
              </div>

              <p className="mt-8 text-center text-xs text-gray-400">
                © {new Date().getFullYear()} Yudis Finance
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
