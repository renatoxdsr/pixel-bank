from datetime import datetime
from typing import List
from fastapi import APIRouter, HTTPException, Depends
from server.database import query
from server.auth import get_current_user_id
from server.models import Account, Transaction, DashboardSummary, DocumentUrl

router = APIRouter(prefix="/api")


def _row_to_account(r: dict) -> Account:
    return Account(
        id=r["id"], type=r["type"], accountNumber=r["account_number"],
        sortCode=r["sort_code"], balance=float(r["balance"]),
        currency=r["currency"], status=r["status"],
        interestRate=float(r["interest_rate"]) if r["interest_rate"] is not None else None,
        createdAt=r["created_at"],
    )


def _row_to_txn(r: dict) -> Transaction:
    return Transaction(
        id=r["id"], accountId=r["account_id"], amount=float(r["amount"]),
        type=r["type"], description=r["description"], category=r.get("category"),
        status=r["status"], reference=r.get("reference"), createdAt=r["created_at"],
    )


@router.get("/accounts", response_model=List[Account])
def list_accounts(user_id: int = Depends(get_current_user_id)):
    rows = query("SELECT * FROM accounts WHERE user_id = %s ORDER BY created_at", (user_id,))
    return [_row_to_account(r) for r in rows]


@router.get("/accounts/{account_id}", response_model=Account)
def get_account(account_id: int, user_id: int = Depends(get_current_user_id)):
    rows = query("SELECT * FROM accounts WHERE id = %s AND user_id = %s", (account_id, user_id))
    if not rows:
        raise HTTPException(status_code=404, detail="Account not found")
    return _row_to_account(rows[0])


@router.get("/accounts/{account_id}/transactions", response_model=List[Transaction])
def list_transactions(account_id: int, user_id: int = Depends(get_current_user_id)):
    acc = query("SELECT id FROM accounts WHERE id = %s AND user_id = %s", (account_id, user_id))
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found")
    rows = query(
        "SELECT * FROM transactions WHERE account_id = %s ORDER BY created_at DESC LIMIT 100",
        (account_id,),
    )
    return [_row_to_txn(r) for r in rows]


@router.get("/accounts/{account_id}/statement-url", response_model=DocumentUrl)
def statement_url(account_id: int, user_id: int = Depends(get_current_user_id)):
    acc = query("SELECT id FROM accounts WHERE id = %s AND user_id = %s", (account_id, user_id))
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found")
    return DocumentUrl(url=f"/api/accounts/{account_id}/statement/download")


@router.get("/dashboard/summary", response_model=DashboardSummary)
def dashboard_summary(user_id: int = Depends(get_current_user_id)):
    accounts_rows = query("SELECT * FROM accounts WHERE user_id = %s", (user_id,))
    accounts = [_row_to_account(r) for r in accounts_rows]
    total_balance = sum(a.balance for a in accounts)

    now = datetime.utcnow()
    start_of_month = datetime(now.year, now.month, 1)

    monthly_income = 0.0
    monthly_spending = 0.0
    pending_count = 0
    recent_txns: List[Transaction] = []

    if accounts_rows:
        account_ids = [r["id"] for r in accounts_rows]
        placeholders = ", ".join(["%s"] * len(account_ids))
        txn_rows = query(
            f"SELECT * FROM transactions WHERE account_id IN ({placeholders}) ORDER BY created_at DESC LIMIT 20",
            tuple(account_ids),
        )
        for r in txn_rows:
            txn = _row_to_txn(r)
            recent_txns.append(txn)
            if txn.createdAt.replace(tzinfo=None) >= start_of_month:
                if txn.type == "credit":
                    monthly_income += txn.amount
                else:
                    monthly_spending += txn.amount
            if txn.status == "pending":
                pending_count += 1

    return DashboardSummary(
        totalBalance=total_balance,
        monthlyIncome=monthly_income,
        monthlySpending=monthly_spending,
        pendingTransactions=pending_count,
        savingsGoalProgress=0.0,
        accounts=accounts,
        recentTransactions=recent_txns,
    )
