from typing import List
from fastapi import APIRouter, HTTPException, Depends
from server.database import query, execute
from server.auth import get_current_user_id
from server.models import PaymentReminder, PaymentReminderInput, PaymentReminderUpdate

router = APIRouter(prefix="/api")


def _row_to_reminder(r: dict) -> PaymentReminder:
    return PaymentReminder(
        id=r["id"], name=r["name"], amount=float(r["amount"]),
        dueDate=str(r["due_date"]), frequency=r["frequency"],
        isAutoPayment=r["is_auto_payment"], fromAccountId=r.get("from_account_id"),
        status=r["status"], createdAt=r["created_at"],
    )


@router.get("/payment-reminders", response_model=List[PaymentReminder])
def list_reminders(user_id: int = Depends(get_current_user_id)):
    rows = query("SELECT * FROM payment_reminders WHERE user_id = %s ORDER BY due_date", (user_id,))
    return [_row_to_reminder(r) for r in rows]


@router.post("/payment-reminders", response_model=PaymentReminder, status_code=201)
def create_reminder(body: PaymentReminderInput, user_id: int = Depends(get_current_user_id)):
    rows = execute(
        """
        INSERT INTO payment_reminders
          (user_id, name, amount, due_date, frequency, is_auto_payment, from_account_id)
        VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING *
        """,
        (user_id, body.name, body.amount, body.dueDate, body.frequency,
         body.isAutoPayment, body.fromAccountId),
    )
    return _row_to_reminder(rows[0])


@router.patch("/payment-reminders/{reminder_id}", response_model=PaymentReminder)
def update_reminder(reminder_id: int, body: PaymentReminderUpdate, user_id: int = Depends(get_current_user_id)):
    updates = body.model_dump(exclude_none=True)
    if not updates:
        rows = query("SELECT * FROM payment_reminders WHERE id = %s AND user_id = %s", (reminder_id, user_id))
        if not rows:
            raise HTTPException(status_code=404, detail="Reminder not found")
        return _row_to_reminder(rows[0])

    field_map = {
        "name": "name", "amount": "amount", "dueDate": "due_date",
        "frequency": "frequency", "isAutoPayment": "is_auto_payment",
        "fromAccountId": "from_account_id", "status": "status",
    }
    set_parts, values = [], []
    for k, v in updates.items():
        set_parts.append(f"{field_map.get(k, k)} = %s")
        values.append(v)
    values.extend([reminder_id, user_id])
    rows = execute(
        f"UPDATE payment_reminders SET {', '.join(set_parts)} WHERE id = %s AND user_id = %s RETURNING *",
        values,
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Reminder not found")
    return _row_to_reminder(rows[0])


@router.delete("/payment-reminders/{reminder_id}", status_code=204)
def delete_reminder(reminder_id: int, user_id: int = Depends(get_current_user_id)):
    execute("DELETE FROM payment_reminders WHERE id = %s AND user_id = %s", (reminder_id, user_id))
