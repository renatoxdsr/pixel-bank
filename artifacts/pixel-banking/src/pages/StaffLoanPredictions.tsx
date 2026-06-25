import { useGetMe } from "@workspace/api-client-react";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import {
  Shield, TrendingUp, AlertTriangle, CheckCircle2, Clock,
  ChevronDown, ChevronUp, Search, Brain, Users, Percent,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface LoanApplication {
  id: number;
  applicantName: string;
  email?: string;
  loanAmount: number;
  purpose?: string;
  annualIncome?: number;
  creditScore?: number;
  employmentStatus?: string;
  loanTermMonths?: number;
  debtToIncome?: number;
  loanRepaid?: number | null;
  repaymentProbability: number;
  predictedOutcome: string;
  status: string;
  appliedAt: string;
}

interface LoanStats {
  total: number;
  pending: number;
  likelyToRepay: number;
  highRisk: number;
  historicalRepaidRate: number;
  modelAccuracy: number;
}

function fmt(n: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(n);
}

function fetchStaff<T>(path: string): Promise<T> {
  const token = localStorage.getItem("pbg_token");
  return fetch(`/api/staff/${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  }).then(r => r.json());
}

const PURPOSE_LABELS: Record<string, string> = {
  home_improvement: "Home Improvement", debt_consolidation: "Debt Consolidation",
  car: "Car", education: "Education", medical: "Medical", vacation: "Vacation", business: "Business",
};
const EMP_LABELS: Record<string, string> = {
  employed: "Employed", self_employed: "Self-Employed", part_time: "Part-Time", unemployed: "Unemployed",
};

function ProbBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = value >= 0.70 ? "#22C55E" : value >= 0.45 ? "#F59E0B" : "#EF4444";
  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-2 rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="text-sm font-semibold tabular-nums" style={{ color }}>{pct}%</span>
    </div>
  );
}

function OutcomeBadge({ outcome, loanRepaid }: { outcome: string; loanRepaid?: number | null }) {
  if (loanRepaid === 1) return <Badge className="bg-green-100 text-green-700 border-green-200">✓ Repaid</Badge>;
  if (loanRepaid === 0) return <Badge className="bg-red-100 text-red-700 border-red-200">✕ Defaulted</Badge>;
  if (outcome === "will_repay") return <Badge className="bg-blue-100 text-blue-700 border-blue-200">Likely to Repay</Badge>;
  return <Badge className="bg-orange-100 text-orange-700 border-orange-200">High Risk</Badge>;
}

function CreditBadge({ score }: { score?: number }) {
  if (!score) return <span className="text-gray-400">—</span>;
  const color = score >= 750 ? "text-green-600" : score >= 600 ? "text-amber-600" : "text-red-600";
  return <span className={`font-semibold tabular-nums ${color}`}>{score}</span>;
}

type SortKey = "applicantName" | "loanAmount" | "creditScore" | "debtToIncome" | "repaymentProbability" | "appliedAt";

export default function StaffLoanPredictions() {
  const [, setLocation] = useLocation();
  const { data: user, isLoading: userLoading } = useGetMe();
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [stats, setStats] = useState<LoanStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "will_repay" | "wont_repay" | "historical">("all");
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("appliedAt");
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    if (userLoading) return;
    if (!user) { setLocation("/login"); return; }
    if ((user as any).role !== "staff") { setLocation("/dashboard"); return; }
    Promise.all([
      fetchStaff<LoanApplication[]>("loan-applications"),
      fetchStaff<LoanStats>("loan-applications/stats"),
    ]).then(([apps, s]) => {
      setApplications(apps);
      setStats(s);
    }).finally(() => setLoading(false));
  }, [user, userLoading, setLocation]);

  const filtered = applications
    .filter(a => {
      if (tab === "will_repay") return a.loanRepaid == null && a.repaymentProbability >= 0.60;
      if (tab === "wont_repay") return a.loanRepaid == null && a.repaymentProbability < 0.60;
      if (tab === "historical") return a.loanRepaid != null;
      return true;
    })
    .filter(a => {
      if (!search) return true;
      const q = search.toLowerCase();
      return a.applicantName.toLowerCase().includes(q) || a.email?.toLowerCase().includes(q) || a.purpose?.includes(q);
    })
    .sort((a, b) => {
      const av = a[sortKey] ?? 0;
      const bv = b[sortKey] ?? 0;
      if (typeof av === "string" && typeof bv === "string") return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      return sortAsc ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };
  const SortIcon = ({ k }: { k: SortKey }) =>
    sortKey === k ? (sortAsc ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />) : <ChevronDown className="w-3.5 h-3.5 text-gray-300" />;

  // Chart data: probability buckets
  const buckets = [
    { label: "0–20%", range: [0, 0.2], color: "#EF4444" },
    { label: "20–40%", range: [0.2, 0.4], color: "#F97316" },
    { label: "40–60%", range: [0.4, 0.6], color: "#F59E0B" },
    { label: "60–80%", range: [0.6, 0.8], color: "#22C55E" },
    { label: "80–100%", range: [0.8, 1.01], color: "#16A34A" },
  ];
  const chartData = buckets.map(b => ({
    label: b.label,
    count: applications.filter(a => a.repaymentProbability >= b.range[0] && a.repaymentProbability < b.range[1]).length,
    color: b.color,
  }));

  if (userLoading || loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-gray-200 rounded-lg w-72" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-28 bg-gray-200 rounded-xl" />)}
        </div>
        <div className="h-64 bg-gray-200 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0A1628] flex items-center justify-center">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Loan Repayment Predictions</h1>
            <p className="text-sm text-gray-500">AI-powered repayment likelihood analysis</p>
          </div>
        </div>
        <Badge className="bg-[#0A1628] text-white border-0 text-xs px-3 py-1.5 self-start md:self-auto">
          <Shield className="w-3.5 h-3.5 mr-1.5" />
          Staff Portal — {user?.firstName} {user?.lastName}
        </Badge>
      </div>

      {/* Stats cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Total Applications", value: stats.total, icon: Users, color: "text-gray-700", bg: "bg-gray-50" },
            { label: "Pending Review", value: stats.pending, icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "Likely to Repay", value: stats.likelyToRepay, icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50" },
            { label: "High Risk", value: stats.highRisk, icon: AlertTriangle, color: "text-red-600", bg: "bg-red-50" },
            { label: "Historical Repaid Rate", value: `${stats.historicalRepaidRate}%`, icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "Model Accuracy", value: `${stats.modelAccuracy}%`, icon: Percent, color: "text-purple-600", bg: "bg-purple-50" },
          ].map(card => {
            const Icon = card.icon;
            return (
              <div key={card.label} className={`${card.bg} rounded-xl p-4 border border-gray-100`}>
                <div className="flex items-center gap-2 mb-2">
                  <Icon className={`w-4 h-4 ${card.color}`} />
                </div>
                <div className={`text-2xl font-bold ${card.color} tabular-nums`}>{card.value}</div>
                <div className="text-xs text-gray-500 mt-0.5 leading-tight">{card.label}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Chart */}
      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Repayment Probability Distribution</h3>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={chartData} barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, fontSize: 12 }}
              formatter={(v: number) => [`${v} applicants`, "Count"]}
            />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {chartData.map((d, i) => <Cell key={i} fill={d.color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100">
        {/* Toolbar */}
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <Tabs value={tab} onValueChange={v => setTab(v as typeof tab)}>
            <TabsList className="h-8 text-xs">
              <TabsTrigger value="all" className="text-xs px-3">All ({applications.length})</TabsTrigger>
              <TabsTrigger value="will_repay" className="text-xs px-3 text-green-700">
                Likely to Repay ({applications.filter(a => a.loanRepaid == null && a.repaymentProbability >= 0.60).length})
              </TabsTrigger>
              <TabsTrigger value="wont_repay" className="text-xs px-3 text-red-700">
                High Risk ({applications.filter(a => a.loanRepaid == null && a.repaymentProbability < 0.60).length})
              </TabsTrigger>
              <TabsTrigger value="historical" className="text-xs px-3">
                Historical ({applications.filter(a => a.loanRepaid != null).length})
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative w-full sm:w-52">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search applicants…"
              className="pl-8 h-8 text-xs"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60">
                {([
                  { label: "Applicant", key: "applicantName" },
                  { label: "Loan Amount", key: "loanAmount" },
                  { label: "Credit Score", key: "creditScore" },
                  { label: "DTI %", key: "debtToIncome" },
                  { label: "Employment", key: null },
                  { label: "Purpose", key: null },
                  { label: "Repayment Probability", key: "repaymentProbability" },
                  { label: "Outcome", key: null },
                  { label: "Applied", key: "appliedAt" },
                ] as { label: string; key: SortKey | null }[]).map(col => (
                  <th
                    key={col.label}
                    className={`px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap ${col.key ? "cursor-pointer hover:text-gray-700 select-none" : ""}`}
                    onClick={() => col.key && toggleSort(col.key)}
                  >
                    <span className="flex items-center gap-1">
                      {col.label}
                      {col.key && <SortIcon k={col.key} />}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="px-4 py-10 text-center text-gray-400 text-sm">No applications found</td></tr>
              )}
              {filtered.map(a => (
                <tr key={a.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{a.applicantName}</div>
                    {a.email && <div className="text-xs text-gray-400">{a.email}</div>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-semibold text-gray-800 tabular-nums">
                    {fmt(a.loanAmount)}
                    {a.loanTermMonths && <div className="text-xs text-gray-400 font-normal">{a.loanTermMonths} months</div>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <CreditBadge score={a.creditScore} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {a.debtToIncome != null ? (
                      <span className={`font-semibold tabular-nums ${a.debtToIncome >= 50 ? "text-red-600" : a.debtToIncome >= 35 ? "text-amber-600" : "text-green-600"}`}>
                        {a.debtToIncome}%
                      </span>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-gray-600 text-xs">
                    {EMP_LABELS[a.employmentStatus ?? ""] ?? a.employmentStatus ?? "—"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-gray-500 text-xs">
                    {PURPOSE_LABELS[a.purpose ?? ""] ?? a.purpose ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <ProbBar value={a.repaymentProbability} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <OutcomeBadge outcome={a.predictedOutcome} loanRepaid={a.loanRepaid} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-400">
                    {new Date(a.appliedAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-gray-100 text-xs text-gray-400">
          Showing {filtered.length} of {applications.length} applications
        </div>
      </div>

      {/* Model info */}
      <div className="bg-[#0A1628]/5 border border-[#0A1628]/10 rounded-xl p-4 text-xs text-gray-500">
        <span className="font-semibold text-gray-700">Model factors: </span>
        Credit score (40%) · Debt-to-income ratio (30%) · Employment status (15%) · Loan-to-income ratio (15%)
        {stats && <span className="ml-2">· Validated on {applications.filter(a => a.loanRepaid != null).length} historical loans with {stats.modelAccuracy}% accuracy</span>}
      </div>
    </div>
  );
}
