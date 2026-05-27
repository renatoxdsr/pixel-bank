from fastapi import APIRouter, Depends
from server.database import query
from server.auth import get_current_user_id
from server.models import ReferralSummary, ReferralEntry

router = APIRouter(prefix="/api")


@router.get("/referrals", response_model=ReferralSummary)
def list_referrals(user_id: int = Depends(get_current_user_id)):
    user = query("SELECT referral_code FROM users WHERE id = %s", (user_id,))
    referral_code = user[0]["referral_code"] if user else "PBG000000"

    rows = query(
        "SELECT * FROM referrals WHERE referrer_id = %s ORDER BY joined_at",
        (user_id,),
    )
    total_rewards = sum(float(r["reward"]) for r in rows if r["status"] == "completed")
    pending_rewards = sum(float(r["reward"]) for r in rows if r["status"] == "pending")

    referrals = [
        ReferralEntry(
            id=r["id"], name=r["referee_name"], status=r["status"],
            reward=float(r["reward"]), joinedAt=r["joined_at"],
        )
        for r in rows
    ]
    return ReferralSummary(
        referralCode=referral_code,
        totalRewards=total_rewards,
        pendingRewards=pending_rewards,
        referrals=referrals,
    )
