import random
import string
from fastapi import APIRouter, HTTPException, Depends
from server.database import query, execute
from server.auth import hash_password, verify_password, create_token, get_current_user_id
from server.models import LoginInput, SignupInput, AuthResponse, UserOut

router = APIRouter(prefix="/api")


def _row_to_user(row: dict) -> UserOut:
    return UserOut(
        id=row["id"],
        firstName=row["first_name"],
        lastName=row["last_name"],
        email=row["email"],
        address=row["address"],
        nationality=row["nationality"],
        salary=row["salary"],
        phone=row["phone"],
        profilePhoto=row["profile_photo"],
        referralCode=row["referral_code"],
        role=row.get("role", "customer"),
        createdAt=row["created_at"],
    )


def _gen_referral_code() -> str:
    return "PBG" + "".join(random.choices(string.ascii_uppercase + string.digits, k=6))


@router.post("/auth/login", response_model=AuthResponse)
def login(body: LoginInput):
    rows = query("SELECT * FROM users WHERE email = %s", (body.email,))
    if not rows:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    user = rows[0]
    if not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token(user["id"])
    return AuthResponse(token=token, user=_row_to_user(user))


@router.post("/auth/signup", response_model=AuthResponse, status_code=201)
def signup(body: SignupInput):
    existing = query("SELECT id FROM users WHERE email = %s", (body.email,))
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = hash_password(body.password)
    referral_code = _gen_referral_code()
    rows = execute(
        """
        INSERT INTO users (first_name, last_name, email, password_hash, address, nationality,
                           salary, phone, profile_photo, document_photo, referral_code)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        RETURNING *
        """,
        (body.firstName, body.lastName, body.email, hashed, body.address, body.nationality,
         body.salary, body.phone, body.profilePhoto, body.documentPhoto, referral_code),
    )
    user = rows[0]
    token = create_token(user["id"])
    return AuthResponse(token=token, user=_row_to_user(user))


@router.post("/auth/logout")
def logout():
    return {"success": True}


@router.get("/auth/me", response_model=UserOut)
def get_me(user_id: int = Depends(get_current_user_id)):
    rows = query("SELECT * FROM users WHERE id = %s", (user_id,))
    if not rows:
        raise HTTPException(status_code=401, detail="User not found")
    return _row_to_user(rows[0])
