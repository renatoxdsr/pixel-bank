import { useGetMe } from "@workspace/api-client-react";
import { useEffect, useState, useCallback } from "react";
import { useLocation } from "wouter";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend,
} from "recharts";
import {
  Shield, TrendingUp, AlertTriangle, CheckCircle2, Clock,
  ChevronDown, ChevronUp, Search, Brain, Users, Activity,
  ChevronLeft, ChevronRight, Smartphone, CreditCard, Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

// ── Types ────────────────────────────────────────────────────────────────────
interface LoanApplication {
  id: number;
  customerId?: string;
  age?: number;
  region?: string;
  accountType?: string;
  tenureMonths?: number;
  monthlyIncome?: number;
  avgMonthlyBalance?: number;
  creditScore?: number;
  numProducts?: number;
  hasCreditCard?: boolean;
  hasCryptoWallet?: boolean;
  usesMobileApp?: boolean;
  customerServiceCalls?: number;
  missedPayments6m?: number;
  supportRating?: number;
  contractType?: string;
  monthlyFees?: number;
  digitalEngagementScore?: number;
  loanAmount: number;
  loanTermMonths?: number;
  debtToIncomeRatio?: number;
  interestRate?: number;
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

// ── Helpers ──────────────────────────────────────────────────────────────────
const GBP = (n: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(n);

function staffFetch<T>(path: string): Promise<T> {
  const token = localStorage.getItem("pbg_token");
  return fetch(`/api/staff/${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  }).then(r => {
    if (!r.ok) throw new Error(r.statusText);
    return r.json();
  });
}

// ── Sub-components ────────────────────────────────────────────────────────────
function ProbBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = value >= 0.70 ? "#16A34A" : value >= 0.45 ? "#D97706" : "#DC2626";
  return (
    <div className="flex items-center gap-2 min-w-[130px]">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs font-bold tabular-nums w-8 text-right" style={{ color }}>{pct}%</span>
    </div>
  );
}

function OutcomeBadge({ a }: { a: LoanApplication }) {
  if (a.loanRepaid === 1)  return <Badge className="bg-green-50 text-green-700 border border-green-200 text-[10px] font-semibold">✓ Repaid</Badge>;
  if (a.loanRepaid === 0)  return <Badge className="bg-red-50 text-red-700 border border-red-200 text-[10px] font-semibold">✕ Defaulted</Badge>;
  if (a.predictedOutcome === "will_repay") return <Badge className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">↑ Likely</Badge>;
  return <Badge className="bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-semibold">⚠ High Risk</Badge>;
}

function CsCell({ score }: { score?: number }) {
  if (!score) return <span className="text-gray-300">—</span>;
  const cls = score >= 750 ? "text-green-600" : score >= 600 ? "text-amber-600" : "text-red-600";
  return <span className={`font-bold tabular-nums text-xs ${cls}`}>{score}</span>;
}

function MissedCell({ n }: { n?: number }) {
  if (n == null) return <span className="text-gray-300">—</span>;
  const cls = n === 0 ? "text-green-600" : n <= 1 ? "text-amber-600" : "text-red-600";
  return <span className={`font-bold tabular-nums text-xs ${cls}`}>{n}</span>;
}

type SortKey = keyof LoanApplication;

export default function StaffLoanPredictions() {
  const [, setLocation] = useLocation();
  const { data: user, isLoading: userLoading } = useGetMe();

  const [apps, setApps] = useState<LoanApplication[]>([]);
  const [stats, setStats] = useState<LoanStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "pending" | "historical">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<SortKey>("appliedAt");
  const [sortAsc, setSortAsc] = useState(false);

  // Auth guard
  useEffect(() => {
    if (userLoading) return;
    if (!user) { setLocation("/login"); return; }
    if ((user as any).role !== "staff") { setLocation("/dashboard"); return; }
  }, [user, userLoading, setLocation]);

  const fetchApps = useCallback((filterTab: string, pg: number) => {
    setLoading(true);
    const filter = filterTab === "all" ? "all" : filterTab === "pending" ? "pending" : "historical";
    staffFetch<LoanApplication[]>(`loan-applications?filter=${filter}&page=${pg}`)
      .then(setApps)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user || (user as any).role !== "staff") return;
    fetchApps(tab, page);
  }, [tab, page, user, fetchApps]);

  useEffect(() => {
    if (!user || (user as any).role !== "staff") return;
    setStatsLoading(true);
    staffFetch<LoanStats>("loan-applications/stats")
      .then(setStats)
      .finally(() => setStatsLoading(false));
  }, [user]);

  const handleTabChange = (v: string) => {
    setTab(v as typeof tab);
    setPage(1);
    setSearch("");
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(s => !s);
    else { setSortKey(key); setSortAsc(false); }
  };

  const filtered = apps
    .filter(a => {
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        a.customerId?.toLowerCase().includes(q) ||
        a.region?.toLowerCase().includes(q) ||
        a.accountType?.toLowerCase().includes(q) ||
        a.contractType?.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const av = (a[sortKey] as any) ?? (typeof (b[sortKey] as any) === "number" ? -1 : "");
      const bv = (b[sortKey] as any) ?? (typeof (a[sortKey] as any) === "number" ? -1 : "");
      if (typeof av === "string") return sortAsc ? av.localeCompare(String(bv)) : String(bv).localeCompare(av);
      return sortAsc ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });

  // Chart data
  const buckets = [
    { label: "0–20%",   range: [0, 0.2],  color: "#DC2626" },
    { label: "20–40%",  range: [0.2, 0.4], color: "#F97316" },
    { label: "40–60%",  range: [0.4, 0.6], color: "#D97706" },
    { label: "60–80%",  range: [0.6, 0.8], color: "#16A34A" },
    { label: "80–100%", range: [0.8, 1.01], color: "#15803D" },
  ];
  const chartData = buckets.map(b => ({
    label: b.label,
    count: apps.filter(a => a.repaymentProbability >= b.range[0] && a.repaymentProbability < b.range[1]).length,
    color: b.color,
  }));

  const pieData = stats
    ? [
        { name: "Repaid",    value: Math.round(stats.historicalRepaidRate),       fill: "#16A34A" },
        { name: "Defaulted", value: Math.round(100 - stats.historicalRepaidRate), fill: "#DC2626" },
      ]
    : [];

  if (userLoading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 rounded-full border-4 border-[#2563EB] border-t-transparent animate-spin" /></div>;
  }

  const SortIcon = ({ k }: { k: SortKey }) =>
    sortKey === k
      ? (sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)
      : <ChevronDown className="w-3 h-3 text-gray-300" />;

  const cols: { label: string; key: SortKey | null; render: (a: LoanApplication) => React.ReactNode }[] = [
    { label: "Customer", key: "customerId", render: a => (
        <div>
          <div className="font-mono text-xs font-semibold text-gray-800">{a.customerId ?? "—"}</div>
          <div className="text-[10px] text-gray-400">{a.region ?? "—"} · Age {a.age ?? "—"}</div>
        </div>
      )
    },
    { label: "Account", key: "accountType", render: a => (
        <div>
          <div className="text-xs font-medium text-gray-700">{a.accountType ?? "—"}</div>
          <div className="text-[10px] text-gray-400">{a.contractType ?? "—"}</div>
        </div>
      )
    },
    { label: "Credit Score", key: "creditScore", render: a => <CsCell score={a.creditScore} /> },
    { label: "Missed Pmts", key: "missedPayments6m", render: a => <MissedCell n={a.missedPayments6m} /> },
    { label: "DTI", key: "debtToIncomeRatio", render: a => {
        const v = a.debtToIncomeRatio;
        if (v == null) return <span className="text-gray-300 text-xs">—</span>;
        const cls = v > 0.5 ? "text-red-600" : v > 0.3 ? "text-amber-600" : "text-green-600";
        return <span className={`text-xs font-bold tabular-nums ${cls}`}>{(v * 100).toFixed(0)}%</span>;
      }
    },
    { label: "Loan / Term", key: "loanAmount", render: a => (
        <div>
          <div className="text-xs font-semibold text-gray-800">{GBP(a.loanAmount)}</div>
          <div className="text-[10px] text-gray-400">{a.loanTermMonths ?? "—"} mo · {a.interestRate != null ? `${a.interestRate}%` : "—"}</div>
        </div>
      )
    },
    { label: "Income / Balance", key: "monthlyIncome", render: a => (
        <div>
          <div className="text-[10px] text-gray-500">Inc: {a.monthlyIncome != null ? GBP(a.monthlyIncome) : "—"}/mo</div>
          <div className="text-[10px] text-gray-400">Bal: {a.avgMonthlyBalance != null ? GBP(a.avgMonthlyBalance) : "—"}</div>
        </div>
      )
    },
    { label: "Digital", key: "digitalEngagementScore", render: a => {
        const v = a.digitalEngagementScore;
        if (v == null) return <span className="text-gray-300 text-xs">—</span>;
        const cls = v >= 70 ? "text-green-600" : v >= 40 ? "text-amber-600" : "text-gray-500";
        return (
          <div className={`text-xs font-bold ${cls}`}>
            {v}
            <div className="flex gap-0.5 mt-0.5">
              {a.usesMobileApp && <Smartphone className="w-2.5 h-2.5 text-blue-400" />}
              {a.hasCreditCard && <CreditCard className="w-2.5 h-2.5 text-purple-400" />}
              {a.hasCryptoWallet && <Wallet className="w-2.5 h-2.5 text-amber-400" />}
            </div>
          </div>
        );
      }
    },
    { label: "Repayment Prob.", key: "repaymentProbability", render: a => <ProbBar value={a.repaymentProbability} /> },
    { label: "Outcome", key: "predictedOutcome", render: a => <OutcomeBadge a={a} /> },
  ];

  return (
    <div className="space-y-5">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0A1628] flex items-center justify-center shrink-0">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">Loan Repayment Prediction</h1>
            <p className="text-xs text-gray-400">Gradient Boosting model · 1,200 customer records</p>
          </div>
        </div>
        <Badge className="bg-[#0A1628] text-white border-0 px-3 py-1.5 self-start md:self-auto">
          <Shield className="w-3.5 h-3.5 mr-1.5" />
          Staff Portal — {user?.firstName} {user?.lastName}
        </Badge>
      </div>

      {/* ── Stat cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
        {[
          { label: "Total Records",       value: statsLoading ? "…" : stats?.total,                     icon: Users,        color: "text-gray-700",   bg: "bg-gray-50"    },
          { label: "Pending Review",       value: statsLoading ? "…" : stats?.pending,                   icon: Clock,        color: "text-amber-600",  bg: "bg-amber-50"   },
          { label: "Likely to Repay",      value: statsLoading ? "…" : stats?.likelyToRepay,             icon: CheckCircle2, color: "text-green-600",  bg: "bg-green-50"   },
          { label: "High Risk",            value: statsLoading ? "…" : stats?.highRisk,                  icon: AlertTriangle,color: "text-red-600",    bg: "bg-red-50"     },
          { label: "Historical Repaid",    value: statsLoading ? "…" : `${stats?.historicalRepaidRate}%`,icon: TrendingUp,   color: "text-blue-600",   bg: "bg-blue-50"    },
          { label: "Model Accuracy",       value: statsLoading ? "…" : `${stats?.modelAccuracy}%`,       icon: Activity,     color: "text-purple-600", bg: "bg-purple-50"  },
        ].map(c => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`${c.bg} rounded-xl p-3 border border-gray-100`}>
              <Icon className={`w-3.5 h-3.5 ${c.color} mb-1.5`} />
              <div className={`text-xl font-bold ${c.color} tabular-nums leading-none`}>{c.value}</div>
              <div className="text-[10px] text-gray-500 mt-1 leading-tight">{c.label}</div>
            </div>
          );
        })}
      </div>

      {/* ── Charts ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-white rounded-xl border border-gray-100 p-4">
          <p className="text-xs font-semibold text-gray-600 mb-3">Repayment Probability Distribution (current page)</p>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={chartData} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #E5E7EB" }} formatter={(v: number) => [`${v}`, "Applicants"]} />
              <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                {chartData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4 flex flex-col">
          <p className="text-xs font-semibold text-gray-600 mb-2">Historical Repayment Rate</p>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={140}>
              <PieChart>
                <Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={52} innerRadius={28} paddingAngle={3}>
                  {pieData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #E5E7EB" }} formatter={(v: number) => [`${v}%`]} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-300 text-xs">Loading…</div>
          )}
        </div>
      </div>

      {/* ── Table ───────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-100">
        {/* toolbar */}
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <Tabs value={tab} onValueChange={handleTabChange}>
            <TabsList className="h-7">
              <TabsTrigger value="all"        className="text-[11px] px-3">All</TabsTrigger>
              <TabsTrigger value="pending"    className="text-[11px] px-3">Pending ({stats?.pending ?? "…"})</TabsTrigger>
              <TabsTrigger value="historical" className="text-[11px] px-3">Historical ({stats ? stats.total - stats.pending : "…"})</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative w-full sm:w-52">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search ID, region…" className="pl-7 h-7 text-[11px]" />
          </div>
        </div>

        {/* table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60">
                {cols.map(c => (
                  <th
                    key={c.label}
                    onClick={() => c.key && toggleSort(c.key)}
                    className={`px-3 py-2 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap ${c.key ? "cursor-pointer hover:text-gray-600 select-none" : ""}`}
                  >
                    <span className="flex items-center gap-0.5">
                      {c.label}
                      {c.key && <SortIcon k={c.key} />}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading && (
                <tr><td colSpan={cols.length} className="py-12 text-center">
                  <div className="w-6 h-6 rounded-full border-4 border-[#2563EB] border-t-transparent animate-spin mx-auto" />
                </td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={cols.length} className="py-10 text-center text-gray-400 text-xs">No records match</td></tr>
              )}
              {!loading && filtered.map(a => (
                <tr key={a.id} className="hover:bg-gray-50/70 transition-colors">
                  {cols.map(c => (
                    <td key={c.label} className="px-3 py-2.5 whitespace-nowrap">{c.render(a)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* pagination */}
        <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
          <span className="text-[10px] text-gray-400">
            Page {page} · showing {filtered.length} of 100/page · {tab === "all" ? stats?.total : tab === "pending" ? stats?.pending : stats ? stats.total - stats.pending : "?"} total
          </span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-6 px-2 text-[10px]" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="w-3 h-3" />
            </Button>
            <span className="text-[10px] text-gray-500 px-2">Page {page}</span>
            <Button variant="outline" size="sm" className="h-6 px-2 text-[10px]" disabled={filtered.length < 100} onClick={() => setPage(p => p + 1)}>
              <ChevronRight className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </div>

      {/* Model info footer */}
      <div className="bg-[#0A1628]/5 border border-[#0A1628]/10 rounded-xl p-3 text-[11px] text-gray-500 leading-relaxed">
        <span className="font-semibold text-gray-700">Model: </span>Gradient Boosting Classifier (scikit-learn) ·{" "}
        <span className="font-semibold text-gray-700">Features: </span>
        Credit score · Debt-to-income ratio · Missed payments (6m) · Avg monthly balance · Monthly income · Loan amount · Loan term · Digital engagement · Customer service calls · Tenure ·{" "}
        <span className="font-semibold text-gray-700">Training set: </span>1,050 historical records · 150 pending predictions
      </div>
    </div>
  );
}
