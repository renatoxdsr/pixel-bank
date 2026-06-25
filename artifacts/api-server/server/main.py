import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from server.routers import auth, users, accounts, savings, credit_cards, payments, credit_score, notifications, referrals, bills, staff, chat

app = FastAPI(title="Pixel Banking Group API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(accounts.router)
app.include_router(savings.router)
app.include_router(credit_cards.router)
app.include_router(payments.router)
app.include_router(credit_score.router)
app.include_router(notifications.router)
app.include_router(referrals.router)
app.include_router(bills.router)
app.include_router(staff.router)
app.include_router(chat.router)


@app.get("/api/healthz")
def health():
    return {"status": "ok"}
