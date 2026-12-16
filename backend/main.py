
from functools import lru_cache

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from data_loader import (
    load_control_totals,
    load_control_orders,
    load_detail,
    load_orders,
    load_top_products,
    normalize_order,
    MONTH_ORDER,
)

app = FastAPI(
    title="Sistema de Ventas 2026",
    description="API para consultar indicadores comerciales y pedidos.",
    version="1.0.0",
)

# React (puerto 5173) pueda consultar esta API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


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


def dataframe_records(df):
    """Convierte un DataFrame en una lista de diccionarios JSON."""

    records = df.to_dict(orient="records")

    return [
        {
            key: clean_value(value)
            for key, value in record.items()
        }
        for record in records
    ]


@app.get("/")
def root():
    return {
        "mensaje": "API del Sistema de Ventas 2026",
        "estado": " funcionando",
        "documentacion": "/docs",
    }


@app.get("/dashboard/resumen")
def dashboard_summary():
    data = get_data()

    totals = data["control_totals"]
    orders = data["orders"]
    detail = data["detail"]

    return {
        "ventas_totales": round(
            float(totals["ventas"].sum()), 2
        ),
        "pedidos_control": int(
            len(data["control_orders"])
        ),
        "pedidos_detalle": int(
            orders.shape[0]
        ),
        "pedidos_relacionados": int(
            orders["coincide_control"].sum()
        ),
        "pedidos_sin_coincidencia": int(
            (~orders["coincide_control"]).sum()
        ),
        "lineas_detalle": int(len(detail)),
    }


@app.get("/dashboard/meses")
def dashboard_months():
    data = get_data()

    monthly = (
        data["control_totals"]
        .groupby("mes", observed=False)["ventas"]
        .sum()
        .reindex(MONTH_ORDER, fill_value=0)
    )

    return [
        {
            "mes": month,
            "ventas": round(float(monthly[month]), 2),
        }
        for month in MONTH_ORDER
    ]


@app.get("/dashboard/vendedores")
def dashboard_sellers():
    data = get_data()

    sellers = (
        data["control_totals"]
        .groupby("vendedor")["ventas"]
        .sum()
        .sort_values(ascending=False)
    )

    return [
        {
            "vendedor": seller,
            "ventas": round(float(sales), 2),
        }
        for seller, sales in sellers.items()
    ]


@app.get("/dashboard/productos")
def dashboard_products(
    limit: int = Query(default=10, ge=1, le=100)
):
    data = get_data()

    products = data["products"].head(limit)

    return dataframe_records(products)


@app.get("/pedidos")
def list_orders(
    buscar: str | None = None,
    estado: str | None = None,
    vendedor: str | None = None,
    pagina: int = Query(default=1, ge=1),
    limite: int = Query(default=20, ge=1, le=100),
):
    data = get_data()
    orders = data["orders"].copy()

    # Buscar por código, cliente o vendedor.
    if buscar:
        search = buscar.strip().casefold()

        mask = (
            orders["pedido"].astype(str).str.casefold().str.contains(
                search, na=False
            )
            | orders["cliente"].astype(str).str.casefold().str.contains(
                search, na=False
            )
            | orders["vendedor"].astype(str).str.casefold().str.contains(
                search, na=False
            )
        )

        orders = orders[mask]

    if estado:
        orders = orders[
            orders["estado"].astype(str).str.casefold()
            == estado.casefold()
        ]

    if vendedor:
        orders = orders[
            orders["vendedor"].astype(str).str.casefold()
            == vendedor.casefold()
        ]

    total = len(orders)

    inicio = (pagina - 1) * limite
    fin = inicio + limite

    result = orders.iloc[inicio:fin]

    return {
        "total": int(total),
        "pagina": pagina,
        "limite": limite,
        "pedidos": dataframe_records(result),
    }


@app.get("/pedidos/{codigo}")
def get_order(codigo: str):
    data = get_data()

    normalized = normalize_order(codigo)

    if not normalized:
        raise HTTPException(
            status_code=400,
            detail="Código de pedido no válido.",
        )

    orders = data["orders"]

    result = orders[
        orders["pedido_norm"] == normalized
    ]

    if result.empty:
        raise HTTPException(
            status_code=404,
            detail="No se encontró el pedido.",
        )

    order = result.iloc[0].to_dict()

    # Recuperar todas las líneas de productos del pedido.
    lines = data["detail"][
        data["detail"]["pedido_norm"] == normalized
    ]

    return {
        "pedido": {
            key: clean_value(value)
            for key, value in order.items()
        },
        "productos": dataframe_records(lines),
    }


@app.get("/dashboard/estados")
def dashboard_status():
    data = get_data()

    statuses = (
        data["detail"]["estado"]
        .value_counts(dropna=False)
    )

    return [
        {
            "estado": str(status) if pd.notna(status) else "Sin estado",
            "cantidad": int(quantity),
        }
        for status, quantity in statuses.items()
    ]
