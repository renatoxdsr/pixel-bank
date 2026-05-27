import json
from typing import List
from fastapi import APIRouter, Depends
from server.database import query, execute
from server.auth import get_current_user_id
from server.models import BillRequest, BillRequestInput

router = APIRouter(prefix="/api")


def _row_to_bill(r: dict) -> BillRequest:
    split_with = r["split_with"]
    if isinstance(split_with, str):
        split_with = json.loads(split_with)
    split_with = split_with or []
    per_person = float(r["total_amount"]) / (len(split_with) + 1) if split_with else float(r["total_amount"])
    return BillRequest(
        id=r["id"], title=r["title"], totalAmount=float(r["total_amount"]),
        splitWith=split_with, amountPerPerson=per_person,
        status=r["status"], createdAt=r["created_at"],
    )


@router.get("/bill-requests", response_model=List[BillRequest])
def list_bills(user_id: int = Depends(get_current_user_id)):
    rows = query("SELECT * FROM bill_requests WHERE user_id = %s ORDER BY created_at DESC", (user_id,))
    return [_row_to_bill(r) for r in rows]


@router.post("/bill-requests", response_model=BillRequest, status_code=201)
def create_bill(body: BillRequestInput, user_id: int = Depends(get_current_user_id)):
    rows = execute(
        "INSERT INTO bill_requests (user_id, title, total_amount, split_with) VALUES (%s, %s, %s, %s) RETURNING *",
        (user_id, body.title, body.totalAmount, json.dumps(body.splitWith)),
    )
    return _row_to_bill(rows[0])
