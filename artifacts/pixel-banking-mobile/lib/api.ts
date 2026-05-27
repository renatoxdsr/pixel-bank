import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

let tokenGetter: () => string | null = () => null;
export const setTokenGetter = (fn: () => string | null) => {
  tokenGetter = fn;
};

const getBaseUrl = () =>
  process.env.EXPO_PUBLIC_DOMAIN
    ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
    : "";

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = tokenGetter();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options?.headers as Record<string, string> | undefined),
  };
  const res = await fetch(`${getBaseUrl()}${path}`, { ...options, headers });
  if (res.status === 204) return null as T;
  const data = await res.json();
  if (!res.ok) throw new Error(data?.detail || `HTTP ${res.status}`);
  return data as T;
}

export interface User {
  id: number; firstName: string; lastName: string; email: string;
  address: string; nationality: string; salary?: number | null;
  phone?: string | null; profilePhoto?: string | null;
  referralCode: string; createdAt: string;
}
export interface Account {
  id: number; type: string; accountNumber: string; sortCode: string;
  balance: number; currency: string; status: string;
  interestRate?: number | null; createdAt: string;
}
export interface Transaction {
  id: number; accountId: number; amount: number; type: string;
  description: string; category?: string | null; status: string;
  reference?: string | null; createdAt: string;
}
export interface DashboardSummary {
  totalBalance: number; monthlyIncome: number; monthlySpending: number;
  pendingTransactions: number; savingsGoalProgress: number;
  accounts: Account[]; recentTransactions: Transaction[];
}
export interface SavingsGoal {
  id: number; name: string; targetAmount: number; currentAmount: number;
  deadline?: string | null; emoji?: string | null; status: string; createdAt: string;
}
export interface CreditCard {
  id: number; cardNumber: string; cardHolder: string; expiryMonth: number;
  expiryYear: number; cardType: string; creditLimit: number; currentBalance: number;
  availableCredit: number; spendingLimit?: number | null; status: string; createdAt: string;
}
export interface PaymentReminder {
  id: number; name: string; amount: number; dueDate: string; frequency: string;
  isAutoPayment: boolean; fromAccountId?: number | null; status: string; createdAt: string;
}
export interface CreditScoreFactor {
  factor: string; score: number; maxScore: number; status: string; tip: string;
}
export interface CreditScoreReport {
  score: number; band: string; lastUpdated: string;
  factors: CreditScoreFactor[];
  history: { month: string; score: number }[];
}
export interface Notification {
  id: number; title: string; message: string; type: string;
  isRead: boolean; createdAt: string;
}
export interface ReferralSummary {
  referralCode: string; totalRewards: number; pendingRewards: number;
  referrals: { id: number; name: string; status: string; reward: number; joinedAt: string }[];
}

export const useDashboard = () =>
  useQuery({ queryKey: ["dashboard"], queryFn: () => apiFetch<DashboardSummary>("/api/dashboard/summary") });

export const useAccounts = () =>
  useQuery({ queryKey: ["accounts"], queryFn: () => apiFetch<Account[]>("/api/accounts") });

export const useAccountTransactions = (id: number) =>
  useQuery({ queryKey: ["transactions", id], queryFn: () => apiFetch<Transaction[]>(`/api/accounts/${id}/transactions`), enabled: !!id });

export const useSavingsGoals = () =>
  useQuery({ queryKey: ["savings"], queryFn: () => apiFetch<SavingsGoal[]>("/api/savings-goals") });

export const useCreditCards = () =>
  useQuery({ queryKey: ["cards"], queryFn: () => apiFetch<CreditCard[]>("/api/credit-cards") });

export const usePaymentReminders = () =>
  useQuery({ queryKey: ["payments"], queryFn: () => apiFetch<PaymentReminder[]>("/api/payment-reminders") });

export const useCreditScore = () =>
  useQuery({ queryKey: ["credit-score"], queryFn: () => apiFetch<CreditScoreReport>("/api/credit-score") });

export const useNotifications = () =>
  useQuery({ queryKey: ["notifications"], queryFn: () => apiFetch<Notification[]>("/api/notifications") });

export const useReferrals = () =>
  useQuery({ queryKey: ["referrals"], queryFn: () => apiFetch<ReferralSummary>("/api/referrals") });

export const useMarkAllRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch("/api/notifications/read-all", { method: "PATCH" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
};

export const useCreateSavingsGoal = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; targetAmount: number; currentAmount?: number; deadline?: string }) =>
      apiFetch<SavingsGoal>("/api/savings-goals", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["savings"] }),
  });
};

export const useDeleteSavingsGoal = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiFetch(`/api/savings-goals/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["savings"] }),
  });
};

export const useCreatePaymentReminder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; amount: number; dueDate: string; frequency: string; isAutoPayment: boolean }) =>
      apiFetch<PaymentReminder>("/api/payment-reminders", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payments"] }),
  });
};

export const useLoginMutation = () =>
  useMutation({
    mutationFn: (body: { email: string; password: string }) =>
      apiFetch<{ token: string; user: User }>("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),
  });

export const useSignupMutation = () =>
  useMutation({
    mutationFn: (body: { firstName: string; lastName: string; email: string; password: string; address: string; nationality: string; salary: number }) =>
      apiFetch<{ token: string; user: User }>("/api/auth/signup", { method: "POST", body: JSON.stringify(body) }),
  });
