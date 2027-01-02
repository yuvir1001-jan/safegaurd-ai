
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr, Field

from backend.auth import (
    hash_password,
    verify_password,
    create_access_token
)
from backend.calculator import connect_database

router = APIRouter(prefix="/auth", tags=["Authentication"])


# Registration request
class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


# Login request
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# Public user information
class UserResponse(BaseModel):
    id: int
    name: str
    email: str


# Registration endpoint
@router.post("/register", response_model=UserResponse)
def register_user(user: RegisterRequest):
    connection = connect_database()

    try:
        cursor = connection.cursor()

        existing_user = cursor.execute(
            "SELECT id FROM users WHERE email = ?",
            (str(user.email).lower(),)
        ).fetchone()

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="Email is already registered."
            )

        hashed_password = hash_password(user.password)

        cursor.execute(
            """
            INSERT INTO users (name, email, password_hash)
            VALUES (?, ?, ?)
            """,
            (
                user.name.strip(),
                str(user.email).lower(),
                hashed_password
            )
        )

        connection.commit()

        user_id = cursor.lastrowid

        return UserResponse(
            id=user_id,
            name=user.name.strip(),
            email=str(user.email).lower()
        )

    finally:
        connection.close()


# Login endpoint
@router.post("/login")
def login_user(user: LoginRequest):
    connection = connect_database()

    try:
        cursor = connection.cursor()

        existing_user = cursor.execute(
            """
            SELECT id, name, email, password_hash
            FROM users
            WHERE email = ?
            """,
            (str(user.email).lower(),)
        ).fetchone()

        if not existing_user or not verify_password(
            user.password,
            existing_user[3]
        ):
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password."
            )

        access_token = create_access_token(
            {"sub": str(existing_user[0])}
        )

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": existing_user[0],
                "name": existing_user[1],
                "email": existing_user[2]
            }
        }

    finally:
        connection.close()
