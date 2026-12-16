import os
import sqlite3
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.transport.requests import Request
from google.oauth2 import id_token


BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip().lower()

DB_PATH = BASE_DIR / "users.db"

security = HTTPBearer(auto_error=False)


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_auth_db():
    """Crea la tabla de usuarios si todavía no existe."""

    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                google_id TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                name TEXT,
                picture TEXT,
                role TEXT NOT NULL DEFAULT 'readonly',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)


def verify_google_token(token: str):
    """Verifica el ID token directamente con Google."""

    if not GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=500,
            detail="Falta configurar GOOGLE_CLIENT_ID."
        )

    try:
        payload = id_token.verify_oauth2_token(
            token,
            Request(),
            GOOGLE_CLIENT_ID
        )

        if not payload.get("email_verified"):
            raise HTTPException(
                status_code=401,
                detail="El correo de Google no está verificado."
            )

        return payload

    except HTTPException:
        raise
    except ValueError:
        raise HTTPException(
            status_code=401,
            detail="Token de Google inválido o vencido."
        )


def register_or_get_user(payload: dict):
    """Registra al usuario o recupera su rol existente."""

    google_id = payload.get("sub")
    email = payload.get("email", "").lower()
    name = payload.get("name", "")
    picture = payload.get("picture", "")

    if not google_id or not email:
        raise HTTPException(
            status_code=401,
            detail="No se pudo identificar al usuario."
        )

    if not ADMIN_EMAIL:
        raise HTTPException(
            status_code=500,
            detail="Falta configurar ADMIN_EMAIL."
        )

    with get_connection() as conn:
        user = conn.execute(
            "SELECT * FROM users WHERE google_id = ?",
            (google_id,)
        ).fetchone()

        if user:
            # El correo administrador configurado siempre conserva
            # el rol de administrador.
            if email == ADMIN_EMAIL and user["role"] != "admin":
                conn.execute(
                    "UPDATE users SET role = 'admin' WHERE google_id = ?",
                    (google_id,)
                )

            conn.execute("""
                UPDATE users
                SET email = ?, name = ?, picture = ?
                WHERE google_id = ?
            """, (email, name, picture, google_id))

        else:
            # Evita asociar un correo ya registrado a otra identidad.
            existing_email = conn.execute(
                "SELECT google_id FROM users WHERE email = ?",
                (email,)
            ).fetchone()

            if existing_email:
                raise HTTPException(
                    status_code=409,
                    detail="Este correo ya está asociado a otra cuenta."
                )

            role = "admin" if email == ADMIN_EMAIL else "readonly"

            conn.execute("""
                INSERT INTO users (google_id, email, name, picture, role)
                VALUES (?, ?, ?, ?, ?)
            """, (google_id, email, name, picture, role))

        user = conn.execute(
            "SELECT * FROM users WHERE google_id = ?",
            (google_id,)
        ).fetchone()

    return dict(user)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Autentica al usuario en cada petición protegida."""

    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Debes iniciar sesión con Google."
        )

    payload = verify_google_token(credentials.credentials)
    user = register_or_get_user(payload)

    return user


def require_admin(user: dict = Depends(get_current_user)):
    """Permite continuar únicamente a los administradores."""

    if user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No tienes permisos de administrador."
        )

    return user
