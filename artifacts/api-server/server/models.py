from __future__ import annotations
from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel, EmailStr


class HealthStatus(BaseModel):
    status: str


class LoginInput(BaseModel):
    email: str
    password: str


class SignupInput(BaseModel):
    firstName: str
    lastName: str
    email: str
    password: str
    address: str
    nationality: str
    salary: Optional[float] = None
    phone: Optional[str] = None
    profilePhoto: Optional[str] = None
    documentPhoto: Optional[str] = None


class UserOut(BaseModel):
    id: int
    firstName: str
    lastName: str
    email: str
    address: str
    nationality: str
    salary: Optional[float] = None
    phone: Optional[str] = None
    profilePhoto: Optional[str] = None
    referralCode: str
    role: str = "customer"
    createdAt: datetime

    class Config:
        from_attributes = True


class AuthResponse(BaseModel):
    token: str
    user: UserOut


class UserUpdate(BaseModel):
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    salary: Optional[float] = None
    profilePhoto: Optional[str] = None


class DocumentUrl(BaseModel):
    url: str


class Account(BaseModel):
    id: int
    type: str
    accountNumber: str
    sortCode: str
    balance: float
    currency: str = "GBP"
    status: str
    interestRate: Optional[float] = None
    createdAt: datetime


class Transaction(BaseModel):
    id: int
    accountId: int
    amount: float
    type: str
    description: str
    category: Optional[str] = None
    status: str
    reference: Optional[str] = None
    createdAt: datetime


class DashboardSummary(BaseModel):
    totalBalance: float
    monthlyIncome: float
    monthlySpending: float
    pendingTransactions: int
    savingsGoalProgress: float
    accounts: List[Account]
    recentTransactions: List[Transaction]


class SavingsGoal(BaseModel):
    id: int
    name: str
    targetAmount: float
    currentAmount: float
    deadline: Optional[str] = None
    emoji: Optional[str] = None
    status: str
    createdAt: datetime


class SavingsGoalInput(BaseModel):
    name: str
    targetAmount: float
    currentAmount: float = 0
    deadline: Optional[str] = None
    emoji: Optional[str] = None


class SavingsGoalUpdate(BaseModel):
    name: Optional[str] = None
    targetAmount: Optional[float] = None
    currentAmount: Optional[float] = None
    deadline: Optional[str] = None
    emoji: Optional[str] = None
    status: Optional[str] = None


class CreditCard(BaseModel):
    id: int
    cardNumber: str
    cardHolder: str
    expiryMonth: int
    expiryYear: int
    cardType: str
    creditLimit: float
    currentBalance: float
    availableCredit: float
    spendingLimit: Optional[float] = None
    status: str
    createdAt: datetime


class CreditCardRequest(BaseModel):
    cardType: str
    requestedLimit: float
    reason: Optional[str] = None


class SpendingLimitUpdate(BaseModel):
    spendingLimit: Optional[float] = None


class PaymentReminder(BaseModel):
    id: int
    name: str
    amount: float
    dueDate: str
    frequency: str
    isAutoPayment: bool
    fromAccountId: Optional[int] = None
    status: str
    createdAt: datetime


class PaymentReminderInput(BaseModel):
    name: str
    amount: float
    dueDate: str
    frequency: str
    isAutoPayment: bool
    fromAccountId: Optional[int] = None


class PaymentReminderUpdate(BaseModel):
    name: Optional[str] = None
    amount: Optional[float] = None
    dueDate: Optional[str] = None
    frequency: Optional[str] = None
    isAutoPayment: Optional[bool] = None
    fromAccountId: Optional[int] = None
    status: Optional[str] = None


class CreditScoreFactor(BaseModel):
    factor: str
    score: int
    maxScore: int
    status: str
    tip: str


class CreditScoreHistoryPoint(BaseModel):
    month: str
    score: int


class CreditScoreReport(BaseModel):
    score: int
    band: str
    lastUpdated: datetime
    factors: List[CreditScoreFactor]
    history: List[CreditScoreHistoryPoint]


class Notification(BaseModel):
    id: int
    title: str
    message: str
    type: str
    isRead: bool
    createdAt: datetime


class ReferralEntry(BaseModel):
    id: int
    name: str
    status: str
    reward: float
    joinedAt: datetime


class ReferralSummary(BaseModel):
    referralCode: str
    totalRewards: float
    pendingRewards: float
    referrals: List[ReferralEntry]


class BillRequest(BaseModel):
    id: int
    title: str
    totalAmount: float
    splitWith: List[str]
    amountPerPerson: Optional[float] = None
    status: str
    createdAt: datetime


class BillRequestInput(BaseModel):
    title: str
    totalAmount: float
    splitWith: List[str]


class LoanApplication(BaseModel):
    id: int
    customerId: Optional[str] = None
    age: Optional[int] = None
    region: Optional[str] = None
    accountType: Optional[str] = None
    tenureMonths: Optional[int] = None
    monthlyIncome: Optional[float] = None
    avgMonthlyBalance: Optional[float] = None
    creditScore: Optional[int] = None
    numProducts: Optional[int] = None
    hasCreditCard: Optional[bool] = None
    hasCryptoWallet: Optional[bool] = None
    usesMobileApp: Optional[bool] = None
    customerServiceCalls: Optional[int] = None
    missedPayments6m: Optional[int] = None
    supportRating: Optional[float] = None
    contractType: Optional[str] = None
    monthlyFees: Optional[float] = None
    digitalEngagementScore: Optional[int] = None
    loanAmount: float
    loanTermMonths: Optional[int] = None
    debtToIncomeRatio: Optional[float] = None
    interestRate: Optional[float] = None
    loanRepaid: Optional[int] = None
    repaymentProbability: float
    predictedOutcome: str
    status: str
    appliedAt: datetime


class LoanStats(BaseModel):
    total: int
    pending: int
    likelyToRepay: int
    highRisk: int
    historicalRepaidRate: float
    modelAccuracy: float
