# Sistema de Ventas 2026

Aplicación web para centralizar y consultar la información comercial correspondiente al periodo de enero a mayo de 2026, utilizando dos fuentes de datos en Excel.

## 1. Descripción del proyecto

El sistema procesa y relaciona información de dos archivos:
- `control_ventas_2026.xlsx`: contiene el seguimiento comercial de ventas por mes y vendedor.
- `detalle_pedidos_2026.xlsx`: contiene el detalle de pedidos, productos, SKU, cantidades, importes y estados.

Se utiliza el archivo de **Control** como fuente principal para los indicadores comerciales y el archivo de **Detalle** para el análisis de productos y la consulta de pedidos.

Los códigos de pedido se normalizan para facilitar la relación entre ambas fuentes. Los pedidos que no encuentran coincidencia se conservan en el sistema.

## 2. Tecnologías utilizadas

### Backend
- Python 3.13
- FastAPI
- Pandas
- OpenPyXL
- Uvicorn

### Frontend
- React
- Vite
- Tailwind CSS
- Recharts
- Lucide React

### Almacenamiento
- Archivos Excel como fuentes de datos.
- Procesamiento en memoria al consultar la API.

## 3. Funcionalidades implementadas

- Visualización del total de ventas.
- Evolución mensual de ventas.
- Ventas acumuladas por vendedor.
- Ranking de los 10 productos más vendidos, considerando pedidos completados.
- Consulta de pedidos.
- Búsqueda de pedidos por código, cliente o vendedor.
- Filtro por estado del pedido.
- Paginación de resultados.
- Consulta del detalle de un pedido mediante la API.
- Relación entre los códigos de pedido de ambas fuentes.

## 4. Estructura del proyecto

```text
sistema-ventas-2026/
│
├── backend/
│   ├── venv/
│   ├── data_loader.py
│   ├── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── ...
│
├── data/
│   ├── control_ventas_2026.xlsx
│   └── detalle_pedidos_2026.xlsx
│
├── .gitignore
└── README.md
```

## 5. Requisitos previos

Antes de ejecutar el proyecto, instalar:
- Python 3.13 o superior.
- Node.js y npm.
- Git.

## 6. Configuración y ejecución

### 6.1. Clonar el repositorio

```bash
git clone URL_DEL_REPOSITORIO
cd sistema-ventas-2026
```

### 6.2. Preparar los archivos Excel

Crear una carpeta llamada `data` en la raíz del proyecto y colocar dentro los dos archivos:

```text
data/
├── control_ventas_2026.xlsx
└── detalle_pedidos_2026.xlsx
```

Los nombres deben coincidir exactamente con los definidos en `backend/data_loader.py`.

### 6.3. Ejecutar el backend

Desde la raíz del proyecto:

```bash
cd backend
```

Crear un entorno virtual:

```bash
python -m venv venv
```

Activarlo en Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Instalar las dependencias:

```bash
pip install -r requirements.txt
```

Iniciar el servidor:

```bash
uvicorn main:app --reload
```

El backend estará disponible en:
- **API:** `http://127.0.0.1:8000`
- **Documentación interactiva:** `http://127.0.0.1:8000/docs`

### 6.4. Ejecutar el frontend

Abrir una segunda terminal y ubicarse en la carpeta del frontend:

```bash
cd frontend
```

Instalar dependencias:

```bash
npm install
```

Iniciar el servidor de desarrollo:

```bash
npm run dev
```

Abrir en el navegador la dirección: `http://localhost:5173`

> **Importante:** mantener ambos servidores ejecutándose mientras se utiliza la aplicación.

## 7. Endpoints principales

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/` | Estado de la API |
| `GET` | `/dashboard/resumen` | Indicadores generales |
| `GET` | `/dashboard/meses` | Ventas mensuales |
| `GET` | `/dashboard/vendedores` | Ventas por vendedor |
| `GET` | `/dashboard/productos` | Ranking de productos |
| `GET` | `/dashboard/estados` | Cantidad de pedidos por estado |
| `GET` | `/pedidos` | Consulta y filtros de pedidos |
| `GET` | `/pedidos/{codigo}` | Detalle de un pedido |

## 8. Consideraciones sobre los datos

- El total comercial se obtiene de la hoja `Totales` del archivo de Control.
- Las ventas mensuales y por vendedor se calculan a partir de los registros comerciales.
- El ranking de productos considera únicamente pedidos con estado `Completada`.
- Los importes del detalle de pedidos no se utilizan para recalcular el total comercial, evitando duplicaciones por pedidos que contienen varias líneas de productos.
- La relación entre archivos se realiza mediante códigos de pedido normalizados.
- Los pedidos sin coincidencia se conservan y se identifican para su revisión.

## 9. Funcionalidades pendientes

- Implementar autenticación mediante Google.
- Implementar gestión de usuarios y asignación de roles: Administrador y Solo lectura.
- Aplicar permisos de acceso según el rol del usuario.
- Mejorar la visualización del detalle de pedidos desde el dashboard.

## 10. Ejecución local

El proyecto está preparado para ejecutarse localmente mediante dos servidores de desarrollo: uno para FastAPI y otro para React. No requiere despliegue en la nube.
