"""
Auth routes — Refresh token dikirim via httpOnly cookie (lebih aman dari body/localStorage)
"""
import hashlib
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update as sa_update

from app.core.database import get_db
from app.core.security import (
    hash_password, verify_password,
    create_access_token, create_refresh_token, decode_token,
    get_current_user,
)
from app.models import User, Company, RefreshToken, UserRole

router = APIRouter(prefix="/auth", tags=["Authentication"])

COOKIE_NAME = "rt"
COOKIE_MAX_AGE = 60 * 60 * 24 * 30  # 30 hari dalam detik


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    company_name: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AccessTokenResponse(BaseModel):
    """Hanya access token yang dikembalikan di body — refresh token via cookie."""
    access_token: str
    token_type: str = "bearer"
    user_id: str
    role: str


@router.post("/register", response_model=AccessTokenResponse, status_code=201)
async def register(
    body: RegisterRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(select(User).where(User.email == body.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email sudah terdaftar")

    company = Company(name=body.company_name)
    db.add(company)
    await db.flush()

    user = User(
        company_id=company.id,
        email=body.email,
        password_hash=hash_password(body.password),
        full_name=body.full_name,
        role=UserRole.COMPANY_ADMIN,
    )
    db.add(user)
    await db.flush()

    return await _issue_tokens(user, db, response)


@router.post("/login", response_model=AccessTokenResponse)
async def login(
    body: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.email == body.email, User.is_active == True)
    )
    user = result.scalar_one_or_none()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email atau password salah")

    await db.execute(
        sa_update(User).where(User.id == user.id).values(last_login=datetime.now(timezone.utc))
    )
    return await _issue_tokens(user, db, response)


@router.post("/refresh", response_model=AccessTokenResponse)
async def refresh_token(
    response: Response,
    db: AsyncSession = Depends(get_db),
    rt: str | None = Cookie(default=None, alias=COOKIE_NAME),
):
    """Baca refresh token dari httpOnly cookie, bukan dari body/query."""
    if not rt:
        raise HTTPException(status_code=401, detail="Refresh token tidak ditemukan")

    payload = decode_token(rt)
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Token tidak valid")

    token_hash = hashlib.sha256(rt.encode()).hexdigest()
    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.token_hash == token_hash,
            RefreshToken.revoked == False,
        )
    )
    stored = result.scalar_one_or_none()
    if not stored or stored.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Refresh token kedaluwarsa")

    # Rotasi token: cabut yang lama, terbitkan yang baru
    stored.revoked = True
    user_result = await db.execute(select(User).where(User.id == stored.user_id))
    user = user_result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Pengguna tidak ditemukan")

    return await _issue_tokens(user, db, response)


@router.post("/logout")
async def logout(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Cabut semua refresh token pengguna
    await db.execute(
        sa_update(RefreshToken)
        .where(RefreshToken.user_id == current_user.id)
        .values(revoked=True)
    )
    # Hapus cookie
    response.delete_cookie(key=COOKIE_NAME, httponly=True, samesite="lax")
    return {"pesan": "Berhasil keluar"}


async def _issue_tokens(user: User, db: AsyncSession, response: Response) -> dict:
    """Terbitkan access token (di body) dan refresh token (di httpOnly cookie)."""
    access = create_access_token(
        str(user.id),
        {"role": user.role.value, "company_id": str(user.company_id)},
    )
    refresh = create_refresh_token(str(user.id))

    # Simpan hash refresh token di database
    token_hash = hashlib.sha256(refresh.encode()).hexdigest()
    expires = datetime.now(timezone.utc) + timedelta(days=30)
    db.add(RefreshToken(user_id=user.id, token_hash=token_hash, expires_at=expires))

    # Set refresh token sebagai httpOnly cookie — tidak bisa diakses JavaScript
    response.set_cookie(
        key=COOKIE_NAME,
        value=refresh,
        httponly=True,       # tidak bisa dibaca JS → mencegah XSS
        secure=True,         # hanya HTTPS
        samesite="lax",      # mencegah CSRF
        max_age=COOKIE_MAX_AGE,
        path="/api/v1/auth", # hanya dikirim ke endpoint auth
    )

    return {
        "access_token": access,
        "token_type": "bearer",
        "user_id": str(user.id),
        "role": user.role.value,
    }
