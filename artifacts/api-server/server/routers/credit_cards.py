import random
import string
from datetime import datetime
from typing import List
from fastapi import APIRouter, HTTPException, Depends
from server.database import query, execute
from server.auth import get_current_user_id
from server.models import CreditCard, CreditCardRequest, SpendingLimitUpdate

router = APIRouter(prefix="/api")


def _gen_card_number() -> str:
    digits = "".join(random.choices(string.digits, k=16))
    return f"{digits[:4]} {digits[4:8]} {digits[8:12]} {digits[12:]}"


def _row_to_card(r: dict) -> CreditCard:
    return CreditCard(
        id=r["id"], cardNumber=r["card_number"], cardHolder=r["card_holder"],
        expiryMonth=r["expiry_month"], expiryYear=r["expiry_year"], cardType=r["card_type"],
        creditLimit=float(r["credit_limit"]), currentBalance=float(r["current_balance"]),
        availableCredit=float(r["available_credit"]),
        spendingLimit=float(r["spending_limit"]) if r["spending_limit"] is not None else None,
        status=r["status"], createdAt=r["created_at"],
    )


@router.get("/credit-cards", response_model=List[CreditCard])
def list_cards(user_id: int = Depends(get_current_user_id)):
    rows = query("SELECT * FROM credit_cards WHERE user_id = %s ORDER BY created_at", (user_id,))
    return [_row_to_card(r) for r in rows]


@router.post("/credit-cards/request", response_model=CreditCard, status_code=201)
def request_card(body: CreditCardRequest, user_id: int = Depends(get_current_user_id)):
    user = query("SELECT first_name, last_name FROM users WHERE id = %s", (user_id,))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    holder = f"{user[0]['first_name']} {user[0]['last_name']}".upper()
    now = datetime.utcnow()
    rows = execute(
        """
        INSERT INTO credit_cards
          (user_id, card_number, card_holder, expiry_month, expiry_year, card_type,
           credit_limit, current_balance, available_credit, status)
        VALUES (%s, %s, %s, %s, %s, %s, %s, 0, %s, 'pending') RETURNING *
        """,
        (user_id, _gen_card_number(), holder, now.month, now.year + 3,
         body.cardType, body.requestedLimit, body.requestedLimit),
    )
    return _row_to_card(rows[0])


@router.patch("/credit-cards/{card_id}/spending-limit", response_model=CreditCard)
def update_spending_limit(card_id: int, body: SpendingLimitUpdate, user_id: int = Depends(get_current_user_id)):
    rows = execute(
        "UPDATE credit_cards SET spending_limit = %s WHERE id = %s AND user_id = %s RETURNING *",
        (body.spendingLimit, card_id, user_id),
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Card not found")
    return _row_to_card(rows[0])
