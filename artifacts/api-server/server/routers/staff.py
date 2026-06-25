from typing import List
import threading
from fastapi import APIRouter, HTTPException, Depends
from server.database import query
from server.auth import get_current_user_id
from server.models import LoanApplication, LoanStats

router = APIRouter(prefix="/api/staff")

_model = None
_model_lock = threading.Lock()

_FEATURES = [
    "credit_score", "debt_to_income_ratio", "missed_payments_6m",
    "avg_monthly_balance", "monthly_income", "loan_amount",
    "loan_term_months", "digital_engagement_score",
    "customer_service_calls", "tenure_months",
]
_DEFAULTS = {
    "credit_score": 600, "debt_to_income_ratio": 0.30, "missed_payments_6m": 1,
    "avg_monthly_balance": 1000, "monthly_income": 2500, "loan_amount": 10000,
    "loan_term_months": 36, "digital_engagement_score": 50,
    "customer_service_calls": 2, "tenure_months": 18,
}


def _require_staff(user_id: int):
    rows = query("SELECT role FROM users WHERE id = %s", (user_id,))
    if not rows or rows[0]["role"] != "staff":
        raise HTTPException(status_code=403, detail="Staff access required")


def _get_features(r: dict) -> list:
    return [float(r.get(f) if r.get(f) is not None else _DEFAULTS[f]) for f in _FEATURES]


def _get_model():
    global _model
    with _model_lock:
        if _model is not None:
            return _model
        from sklearn.ensemble import GradientBoostingClassifier
        from sklearn.preprocessing import StandardScaler
        from sklearn.pipeline import Pipeline

        historical = query(
            "SELECT * FROM loan_applications WHERE loan_repaid IS NOT NULL"
        )
        if len(historical) < 20:
            return None

        X = [_get_features(r) for r in historical]
        y = [int(r["loan_repaid"]) for r in historical]

        pipe = Pipeline([
            ("scaler", StandardScaler()),
            ("clf", GradientBoostingClassifier(n_estimators=100, max_depth=4, random_state=42)),
        ])
        pipe.fit(X, y)
        _model = pipe
        return _model


def _compute_probability(r: dict) -> float:
    model = _get_model()
    if model is None:
        cs = float(r.get("credit_score") or 600) / 999
        dti = 1.0 - float(r.get("debt_to_income_ratio") or 0.3)
        missed = max(0.0, 1.0 - float(r.get("missed_payments_6m") or 0) * 0.2)
        return round(min(1.0, max(0.0, cs * 0.5 + dti * 0.3 + missed * 0.2)), 4)
    return round(float(model.predict_proba([_get_features(r)])[0][1]), 4)


def _row_to_loan(r: dict) -> LoanApplication:
    prob = _compute_probability(r)
    loan_repaid = r.get("loan_repaid")
    if loan_repaid is not None:
        predicted_outcome = "repaid" if int(loan_repaid) == 1 else "defaulted"
    else:
        predicted_outcome = "will_repay" if prob >= 0.60 else "wont_repay"

    return LoanApplication(
        id=r["id"],
        customerId=r.get("customer_id"),
        age=r.get("age"),
        region=r.get("region"),
        accountType=r.get("account_type"),
        tenureMonths=r.get("tenure_months"),
        monthlyIncome=float(r["monthly_income"]) if r.get("monthly_income") is not None else None,
        avgMonthlyBalance=float(r["avg_monthly_balance"]) if r.get("avg_monthly_balance") is not None else None,
        creditScore=r.get("credit_score"),
        numProducts=r.get("num_products"),
        hasCreditCard=r.get("has_credit_card"),
        hasCryptoWallet=r.get("has_crypto_wallet"),
        usesMobileApp=r.get("uses_mobile_app"),
        customerServiceCalls=r.get("customer_service_calls"),
        missedPayments6m=r.get("missed_payments_6m"),
        supportRating=float(r["support_rating"]) if r.get("support_rating") is not None else None,
        contractType=r.get("contract_type"),
        monthlyFees=float(r["monthly_fees"]) if r.get("monthly_fees") is not None else None,
        digitalEngagementScore=r.get("digital_engagement_score"),
        loanAmount=float(r["loan_amount"]) if r.get("loan_amount") is not None else 0.0,
        loanTermMonths=r.get("loan_term_months"),
        debtToIncomeRatio=float(r["debt_to_income_ratio"]) if r.get("debt_to_income_ratio") is not None else None,
        interestRate=float(r["interest_rate"]) if r.get("interest_rate") is not None else None,
        loanRepaid=int(loan_repaid) if loan_repaid is not None else None,
        repaymentProbability=prob,
        predictedOutcome=predicted_outcome,
        status=r.get("status", "pending"),
        appliedAt=r["applied_at"],
    )


@router.get("/loan-applications", response_model=List[LoanApplication])
def list_loan_applications(
    filter: str = "all",
    page: int = 1,
    user_id: int = Depends(get_current_user_id),
):
    _require_staff(user_id)
    limit = 100
    offset = (page - 1) * limit

    if filter == "pending":
        rows = query(
            "SELECT * FROM loan_applications WHERE loan_repaid IS NULL ORDER BY applied_at DESC LIMIT %s OFFSET %s",
            (limit, offset),
        )
    elif filter == "historical":
        rows = query(
            "SELECT * FROM loan_applications WHERE loan_repaid IS NOT NULL ORDER BY applied_at DESC LIMIT %s OFFSET %s",
            (limit, offset),
        )
    else:
        rows = query(
            "SELECT * FROM loan_applications ORDER BY applied_at DESC LIMIT %s OFFSET %s",
            (limit, offset),
        )
    return [_row_to_loan(r) for r in rows]


@router.get("/loan-applications/stats", response_model=LoanStats)
def get_loan_stats(user_id: int = Depends(get_current_user_id)):
    _require_staff(user_id)

    total_row = query("SELECT COUNT(*) AS c FROM loan_applications")[0]["c"]
    pending_rows = query("SELECT * FROM loan_applications WHERE loan_repaid IS NULL")
    hist_counts = query(
        "SELECT loan_repaid, COUNT(*) AS c FROM loan_applications WHERE loan_repaid IS NOT NULL GROUP BY loan_repaid"
    )

    hist_repaid = next((int(r["c"]) for r in hist_counts if r["loan_repaid"] == 1), 0)
    hist_defaulted = next((int(r["c"]) for r in hist_counts if r["loan_repaid"] == 0), 0)
    hist_total = hist_repaid + hist_defaulted

    pending_probs = [_compute_probability(r) for r in pending_rows]
    likely = sum(1 for p in pending_probs if p >= 0.60)
    high_risk = sum(1 for p in pending_probs if p < 0.40)

    model = _get_model()
    accuracy = 0.0
    if model:
        sample = query(
            "SELECT * FROM loan_applications WHERE loan_repaid IS NOT NULL ORDER BY RANDOM() LIMIT 300"
        )
        if sample:
            X = [_get_features(r) for r in sample]
            y_true = [int(r["loan_repaid"]) for r in sample]
            y_pred = model.predict(X).tolist()
            correct = sum(1 for a, b in zip(y_true, y_pred) if a == b)
            accuracy = round(correct / len(sample) * 100, 1)

    return LoanStats(
        total=int(total_row),
        pending=len(pending_rows),
        likelyToRepay=likely,
        highRisk=high_risk,
        historicalRepaidRate=round(hist_repaid / hist_total * 100, 1) if hist_total else 0.0,
        modelAccuracy=accuracy,
    )
