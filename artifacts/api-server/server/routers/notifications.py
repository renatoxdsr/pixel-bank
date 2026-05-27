from typing import List
from fastapi import APIRouter, HTTPException, Depends
from server.database import query, execute
from server.auth import get_current_user_id
from server.models import Notification

router = APIRouter(prefix="/api")


def _row_to_notif(r: dict) -> Notification:
    return Notification(
        id=r["id"], title=r["title"], message=r["message"],
        type=r["type"], isRead=r["is_read"], createdAt=r["created_at"],
    )


@router.get("/notifications", response_model=List[Notification])
def list_notifications(user_id: int = Depends(get_current_user_id)):
    rows = query(
        "SELECT * FROM notifications WHERE user_id = %s ORDER BY created_at DESC",
        (user_id,),
    )
    return [_row_to_notif(r) for r in rows]


@router.patch("/notifications/read-all")
def mark_all_read(user_id: int = Depends(get_current_user_id)):
    execute("UPDATE notifications SET is_read = TRUE WHERE user_id = %s", (user_id,))
    return {"success": True}


@router.patch("/notifications/{notif_id}/read", response_model=Notification)
def mark_read(notif_id: int, user_id: int = Depends(get_current_user_id)):
    rows = execute(
        "UPDATE notifications SET is_read = TRUE WHERE id = %s AND user_id = %s RETURNING *",
        (notif_id, user_id),
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Notification not found")
    return _row_to_notif(rows[0])
