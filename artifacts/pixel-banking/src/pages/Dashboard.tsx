import { useGetDashboardSummary, useGetMe } from "@workspace/api-client-react";
import { format } from "date-fns";
import { ArrowDownRight, ArrowUpRight, Clock, Plus, Send, Wallet } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default function Dashboard() {
  const { data: user } = useGetMe();
  const { data: summary, isLoading } = useGetDashboardSummary();

  if (isLoading) {
    return <div className="animate-pulse space-y-8">
      <div className="h-24 bg-gray-200 rounded-xl w-full max-w-md"></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-32 bg-gray-200 rounded-xl"></div>
        <div className="h-32 bg-gray-200 rounded-xl"></div>
        <div className="h-32 bg-gray-200 rounded-xl"></div>
      </div>
    </div>;
  }

  if (!summary) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Hello, {user?.firstName}</h1>
          <p className="text-gray-500 mt-1">Here's your financial overview for today.</p>
        </div>
        <div className="flex gap-2">
          <Button className="bg-[#0A1628] hover:bg-[#0A1628]/90 text-white rounded-lg">
            <Plus className="w-4 h-4 mr-2" /> Add Money
          </Button>
          <Button className="bg-[#2563EB] hover:bg-[#2563EB]/90 text-white rounded-lg">
            <Send className="w-4 h-4 mr-2" /> Send
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-[#0A1628] text-white border-0 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-[40px] pointer-events-none"></div>
          <CardHeader className="pb-2">
            <CardDescription className="text-blue-100/70 font-medium">Total Balance</CardDescription>
            <CardTitle className="text-4xl font-bold">
              £{summary.totalBalance.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm">
              <span className="flex items-center text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full font-medium">
                <ArrowUpRight className="w-3 h-3 mr-1" /> +2.4%
              </span>
              <span className="text-blue-100/50">vs last month</span>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-gray-200">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-gray-500">Monthly Income</CardDescription>
              <CardTitle className="text-2xl font-bold text-gray-900">
                £{summary.monthlyIncome.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </CardTitle>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <ArrowDownRight className="w-5 h-5" />
            </div>
          </CardHeader>
        </Card>

        <Card className="shadow-sm border-gray-200">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-gray-500">Monthly Spending</CardDescription>
              <CardTitle className="text-2xl font-bold text-gray-900">
                £{summary.monthlySpending.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </CardTitle>
            </div>
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </CardHeader>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold text-gray-900">Your Accounts</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summary.accounts.map((account) => (
              <Link key={account.id} href={`/accounts/${account.id}`}>
                <Card className="hover:border-[#2563EB] hover:shadow-md transition-all cursor-pointer h-full border-gray-200 shadow-sm group">
                  <CardContent className="p-5 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-[#0A1628] group-hover:bg-[#2563EB]/10 group-hover:text-[#2563EB] transition-colors">
                        <Wallet className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full uppercase tracking-wider">
                        {account.type}
                      </span>
                    </div>
                    <div className="mt-auto">
                      <p className="text-sm text-gray-500 font-medium font-mono mb-1">
                        {account.sortCode} &bull; {account.accountNumber}
                      </p>
                      <h3 className="text-2xl font-bold text-gray-900">
                        £{account.balance.toLocaleString('en-GB', { minimumFractionDigits: 2 })}
                      </h3>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          <div className="flex items-center justify-between mt-8 mb-4">
            <h2 className="text-xl font-bold text-gray-900">Recent Transactions</h2>
            <Link href="/accounts" className="text-sm font-medium text-[#2563EB] hover:underline">View all</Link>
          </div>
          
          <Card className="shadow-sm border-gray-200 overflow-hidden">
            <div className="divide-y divide-gray-100">
              {summary.recentTransactions?.slice(0, 5).map((txn) => (
                <div key={txn.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      txn.type === 'credit' ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {txn.type === 'credit' ? <ArrowDownRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{txn.description}</p>
                      <div className="flex items-center text-xs text-gray-500 mt-0.5">
                        <span>{format(new Date(txn.createdAt), 'MMM d, yyyy')}</span>
                        {txn.status === 'pending' && (
                          <>
                            <span className="mx-2">&bull;</span>
                            <span className="flex items-center text-amber-600 font-medium">
                              <Clock className="w-3 h-3 mr-1" /> Pending
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className={`font-semibold text-right ${txn.type === 'credit' ? 'text-emerald-600' : 'text-gray-900'}`}>
                    {txn.type === 'credit' ? '+' : '-'}£{txn.amount.toLocaleString('en-GB', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              ))}
              {(!summary.recentTransactions || summary.recentTransactions.length === 0) && (
                <div className="p-8 text-center text-gray-500">
                  No recent transactions found.
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-bold text-gray-900">Insights</h2>
          
          <Card className="shadow-sm border-gray-200">
            <CardHeader>
              <CardTitle className="text-lg">Savings Goal</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-2 flex justify-between text-sm font-medium">
                <span className="text-gray-600">Progress</span>
                <span className="text-[#2563EB]">{summary.savingsGoalProgress || 0}%</span>
              </div>
              <Progress value={summary.savingsGoalProgress || 0} className="h-2" />
              <p className="text-xs text-gray-500 mt-4 leading-relaxed">
                You're on track to hit your savings goal this month. Keep it up!
              </p>
              <Link href="/savings">
                <Button variant="outline" className="w-full mt-4 border-gray-200">Manage Goals</Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-[#0A1628] to-[#1a2b45] text-white border-0 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#2563EB]/20 rounded-full blur-[30px] group-hover:bg-[#2563EB]/40 transition-colors pointer-events-none"></div>
            <CardContent className="p-6">
              <h3 className="font-bold text-lg mb-2">Invite friends, get £50</h3>
              <p className="text-sm text-blue-100/80 mb-4">Share your referral link with friends and you both get £50 when they join.</p>
              <Link href="/profile">
                <Button className="w-full bg-[#2563EB] hover:bg-[#2563EB]/90 text-white border-0 shadow-md">
                  View Referral Code
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
