# Sistema de Ventas 2026

Desarrollé esta aplicación web con el objetivo de centralizar la información comercial de enero a mayo de 2026, utilizando dos archivos Excel como fuentes de datos. La aplicación permite visualizar indicadores de ventas, consultar pedidos y revisar información de productos y vendedores desde un solo lugar.

También implementé el inicio de sesión con Google y un sistema de roles para controlar los permisos de los usuarios.

## 1. Descripción del proyecto

Para desarrollar el sistema utilicé dos archivos Excel:

* `control_ventas_2026.xlsx`: contiene el seguimiento comercial de las ventas, organizado por mes y vendedor.
* `detalle_pedidos_2026.xlsx`: contiene información de los pedidos, productos, SKU, cantidades, importes y estados.

Durante el procesamiento de los datos, utilicé el archivo de **Control** como fuente principal para los indicadores comerciales y el archivo de **Detalle** para consultar los productos y pedidos.

También trabajé en la normalización de los códigos de pedido para relacionar la información de ambos archivos. En los casos donde no se encontró una coincidencia, mantuve los registros para no perder información.

## 2. Tecnologías utilizadas

### Backend

* Python 3.13
* FastAPI
* Pandas
* OpenPyXL
* Uvicorn
* SQLite
* Google Auth
* Python-dotenv

### Frontend

* React
* Vite
* Tailwind CSS
* Recharts
* Lucide React
* React OAuth Google

## 3. Funcionalidades desarrolladas

### Dashboard de ventas

* Visualización del total de ventas.
* Gráfico con la evolución mensual de las ventas.
* Comparación de ventas por vendedor.
* Ranking de los 10 productos más vendidos, considerando únicamente pedidos completados.
* Distribución de pedidos según su estado.

### Consulta de pedidos

* Listado de pedidos registrados.
* Búsqueda por código de pedido, cliente o vendedor.
* Filtro por estado.
* Paginación para organizar los resultados.
* Consulta del detalle de cada pedido mediante la API.

### Inicio de sesión y roles

* Inicio de sesión utilizando una cuenta de Google.
* Validación de las credenciales desde el backend.
* Registro automático de los usuarios en una base de datos SQLite.
* Asignación de dos roles:
  * **Administrador**: puede consultar el dashboard y gestionar los usuarios.
  * **Solo lectura**: puede consultar el dashboard y la información de los pedidos.

### Administración de usuarios

* Visualización de los usuarios registrados.
* Consulta de sus datos y roles.
* Cambio de permisos entre **Administrador** y **Solo lectura**.
* Restricción de las opciones administrativas según el rol del usuario.

## 4. Estructura del proyecto

```text
sistema-ventas-2026/
│
├── backend/
│   ├── venv/
│   ├── auth.py
│   ├── data_loader.py
│   ├── main.py
│   ├── requirements.txt
│   ├── .env
│   └── users.db
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env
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

Los archivos `.env`, la carpeta `venv` y la base de datos `users.db` se generan o configuran localmente, por lo que no se incluyen en el repositorio.

## 5. Requisitos previos

Para ejecutar el proyecto se necesita tener instalado:

* Python 3.13 o superior.
* Node.js y npm.
* Git.
* Una cuenta de Google.
* Un cliente OAuth 2.0 configurado en Google Cloud Console.

## 6. Configuración y ejecución

### 6.1. Clonar el repositorio

```bash
git clone URL_DEL_REPOSITORIO
cd sistema-ventas-2026
```

### 6.2. Preparar los archivos Excel

Crear una carpeta `data` en la raíz del proyecto y colocar los dos archivos Excel:

```text
data/
├── control_ventas_2026.xlsx
└── detalle_pedidos_2026.xlsx
```

Es importante mantener los nombres originales, ya que el código utiliza esas rutas para cargar la información.

### 6.3. Configurar Google OAuth

Para habilitar el inicio de sesión, primero se debe crear un cliente OAuth 2.0 de tipo **Aplicación web** en Google Cloud Console.

En los orígenes JavaScript autorizados se deben agregar:

```text
http://localhost:5173
http://127.0.0.1:5173
```

Luego, crear el archivo `backend/.env`:

```env
GOOGLE_CLIENT_ID=TU_CLIENT_ID_DE_GOOGLE
ADMIN_EMAIL=tu_correo_de_google@gmail.com
```

Y crear el archivo `frontend/.env`:

```env
VITE_GOOGLE_CLIENT_ID=TU_CLIENT_ID_DE_GOOGLE
```

El Client ID debe ser el mismo en ambos archivos. En `ADMIN_EMAIL` se coloca el correo de Google que tendrá el rol de **Administrador**. Los demás usuarios que ingresen por primera vez serán registrados como **Solo lectura**.

Si la aplicación de Google se encuentra en modo de prueba, también será necesario agregar los correos correspondientes como usuarios de prueba.

> **Importante:** estos archivos contienen configuración local y no deben subirse a GitHub.

### 6.4. Ejecutar el backend

Desde la raíz del proyecto, ingresar a la carpeta `backend`:

```bash
cd backend
```

Crear el entorno virtual:

```bash
python -m venv venv
```

Activar el entorno virtual desde CMD:

```bash
.\venv\Scripts\activate
```

Una vez activado, instalar las dependencias:

```bash
pip install -r requirements.txt
```

Iniciar el servidor:

```bash
uvicorn main:app --reload
```

El backend estará disponible en:

* **API:** `http://127.0.0.1:8000`
* **Documentación interactiva:** `http://127.0.0.1:8000/docs`

La base de datos de usuarios se crea automáticamente cuando se inicia el backend.

## 7. Endpoints principales

### Autenticación

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `POST` | `/auth/google` | Valida el inicio de sesión con Google. |
| `GET` | `/auth/me` | Obtiene la información del usuario autenticado. |

### Dashboard

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/` | Verifica el estado de la API. |
| `GET` | `/dashboard/resumen` | Obtiene los indicadores generales. |
| `GET` | `/dashboard/meses` | Obtiene las ventas mensuales. |
| `GET` | `/dashboard/vendedores` | Obtiene las ventas por vendedor. |
| `GET` | `/dashboard/productos` | Obtiene el ranking de productos. |
| `GET` | `/dashboard/estados` | Obtiene la cantidad de pedidos por estado. |

### Pedidos

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/pedidos` | Consulta y filtra los pedidos. |
| `GET` | `/pedidos/{codigo}` | Obtiene el detalle de un pedido. |

### Administración

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/admin/users` | Lista los usuarios registrados. |
| `PATCH` | `/admin/users/{user_id}/role` | Permite actualizar el rol de un usuario. |

Los endpoints del dashboard y de pedidos requieren iniciar sesión. Las rutas de administración solo pueden ser utilizadas por usuarios con el rol **Administrador**.

## 8. Consideraciones sobre los datos

Durante el desarrollo tuve en cuenta algunos aspectos para evitar errores en los resultados:

* El total comercial se obtiene de la hoja `Totales` del archivo de Control.
* Las ventas mensuales y por vendedor se calculan utilizando los registros comerciales.
* Para el ranking de productos solo se consideran los pedidos con estado `Completada`.
* No utilizo los importes del detalle de pedidos para volver a calcular el total comercial, ya que un pedido puede contener varios productos y esto podría generar duplicaciones.
* Los códigos de pedido se normalizan antes de relacionar ambos archivos.
* Los pedidos que no tienen coincidencia entre las fuentes se mantienen disponibles para su consulta.

## 9. Mejoras que se podrían implementar

Algunas mejoras que podrían incorporarse posteriormente son:

* Agregar la exportación de reportes comerciales.
* Incorporar más filtros e indicadores al dashboard.
* Mejorar la visualización del detalle de pedidos directamente desde la interfaz.
* Implementar una actualización de los datos sin necesidad de reiniciar el backend.

## 10. Ejecución local

El proyecto está preparado para ejecutarse localmente utilizando FastAPI para el backend y React para el frontend. No requiere realizar un despliegue en la nube.

Los archivos Excel se utilizan como fuentes de información comercial, mientras que SQLite almacena los usuarios registrados y sus respectivos roles.