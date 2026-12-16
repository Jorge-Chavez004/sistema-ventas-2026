
from pathlib import Path
import re
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"

CONTROL_FILE = DATA_DIR / "control_ventas_2026.xlsx"
DETAIL_FILE = DATA_DIR / "detalle_pedidos_2026.xlsx"

MONTHS = [
    "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO"
]

MONTH_ORDER = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo"
]


def normalize_order(value):
    """Unifica códigos como 1002762 y UP1002762."""

    if pd.isna(value):
        return None

    code = str(value).strip().upper()

    if code.endswith(".0"):
        code = code[:-2]

    if not code:
        return None

    if code.isdigit():
        return "UP" + code

    return code


def parse_money(value):
    """Convierte importes numéricos o textos a números."""

    if pd.isna(value):
        return None

    if isinstance(value, (int, float)):
        return float(value)

    text = str(value).strip()
    text = text.replace("S/", "").replace(",", "").strip()

    try:
        return float(text)
    except ValueError:
        return None


def first_nonempty(series):
    """Obtiene el primer valor no vacío de una columna."""

    values = series.dropna()
    return values.iloc[0] if not values.empty else None


def load_control_totals():

    df = pd.read_excel(
        CONTROL_FILE,
        sheet_name="Totales",
        header=None
    )

    records = []

    for _, row in df.iterrows():

        label = row.iloc[2]
        amount = row.iloc[3]

        if not isinstance(label, str):
            continue

        match = re.match(
            r"Total\s+(.+?)\s+(enero|febrero|marzo|abril|mayo)$",
            label.strip(),
            re.IGNORECASE
        )

        if not match:
            continue

        seller = match.group(1).strip().title()
        month = match.group(2).capitalize()

        records.append({
            "vendedor": seller,
            "mes": month,
            "ventas": parse_money(amount) or 0
        })

    result = pd.DataFrame(records)

    if result.empty:
        raise ValueError(
            "No se encontraron totales mensuales en la hoja Totales."
        )

    result["mes"] = pd.Categorical(
        result["mes"],
        categories=MONTH_ORDER,
        ordered=True
    )

    return result


def load_control_orders():

    records = []

    for month in MONTHS:

        df = pd.read_excel(
            CONTROL_FILE,
            sheet_name=month,
            header=None
        )

        # La fila 2 contiene los nombres de los vendedores.
        seller_row = df.iloc[1]

        for seller_col, seller_value in seller_row.items():

            if not isinstance(seller_value, str):
                continue

            seller = seller_value.strip().upper()

            if seller not in [
                "BRUNO",
                "LUCIANA",
                "ALESSANDRA",
                "THIAGO",
                "VALERIA",
                "GABRIEL"
            ]:
                continue

            date_col = seller_col - 1
            amount_col = seller_col + 1
            order_col = seller_col + 2
            status_col = seller_col + 3

            # Comprobar que existan las columnas necesarias.
            if date_col < 0 or order_col >= df.shape[1]:
                continue

            current_date = None

            # Los registros comienzan después de los encabezados.
            for i in range(4, len(df)):

                date_value = df.iat[i, date_col]

                if pd.notna(date_value):

                    parsed_date = pd.to_datetime(
                        date_value,
                        errors="coerce"
                    )

                    if pd.notna(parsed_date):
                        current_date = parsed_date

                order = normalize_order(
                    df.iat[i, order_col]
                )

                amount = parse_money(
                    df.iat[i, amount_col]
                )

                status = (
                    df.iat[i, status_col]
                    if status_col < df.shape[1]
                    else None
                )

                if not order:
                    continue

                records.append({
                    "pedido_norm": order,
                    "vendedor_control": seller.title(),
                    "fecha_control": current_date,
                    "importe_control": amount,
                    "estado_control": (
                        str(status).strip()
                        if pd.notna(status) else None
                    )
                })

    result = pd.DataFrame(records)

    if result.empty:
        return result

    result = (
        result.groupby("pedido_norm", as_index=False)
        .agg({
            "vendedor_control": first_nonempty,
            "fecha_control": first_nonempty,
            "importe_control": first_nonempty,
            "estado_control": first_nonempty
        })
    )

    return result


def load_detail():

    df = pd.read_excel(
        DETAIL_FILE,
        sheet_name="Detalle"
    )

    df.columns = [
        str(column).strip().lower()
        for column in df.columns
    ]

    required_columns = [
        "vendedor", "codigo", "pedido", "fecha",
        "cliente", "canal", "estado", "sku",
        "producto", "marca", "categoria",
        "cantidad", "precio_unit", "total_pen",
        "medio_pago", "distrito"
    ]

    missing = [
        column for column in required_columns
        if column not in df.columns
    ]

    if missing:
        raise ValueError(
            f"Faltan columnas en Detalle: {missing}"
        )

    # Limpieza de fechas y cantidades.
    df["fecha"] = pd.to_datetime(
        df["fecha"],
        errors="coerce"
    )

    df["cantidad"] = pd.to_numeric(
        df["cantidad"],
        errors="coerce"
    ).fillna(0)

    df["precio_unit"] = pd.to_numeric(
        df["precio_unit"],
        errors="coerce"
    )

    df["total_pen"] = pd.to_numeric(
        df["total_pen"],
        errors="coerce"
    ).fillna(0)

    # Limpiar espacios en los campos de texto.
    text_columns = [
        "vendedor", "codigo", "pedido", "cliente",
        "canal", "estado", "sku", "producto",
        "marca", "categoria", "medio_pago", "distrito"
    ]

    for column in text_columns:
        df[column] = df[column].apply(
            lambda value: (
                str(value).strip()
                if pd.notna(value) else None
            )
        )

    # Identificador normalizado para relacionar fuentes.
    df["pedido_norm"] = df["pedido"].apply(
        normalize_order
    )

    return df


def load_orders(detail, control_orders):

    valid = detail[
        detail["pedido_norm"].notna()
    ].copy()

    orders = (
        valid.groupby("pedido_norm", as_index=False)
        .agg(
            pedido=("pedido", first_nonempty),
            fecha=("fecha", "min"),
            vendedor=("vendedor", first_nonempty),
            cliente=("cliente", first_nonempty),
            canal=("canal", first_nonempty),
            estado=("estado", first_nonempty),
            total_detalle=("total_pen", "sum"),
            unidades=("cantidad", "sum"),
            lineas=("producto", "size")
        )
    )

    # Relacionar con los códigos del Control.
    orders = orders.merge(
        control_orders,
        on="pedido_norm",
        how="left"
    )

    orders["coincide_control"] = (
        orders["vendedor_control"].notna()
    )

    return orders


def load_top_products(detail, limit=10):

    completed = detail[
        detail["estado"].str.casefold() == "completada"
    ].copy()

    completed["sku"] = completed["sku"].fillna("SIN SKU")
    completed["producto"] = completed["producto"].fillna(
        "Producto sin nombre"
    )

    ranking = (
        completed.groupby(
            ["sku", "producto"],
            as_index=False
        )
        .agg(
            unidades=("cantidad", "sum"),
            ventas=("total_pen", "sum")
        )
        .sort_values(
            ["unidades", "ventas"],
            ascending=False
        )
        .head(limit)
    )

    return ranking


def main():

    print("\nINICIANDO PROCESAMIENTO DE EXCEL...")

    for file in [CONTROL_FILE, DETAIL_FILE]:
        if not file.exists():
            raise FileNotFoundError(
                f"No se encontró el archivo: {file}"
            )

    print("\n1. Leyendo totales comerciales...")
    control_totals = load_control_totals()

    print("2. Leyendo pedidos del Control...")
    control_orders = load_control_orders()

    print("3. Leyendo detalle de pedidos...")
    detail = load_detail()

    print("4. Agrupando pedidos...")
    orders = load_orders(detail, control_orders)

    print("5. Calculando productos más vendidos...")
    products = load_top_products(detail)

    print("\n========== VENTAS COMERCIALES ==========")

    print(
        "Total registrado:",
        f"S/ {control_totals['ventas'].sum():,.2f}"
    )

    print("\nVENTAS POR MES:")

    monthly = (
        control_totals.groupby(
            "mes",
            observed=False
        )["ventas"].sum()
    )

    print(monthly.to_string())

    print("\nVENTAS POR VENDEDOR:")

    sellers = (
        control_totals.groupby("vendedor")["ventas"]
        .sum()
        .sort_values(ascending=False)
    )

    print(sellers.to_string())

    print("\n========== PEDIDOS ==========")

    print("Filas de detalle:", len(detail))
    print(
        "Pedidos únicos en Detalle:",
        detail["pedido_norm"].nunique()
    )
    print(
        "Pedidos únicos en Control:",
        len(control_orders)
    )
    print(
        "Pedidos relacionados:",
        int(orders["coincide_control"].sum())
    )
    print(
        "Pedidos sin coincidencia:",
        int((~orders["coincide_control"]).sum())
    )

    print("\nESTADOS DE PEDIDOS:")

    print(detail["estado"].value_counts().to_string())

    print("\n========== TOP 10 PRODUCTOS ==========")

    print(products.to_string(index=False))

    print("\nPROCESAMIENTO FINALIZADO CORRECTAMENTE.")


if __name__ == "__main__":
    main()
