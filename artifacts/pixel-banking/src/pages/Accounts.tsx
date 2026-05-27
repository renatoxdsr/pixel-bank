import { useListAccounts } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Accounts() {
  const { data: accounts, isLoading } = useListAccounts();

  if (isLoading) {
    return <div className="animate-pulse space-y-4">
      <div className="h-8 bg-gray-200 rounded w-48 mb-6"></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-32 bg-gray-200 rounded-xl"></div>
        <div className="h-32 bg-gray-200 rounded-xl"></div>
      </div>
    </div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Your Accounts</h1>
          <p className="text-gray-500 mt-1">Manage your current, savings and ISA accounts.</p>
        </div>
        <Button className="bg-[#0A1628] hover:bg-[#0A1628]/90">Open Account</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {accounts?.map((account) => (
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
        {(!accounts || accounts.length === 0) && (
          <div className="col-span-full p-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <p className="text-gray-500">You don't have any accounts yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
