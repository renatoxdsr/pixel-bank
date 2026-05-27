from fastapi import APIRouter, HTTPException, Depends
from server.database import query, execute
from server.auth import get_current_user_id
from server.models import UserOut, UserUpdate, DocumentUrl
from server.routers.auth import _row_to_user

router = APIRouter(prefix="/api")


@router.patch("/users/me", response_model=UserOut)
def update_me(body: UserUpdate, user_id: int = Depends(get_current_user_id)):
    updates = body.model_dump(exclude_none=True)
    if not updates:
        rows = query("SELECT * FROM users WHERE id = %s", (user_id,))
        return _row_to_user(rows[0])

    field_map = {
        "firstName": "first_name",
        "lastName": "last_name",
        "address": "address",
        "phone": "phone",
        "salary": "salary",
        "profilePhoto": "profile_photo",
    }
    set_parts = []
    values = []
    for k, v in updates.items():
        col = field_map.get(k, k)
        set_parts.append(f"{col} = %s")
        values.append(v)

    values.append(user_id)
    sql = f"UPDATE users SET {', '.join(set_parts)} WHERE id = %s RETURNING *"
    rows = execute(sql, values)
    if not rows:
        raise HTTPException(status_code=404, detail="User not found")
    return _row_to_user(rows[0])


@router.get("/users/me/proof-of-address", response_model=DocumentUrl)
def proof_of_address(user_id: int = Depends(get_current_user_id)):
    rows = query("SELECT id FROM users WHERE id = %s", (user_id,))
    if not rows:
        raise HTTPException(status_code=404, detail="User not found")
    return DocumentUrl(url=f"/api/users/me/proof-of-address/download?userId={user_id}")
