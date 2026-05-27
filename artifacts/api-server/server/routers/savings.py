from typing import List
from fastapi import APIRouter, HTTPException, Depends
from server.database import query, execute
from server.auth import get_current_user_id
from server.models import SavingsGoal, SavingsGoalInput, SavingsGoalUpdate

router = APIRouter(prefix="/api")


def _row_to_goal(r: dict) -> SavingsGoal:
    return SavingsGoal(
        id=r["id"], name=r["name"], targetAmount=float(r["target_amount"]),
        currentAmount=float(r["current_amount"]),
        deadline=str(r["deadline"]) if r["deadline"] else None,
        emoji=r.get("emoji"), status=r["status"], createdAt=r["created_at"],
    )


@router.get("/savings-goals", response_model=List[SavingsGoal])
def list_goals(user_id: int = Depends(get_current_user_id)):
    rows = query("SELECT * FROM savings_goals WHERE user_id = %s ORDER BY created_at", (user_id,))
    return [_row_to_goal(r) for r in rows]


@router.post("/savings-goals", response_model=SavingsGoal, status_code=201)
def create_goal(body: SavingsGoalInput, user_id: int = Depends(get_current_user_id)):
    rows = execute(
        """
        INSERT INTO savings_goals (user_id, name, target_amount, current_amount, deadline, emoji)
        VALUES (%s, %s, %s, %s, %s, %s) RETURNING *
        """,
        (user_id, body.name, body.targetAmount, body.currentAmount, body.deadline, body.emoji),
    )
    return _row_to_goal(rows[0])


@router.patch("/savings-goals/{goal_id}", response_model=SavingsGoal)
def update_goal(goal_id: int, body: SavingsGoalUpdate, user_id: int = Depends(get_current_user_id)):
    updates = body.model_dump(exclude_none=True)
    if not updates:
        rows = query("SELECT * FROM savings_goals WHERE id = %s AND user_id = %s", (goal_id, user_id))
        if not rows:
            raise HTTPException(status_code=404, detail="Goal not found")
        return _row_to_goal(rows[0])

    field_map = {
        "name": "name", "targetAmount": "target_amount", "currentAmount": "current_amount",
        "deadline": "deadline", "emoji": "emoji", "status": "status",
    }
    set_parts, values = [], []
    for k, v in updates.items():
        set_parts.append(f"{field_map.get(k, k)} = %s")
        values.append(v)

    values.extend([goal_id, user_id])
    sql = f"UPDATE savings_goals SET {', '.join(set_parts)} WHERE id = %s AND user_id = %s RETURNING *"
    rows = execute(sql, values)
    if not rows:
        raise HTTPException(status_code=404, detail="Goal not found")
    return _row_to_goal(rows[0])


@router.delete("/savings-goals/{goal_id}", status_code=204)
def delete_goal(goal_id: int, user_id: int = Depends(get_current_user_id)):
    execute("DELETE FROM savings_goals WHERE id = %s AND user_id = %s", (goal_id, user_id))
