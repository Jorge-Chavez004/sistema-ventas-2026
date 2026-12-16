from contextlib import asynccontextmanager
from functools import lru_cache

import pandas as pd
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from auth import (
    get_connection,
    get_current_user,
    init_auth_db,
    register_or_get_user,
    require_admin,
    verify_google_token,
)
from data_loader import (
    MONTH_ORDER,
    load_control_orders,
    load_control_totals,
    load_detail,
    load_orders,
    load_top_products,
    normalize_order,
)

# ============================================================
# Constantes
# ============================================================

VALID_ROLES = ("admin", "readonly")

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]


# ============================================================
# Aplicación
# ============================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_auth_db()
    yield


app = FastAPI(
    title="Sistema de Ventas 2026",
    description="API para consultar indicadores comerciales y pedidos.",
    version="1.0.0",
    lifespan=lifespan,
)

# Permite que React (puerto 5173) consulte esta API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# Datos y utilidades
# ============================================================

@lru_cache(maxsize=1)
def get_data():
    """
    Carga y procesa los Excel una sola vez.
    Los endpoints reutilizan estos resultados.
    """
    print("Cargando información de los Excel...")

    control_totals = load_control_totals()
    control_orders = load_control_orders()
    detail = load_detail()

    orders = load_orders(detail, control_orders)
    products = load_top_products(detail, limit=100)

    print("Datos cargados correctamente.")

    return {
        "control_totals": control_totals,
        "control_orders": control_orders,
        "detail": detail,
        "orders": orders,
        "products": products,
    }


def clean_value(value):
    """Convierte valores de Pandas/Numpy a tipos compatibles con JSON."""
    if pd.isna(value):
        return None

    if isinstance(value, pd.Timestamp):
        return value.strftime("%Y-%m-%d")

    if hasattr(value, "item"):
        return value.item()

    return value


def clean_record(record: dict) -> dict:
    return {key: clean_value(value) for key, value in record.items()}


def dataframe_records(df):
    """Convierte un DataFrame en una lista de diccionarios JSON."""
    return [clean_record(record) for record in df.to_dict(orient="records")]


def public_user(user: dict) -> dict:
    """Campos del usuario que se pueden exponer al cliente."""
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "picture": user["picture"],
        "role": user["role"],
    }


def contains(series: pd.Series, text: str) -> pd.Series:
    """Búsqueda parcial, sin distinguir mayúsculas."""
    return series.astype(str).str.casefold().str.contains(text, na=False)


def equals(series: pd.Series, text: str) -> pd.Series:
    """Comparación exacta, sin distinguir mayúsculas."""
    return series.astype(str).str.casefold() == text.casefold()


# ============================================================
# Esquemas
# ============================================================

class GoogleLoginRequest(BaseModel):
    credential: str


class RoleUpdateRequest(BaseModel):
    role: str


# ============================================================
# General
# ============================================================

@app.get("/")
def root():
    return {
        "mensaje": "API del Sistema de Ventas 2026",
        "estado": "funcionando",
        "documentacion": "/docs",
    }


# ============================================================
# Autenticación
# ============================================================

@app.post("/auth/google")
def google_login(body: GoogleLoginRequest):
    payload = verify_google_token(body.credential)
    user = register_or_get_user(payload)

    return {
        "mensaje": "Inicio de sesión exitoso.",
        "usuario": public_user(user),
    }


@app.get("/auth/me")
def get_me(user: dict = Depends(get_current_user)):
    return public_user(user)


# ============================================================
# Administración de usuarios
# ============================================================

@app.get("/admin/users")
def list_users(admin: dict = Depends(require_admin)):
    with get_connection() as conn:
        users = conn.execute(
            """
            SELECT id, email, name, picture, role, created_at
            FROM users
            ORDER BY created_at DESC
            """
        ).fetchall()

    return [dict(user) for user in users]


@app.patch("/admin/users/{user_id}/role")
def update_user_role(
    user_id: int,
    body: RoleUpdateRequest,
    admin: dict = Depends(require_admin),
):
    if body.role not in VALID_ROLES:
        raise HTTPException(
            status_code=400,
            detail="El rol debe ser admin o readonly.",
        )

    if user_id == admin["id"]:
        raise HTTPException(
            status_code=400,
            detail="No puedes modificar tu propio rol.",
        )

    with get_connection() as conn:
        target = conn.execute(
            "SELECT id FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()

        if not target:
            raise HTTPException(
                status_code=404,
                detail="Usuario no encontrado.",
            )

        conn.execute(
            "UPDATE users SET role = ? WHERE id = ?",
            (body.role, user_id),
        )

    return {"mensaje": "Rol actualizado correctamente."}


# ============================================================
# Dashboard
# ============================================================

@app.get("/dashboard/resumen")
def dashboard_summary(user: dict = Depends(get_current_user)):
    data = get_data()

    totals = data["control_totals"]
    orders = data["orders"]

    return {
        "ventas_totales": round(float(totals["ventas"].sum()), 2),
        "pedidos_control": int(len(data["control_orders"])),
        "pedidos_detalle": int(orders.shape[0]),
        "pedidos_relacionados": int(orders["coincide_control"].sum()),
        "pedidos_sin_coincidencia": int((~orders["coincide_control"]).sum()),
        "lineas_detalle": int(len(data["detail"])),
    }


@app.get("/dashboard/meses")
def dashboard_months(user: dict = Depends(get_current_user)):
    data = get_data()

    monthly = (
        data["control_totals"]
        .groupby("mes", observed=False)["ventas"]
        .sum()
        .reindex(MONTH_ORDER, fill_value=0)
    )

    return [
        {"mes": month, "ventas": round(float(monthly[month]), 2)}
        for month in MONTH_ORDER
    ]


@app.get("/dashboard/vendedores")
def dashboard_sellers(user: dict = Depends(get_current_user)):
    data = get_data()

    sellers = (
        data["control_totals"]
        .groupby("vendedor")["ventas"]
        .sum()
        .sort_values(ascending=False)
    )

    return [
        {"vendedor": seller, "ventas": round(float(sales), 2)}
        for seller, sales in sellers.items()
    ]


@app.get("/dashboard/productos")
def dashboard_products(
    limit: int = Query(default=10, ge=1, le=100),
    user: dict = Depends(get_current_user),
):
    products = get_data()["products"].head(limit)
    return dataframe_records(products)


@app.get("/dashboard/estados")
def dashboard_status(user: dict = Depends(get_current_user)):
    statuses = get_data()["detail"]["estado"].value_counts(dropna=False)

    return [
        {
            "estado": str(status) if pd.notna(status) else "Sin estado",
            "cantidad": int(quantity),
        }
        for status, quantity in statuses.items()
    ]


# ============================================================
# Pedidos
# ============================================================

@app.get("/pedidos")
def list_orders(
    buscar: str | None = None,
    estado: str | None = None,
    vendedor: str | None = None,
    pagina: int = Query(default=1, ge=1),
    limite: int = Query(default=20, ge=1, le=100),
    user: dict = Depends(get_current_user),
):
    orders = get_data()["orders"].copy()

    # Buscar por código, cliente o vendedor.
    if buscar:
        text = buscar.strip().casefold()
        orders = orders[
            contains(orders["pedido"], text)
            | contains(orders["cliente"], text)
            | contains(orders["vendedor"], text)
        ]

    if estado:
        orders = orders[equals(orders["estado"], estado)]

    if vendedor:
        orders = orders[equals(orders["vendedor"], vendedor)]

    total = len(orders)
    inicio = (pagina - 1) * limite
    result = orders.iloc[inicio : inicio + limite]

    return {
        "total": int(total),
        "pagina": pagina,
        "limite": limite,
        "pedidos": dataframe_records(result),
    }


@app.get("/pedidos/{codigo}")
def get_order(codigo: str, user: dict = Depends(get_current_user)):
    data = get_data()

    normalized = normalize_order(codigo)

    if not normalized:
        raise HTTPException(
            status_code=400,
            detail="Código de pedido no válido.",
        )

    result = data["orders"][data["orders"]["pedido_norm"] == normalized]

    if result.empty:
        raise HTTPException(
            status_code=404,
            detail="No se encontró el pedido.",
        )

    # Todas las líneas de productos del pedido.
    lines = data["detail"][data["detail"]["pedido_norm"] == normalized]

    return {
        "pedido": clean_record(result.iloc[0].to_dict()),
        "productos": dataframe_records(lines),
    }