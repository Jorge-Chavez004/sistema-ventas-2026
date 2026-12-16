
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  TrendingUp,
  Search,
  RefreshCw,
  Package,
  CircleDollarSign,
  ClipboardList,
  AlertCircle,
} from "lucide-react";

import {
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  LineChart,
  Line,
} from "recharts";

const API_URL = "http://127.0.0.1:8000";

const currency = (value) =>
  new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
    maximumFractionDigits: 0,
  }).format(value || 0);

const number = (value) =>
  new Intl.NumberFormat("es-PE").format(value || 0);

function MetricCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
    </div>
  );
}

function Panel({ title, subtitle, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function App() {
  const [summary, setSummary] = useState(null);
  const [months, setMonths] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [orderTotal, setOrderTotal] = useState(0);
  const [page, setPage] = useState(1);

  async function fetchJSON(url) {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const [summaryData, monthData, sellerData, productData] =
        await Promise.all([
          fetchJSON(`${API_URL}/dashboard/resumen`),
          fetchJSON(`${API_URL}/dashboard/meses`),
          fetchJSON(`${API_URL}/dashboard/vendedores`),
          fetchJSON(`${API_URL}/dashboard/productos?limit=10`),
        ]);

      setSummary(summaryData);
      setMonths(monthData);
      setSellers(sellerData);
      setProducts(productData);

      await loadOrders(1);
    } catch (err) {
      setError(
        "No se pudo conectar con el servidor. Verifica que FastAPI esté ejecutándose."
      );
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadOrders(targetPage = page) {
    const params = new URLSearchParams({
      pagina: String(targetPage),
      limite: "10",
    });

    if (search.trim()) params.set("buscar", search.trim());
    if (status) params.set("estado", status);

    const data = await fetchJSON(
      `${API_URL}/pedidos?${params.toString()}`
    );

    setOrders(data.pedidos);
    setOrderTotal(data.total);
    setPage(targetPage);
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleSearch(event) {
    event.preventDefault();

    try {
      setLoading(true);
      await loadOrders(1);
    } catch (err) {
      setError("No se pudo realizar la búsqueda de pedidos.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function changePage(newPage) {
    try {
      setLoading(true);
      await loadOrders(newPage);
    } catch (err) {
      setError("No se pudo cargar la página solicitada.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(orderTotal / 10));

  if (loading && !summary) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto animate-spin text-blue-600" size={32} />
          <p className="mt-3 text-sm text-slate-500">
            Cargando información comercial...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <aside className="fixed hidden h-screen w-64 border-r border-slate-200 bg-white p-6 lg:block">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-2 text-white">
            <ShoppingBag size={23} />
          </div>
          <div>
            <h1 className="font-bold text-slate-900">SalesControl</h1>
            <p className="text-xs text-slate-500">Sistema de ventas</p>
          </div>
        </div>

        <div className="mt-12">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Principal
          </p>

          <div className="flex items-center gap-3 rounded-lg bg-blue-50 px-3 py-3 font-medium text-blue-700">
            <LayoutDashboard size={19} />
            Dashboard
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-5">
          <p className="text-xs text-slate-400">
            Datos comerciales
          </p>
          <p className="mt-2 text-sm font-medium text-slate-700">
            Periodo: Enero - Mayo 2026
          </p>
        </div>

        <div className="absolute bottom-6 left-6 right-6">
          <p className="text-xs text-slate-400">
            Panel de gestión comercial
          </p>
        </div>
      </aside>

      <main className="lg:ml-64">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 md:px-8">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Dashboard comercial
            </h1>
            <p className="text-xs text-slate-500">
              Resumen general de ventas y pedidos
            </p>
          </div>

          <button
            onClick={loadDashboard}
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </header>

        <div className="space-y-6 p-5 md:p-8">
          {error && (
            <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={20} />
              {error}
            </div>
          )}

          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Resumen de rendimiento
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Indicadores consolidados de los archivos comerciales.
            </p>
          </div>

          {summary && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                title="Ventas totales"
                value={currency(summary.ventas_totales)}
                subtitle="Importe registrado en Control"
                icon={CircleDollarSign}
              />

              <MetricCard
                title="Pedidos en Control"
                value={number(summary.pedidos_control)}
                subtitle="Códigos únicos registrados"
                icon={ClipboardList}
              />

              <MetricCard
                title="Pedidos en Detalle"
                value={number(summary.pedidos_detalle)}
                subtitle="Pedidos agrupados por código"
                icon={ShoppingBag}
              />

              <MetricCard
                title="Pedidos relacionados"
                value={number(summary.pedidos_relacionados)}
                subtitle="Coinciden con el Control"
                icon={TrendingUp}
              />
            </div>
          )}

          <div className="grid gap-6 xl:grid-cols-2">
            <Panel
              title="Evolución mensual de ventas"
              subtitle="Importe total registrado por mes"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={months}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value) =>
                        `S/${(value / 1000).toFixed(0)}k`
                      }
                    />
                    <Tooltip
                      formatter={(value) => [currency(value), "Ventas"]}
                    />
                    <Line
                      type="monotone"
                      dataKey="ventas"
                      stroke="#2563eb"
                      strokeWidth={3}
                      dot={{ r: 5 }}
                      activeDot={{ r: 7 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel
              title="Ventas por vendedor"
              subtitle="Comparación de ventas acumuladas"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sellers} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value) =>
                        `S/${(value / 1000).toFixed(0)}k`
                      }
                    />
                    <YAxis
                      type="category"
                      dataKey="vendedor"
                      width={90}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(value) => [currency(value), "Ventas"]}
                    />
                    <Bar
                      dataKey="ventas"
                      fill="#3b82f6"
                      radius={[0, 5, 5, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>

          <Panel
            title="Top 10 productos más vendidos"
            subtitle="Ranking calculado con pedidos completados"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="px-3 py-3">Producto</th>
                    <th className="px-3 py-3">SKU</th>
                    <th className="px-3 py-3 text-right">Unidades</th>
                    <th className="px-3 py-3 text-right">Ventas</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product, index) => (
                    <tr
                      key={`${product.sku}-${product.producto}`}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                    >
                      <td className="max-w-xs px-3 py-3 font-medium text-slate-800">
                        <span className="mr-2 text-slate-400">
                          {index + 1}.
                        </span>
                        {product.producto}
                      </td>
                      <td className="px-3 py-3 text-slate-500">
                        {product.sku}
                      </td>
                      <td className="px-3 py-3 text-right font-medium">
                        {number(product.unidades)}
                      </td>
                      <td className="px-3 py-3 text-right font-medium">
                        {currency(product.ventas)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel
            title="Consulta de pedidos"
            subtitle="Busca pedidos por código, cliente o vendedor"
          >
            <form
              onSubmit={handleSearch}
              className="mb-5 flex flex-col gap-3 md:flex-row"
            >
              <div className="relative flex-1">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar pedido, cliente o vendedor..."
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="">Todos los estados</option>
                <option value="Completada">Completada</option>
                <option value="Activa">Activa</option>
                <option value="Cancelada">Cancelada</option>
                <option value="Borrador">Borrador</option>
              </select>

              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Buscar
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="px-3 py-3">Pedido</th>
                    <th className="px-3 py-3">Fecha</th>
                    <th className="px-3 py-3">Cliente</th>
                    <th className="px-3 py-3">Vendedor</th>
                    <th className="px-3 py-3">Estado</th>
                    <th className="px-3 py-3 text-right">Total</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.pedido_norm}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                    >
                      <td className="px-3 py-3 font-medium text-blue-700">
                        {order.pedido}
                      </td>
                      <td className="px-3 py-3 text-slate-500">
                        {order.fecha || "-"}
                      </td>
                      <td className="px-3 py-3">{order.cliente || "-"}</td>
                      <td className="px-3 py-3">{order.vendedor || "-"}</td>
                      <td className="px-3 py-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {order.estado || "Sin estado"}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-medium">
                        {currency(order.total_detalle)}
                      </td>
                    </tr>
                  ))}

                  {orders.length === 0 && (
                    <tr>
                      <td
                        colSpan="6"
                        className="px-3 py-8 text-center text-slate-500"
                      >
                        No se encontraron pedidos.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-sm text-slate-500">
                {number(orderTotal)} pedidos encontrados
              </p>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => changePage(page - 1)}
                  disabled={page <= 1}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Anterior
                </button>

                <span className="text-sm text-slate-600">
                  Página {page} de {totalPages}
                </span>

                <button
                  onClick={() => changePage(page + 1)}
                  disabled={page >= totalPages}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Siguiente
                </button>
              </div>
            </div>
          </Panel>

          <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 py-5 text-xs text-slate-400 sm:flex-row">
            <p>SalesControl · Sistema de ventas 2026</p>
            <p>Información comercial: enero - mayo 2026</p>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
