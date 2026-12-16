import { useEffect, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import {
  LayoutDashboard,
  ShoppingBag,
  TrendingUp,
  Search,
  RefreshCw,
  CircleDollarSign,
  ClipboardList,
  AlertCircle,
  LogOut,
  ShieldCheck,
  UserCircle,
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

/* ============================================================
   Constantes
   ============================================================ */

const API_URL = "http://127.0.0.1:8000";
const PAGE_SIZE = 10;
const ORDER_STATUSES = ["Completada", "Activa", "Cancelada", "Borrador"];

/* ============================================================
   Utilidades de formato
   ============================================================ */

const currency = (value) =>
  new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
    maximumFractionDigits: 0,
  }).format(value || 0);

const number = (value) => new Intl.NumberFormat("es-PE").format(value || 0);

const thousands = (value) => `S/${(value / 1000).toFixed(0)}k`;

/* ============================================================
   Componentes X
   ============================================================ */

function MetricCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
          <Icon size={21} />
        </div>
      </div>
      <p className="mt-4 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
    </div>
  );
}

function Panel({ title, subtitle, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

/* ============================================================
   Pantalla de login
   ============================================================ */

function LoginScreen({ onSuccess, onError, loading, error }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white">
          <ShoppingBag size={32} />
        </div>

        <h1 className="mt-5 text-2xl font-bold text-slate-900">SalesControl</h1>
        <p className="mt-2 text-sm text-slate-500">
          Sistema de gestión y análisis comercial
        </p>

        <div className="my-8 border-t border-slate-100" />

        <h2 className="text-lg font-semibold text-slate-800">Bienvenido</h2>
        <p className="mb-6 mt-2 text-sm text-slate-500">
          Inicia sesión con tu cuenta de Google para acceder al dashboard.
        </p>

        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={onSuccess}
            onError={onError}
            text="signin_with"
            shape="rectangular"
            theme="outline"
            size="large"
          />
        </div>

        {loading && (
          <p className="mt-4 text-sm text-blue-600">Verificando tu cuenta...</p>
        )}

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <p className="mt-8 text-xs text-slate-400">
          Acceso protegido mediante Google Authentication
        </p>
      </div>
    </div>
  );
}

function LoadingScreen() {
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

/* ============================================================
   Layout: barra lateral y encabezado
   ============================================================ */

function Sidebar() {
  return (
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
        <p className="text-xs text-slate-400">Datos comerciales</p>
        <p className="mt-2 text-sm font-medium text-slate-700">
          Periodo: Enero - Mayo 2026
        </p>
      </div>

      <div className="absolute bottom-6 left-6 right-6">
        <p className="text-xs text-slate-400">Panel de gestión comercial</p>
      </div>
    </aside>
  );
}

function Header({ user, onRefresh, onLogout }) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 md:px-8">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Dashboard comercial</h1>
        <p className="text-xs text-slate-500">
          Resumen general de ventas y pedidos
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 sm:flex">
          {user.picture ? (
            <img
              src={user.picture}
              alt="Foto de perfil"
              className="h-9 w-9 rounded-full"
            />
          ) : (
            <UserCircle size={32} className="text-slate-400" />
          )}
          <div>
            <p className="text-sm font-semibold text-slate-800">{user.name}</p>
            <p className="text-xs text-slate-500">
              {user.role === "admin" ? "Administrador" : "Solo lectura"}
            </p>
          </div>
        </div>

        <button
          onClick={onRefresh}
          className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          <span className="hidden sm:inline">Actualizar</span>
        </button>

        <button
          onClick={onLogout}
          title="Cerrar sesión"
          className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={16} />
          <span className="hidden sm:inline">Salir</span>
        </button>
      </div>
    </header>
  );
}

/* ============================================================
   Secciones del dashboard
   ============================================================ */

function SummaryCards({ summary }) {
  return (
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
  );
}

function MonthlySalesChart({ data }) {
  return (
    <Panel
      title="Evolución mensual de ventas"
      subtitle="Importe total registrado por mes"
    >
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={thousands} />
            <Tooltip formatter={(value) => [currency(value), "Ventas"]} />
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
  );
}

function SellersChart({ data }) {
  return (
    <Panel
      title="Ventas por vendedor"
      subtitle="Comparación de ventas acumuladas"
    >
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={thousands} />
            <YAxis
              type="category"
              dataKey="vendedor"
              width={90}
              tick={{ fontSize: 12 }}
            />
            <Tooltip formatter={(value) => [currency(value), "Ventas"]} />
            <Bar dataKey="ventas" fill="#3b82f6" radius={[0, 5, 5, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

function TopProductsTable({ products }) {
  return (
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
                  <span className="mr-2 text-slate-400">{index + 1}.</span>
                  {product.producto}
                </td>
                <td className="px-3 py-3 text-slate-500">{product.sku}</td>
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
  );
}

function OrdersPanel({
  orders,
  total,
  page,
  search,
  status,
  onSearchChange,
  onStatusChange,
  onSearch,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <Panel
      title="Consulta de pedidos"
      subtitle="Busca pedidos por código, cliente o vendedor"
    >
      <form onSubmit={onSearch} className="mb-5 flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Buscar pedido, cliente o vendedor..."
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
        >
          <option value="">Todos los estados</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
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
                <td className="px-3 py-3 text-slate-500">{order.fecha || "-"}</td>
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
                <td colSpan="6" className="px-3 py-8 text-center text-slate-500">
                  No se encontraron pedidos.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500">
          {number(total)} pedidos encontrados
        </p>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
          >
            Anterior
          </button>

          <span className="text-sm text-slate-600">
            Página {page} de {totalPages}
          </span>

          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>
      </div>
    </Panel>
  );
}

function AdminUsersPanel({ users, currentUserId, loading, onRefresh, onChangeRole }) {
  return (
    <Panel
      title="Administración de usuarios"
      subtitle="Gestiona los permisos de acceso al sistema."
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <ShieldCheck size={18} className="text-blue-600" />
          Gestión exclusiva de administradores
        </div>

        <button
          onClick={onRefresh}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
        >
          <RefreshCw size={15} className="mr-2 inline" />
          Actualizar
        </button>
      </div>

      {loading ? (
        <p className="py-5 text-center text-sm text-slate-500">
          Cargando usuarios...
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="px-3 py-3">Usuario</th>
                <th className="px-3 py-3">Correo</th>
                <th className="px-3 py-3">Rol</th>
              </tr>
            </thead>
            <tbody>
              {users.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-slate-100 last:border-0"
                >
                  <td className="px-3 py-3 font-medium text-slate-800">
                    {item.name || "Sin nombre"}
                  </td>
                  <td className="px-3 py-3 text-slate-500">{item.email}</td>
                  <td className="px-3 py-3">
                    <select
                      value={item.role}
                      disabled={item.id === currentUserId}
                      onChange={(event) => onChangeRole(item.id, event.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100"
                    >
                      <option value="admin">Admin</option>
                      <option value="readonly">Solo lectura</option>
                    </select>
                  </td>
                </tr>
              ))}

              {users.length === 0 && (
                <tr>
                  <td colSpan="3" className="py-5 text-center text-slate-500">
                    No hay usuarios registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

/* ============================================================
   App
   ============================================================ */

function App() {
  /* ---------- Estado: autenticación ---------- */
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  /* ---------- Estado: datos del dashboard ---------- */
  const [summary, setSummary] = useState(null);
  const [months, setMonths] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [products, setProducts] = useState([]);

  /* ---------- Estado: pedidos ---------- */
  const [orders, setOrders] = useState([]);
  const [orderTotal, setOrderTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  /* ---------- Estado: administración ---------- */
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);

  /* ---------- Estado: UI ---------- */
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* ---------- API ---------- */

  async function fetchJSON(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `Error ${response.status}`);
    }

    return response.json();
  }

  /* ---------- Autenticación ---------- */

  async function handleGoogleSuccess(credentialResponse) {
    setAuthLoading(true);
    setAuthError("");

    try {
      const response = await fetch(`${API_URL}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: credentialResponse.credential }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "No se pudo iniciar sesión.");
      }

      setUser(data.usuario);
      setToken(credentialResponse.credential);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    setUser(null);
    setToken(null);
    setSummary(null);
    setMonths([]);
    setSellers([]);
    setProducts([]);
    setOrders([]);
    setAdminUsers([]);
    setError("");
    setAuthError("");
  }

  /* ---------- Dashboard y pedidos ---------- */

  async function loadOrders(targetPage = page) {
    const params = new URLSearchParams({
      pagina: String(targetPage),
      limite: String(PAGE_SIZE),
    });

    if (search.trim()) params.set("buscar", search.trim());
    if (status) params.set("estado", status);

    const data = await fetchJSON(`${API_URL}/pedidos?${params.toString()}`);

    setOrders(data.pedidos);
    setOrderTotal(data.total);
    setPage(targetPage);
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

  /* ---------- Administración de usuarios ---------- */

  async function loadAdminUsers() {
    setAdminLoading(true);

    try {
      const data = await fetchJSON(`${API_URL}/admin/users`);
      setAdminUsers(data);
    } catch (err) {
      setError("No se pudo cargar la lista de usuarios.");
      console.error(err);
    } finally {
      setAdminLoading(false);
    }
  }

  async function changeUserRole(userId, newRole) {
    try {
      await fetchJSON(`${API_URL}/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });

      await loadAdminUsers();
    } catch (err) {
      setError(err.message || "No se pudo actualizar el rol.");
    }
  }

  /* ---------- Efectos ---------- */

  useEffect(() => {
    if (token && user) {
      loadDashboard();
    }
  }, [token, user]);

  useEffect(() => {
    if (token && user?.role === "admin") {
      loadAdminUsers();
    } else {
      setAdminUsers([]);
    }
  }, [token, user?.role]);

  /* ---------- Render ---------- */

  if (!user) {
    return (
      <LoginScreen
        onSuccess={handleGoogleSuccess}
        onError={() =>
          setAuthError("No se pudo completar el inicio de sesión con Google.")
        }
        loading={authLoading}
        error={authError}
      />
    );
  }

  if (loading && !summary) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen">
      <Sidebar />

      <main className="lg:ml-64">
        <Header user={user} onRefresh={loadDashboard} onLogout={handleLogout} />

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

          {summary && <SummaryCards summary={summary} />}

          <div className="grid gap-6 xl:grid-cols-2">
            <MonthlySalesChart data={months} />
            <SellersChart data={sellers} />
          </div>

          <TopProductsTable products={products} />

          <OrdersPanel
            orders={orders}
            total={orderTotal}
            page={page}
            search={search}
            status={status}
            onSearchChange={setSearch}
            onStatusChange={setStatus}
            onSearch={handleSearch}
            onPageChange={changePage}
          />

          {user.role === "admin" && (
            <AdminUsersPanel
              users={adminUsers}
              currentUserId={user.id}
              loading={adminLoading}
              onRefresh={loadAdminUsers}
              onChangeRole={changeUserRole}
            />
          )}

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