from typing import List, Optional
from fastapi import APIRouter, HTTPException, Depends
from server.database import query
from server.auth import get_current_user_id
from server.models import LoanApplication, LoanStats

router = APIRouter(prefix="/api/staff")


def _require_staff(user_id: int):
    rows = query("SELECT role FROM users WHERE id = %s", (user_id,))
    if not rows or rows[0]["role"] != "staff":
        raise HTTPException(status_code=403, detail="Staff access required")


def _compute_probability(
    credit_score: int,
    debt_to_income: float,
    employment_status: str,
    loan_amount: float,
    annual_income: float,
) -> float:
    cs_factor = (min(max(credit_score, 300), 999) - 300) / 699
    dti_factor = max(0.0, 1.0 - debt_to_income / 100)
    emp_factors = {"employed": 1.0, "self_employed": 0.75, "part_time": 0.5, "unemployed": 0.0}
    emp_factor = emp_factors.get(employment_status, 0.5)
    income = max(annual_income, 1)
    ratio_factor = max(0.0, 1.0 - loan_amount / income)
    prob = 0.40 * cs_factor + 0.30 * dti_factor + 0.15 * emp_factor + 0.15 * ratio_factor
    return round(min(max(prob, 0.0), 1.0), 4)


def _row_to_loan(r: dict) -> LoanApplication:
    prob = _compute_probability(
        r["credit_score"] or 500,
        float(r["debt_to_income"] or 50),
        r["employment_status"] or "unemployed",
        float(r["loan_amount"]),
        float(r["annual_income"] or 1),
    )
    loan_repaid = r.get("loan_repaid")
    if loan_repaid is not None:
        predicted_outcome = "repaid" if loan_repaid == 1 else "defaulted"
    else:
        predicted_outcome = "will_repay" if prob >= 0.60 else "wont_repay"
    return LoanApplication(
        id=r["id"],
        applicantName=r["applicant_name"],
        email=r.get("email"),
        loanAmount=float(r["loan_amount"]),
        purpose=r.get("purpose"),
        annualIncome=float(r["annual_income"]) if r.get("annual_income") else None,
        creditScore=r.get("credit_score"),
        employmentStatus=r.get("employment_status"),
        loanTermMonths=r.get("loan_term_months"),
        debtToIncome=float(r["debt_to_income"]) if r.get("debt_to_income") else None,
        loanRepaid=loan_repaid,
        repaymentProbability=prob,
        predictedOutcome=predicted_outcome,
        status=r.get("status", "pending"),
        appliedAt=r["applied_at"],
    )


@router.get("/loan-applications", response_model=List[LoanApplication])
def list_loan_applications(user_id: int = Depends(get_current_user_id)):
    _require_staff(user_id)
    rows = query("SELECT * FROM loan_applications ORDER BY applied_at DESC")
    return [_row_to_loan(r) for r in rows]


@router.get("/loan-applications/stats", response_model=LoanStats)
def get_loan_stats(user_id: int = Depends(get_current_user_id)):
    _require_staff(user_id)
    rows = query("SELECT * FROM loan_applications")
    applications = [_row_to_loan(r) for r in rows]
    total = len(applications)
    likely = sum(1 for a in applications if a.repaymentProbability >= 0.60 and a.loanRepaid is None)
    high_risk = sum(1 for a in applications if a.repaymentProbability < 0.40 and a.loanRepaid is None)
    historical = [a for a in applications if a.loanRepaid is not None]
    hist_repaid = sum(1 for a in historical if a.loanRepaid == 1)
    accuracy = 0.0
    if historical:
        correct = sum(
            1 for a in historical
            if (a.repaymentProbability >= 0.60 and a.loanRepaid == 1)
            or (a.repaymentProbability < 0.60 and a.loanRepaid == 0)
        )
        accuracy = round(correct / len(historical) * 100, 1)
    return LoanStats(
        total=total,
        pending=sum(1 for a in applications if a.loanRepaid is None),
        likelyToRepay=likely,
        highRisk=high_risk,
        historicalRepaidRate=round(hist_repaid / len(historical) * 100, 1) if historical else 0.0,
        modelAccuracy=accuracy,
    )
