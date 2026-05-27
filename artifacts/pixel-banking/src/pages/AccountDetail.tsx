import { useParams } from "wouter";
import { useGetAccount, useListAccountTransactions, useGetStatementUrl } from "@workspace/api-client-react";
import { format } from "date-fns";
import { ArrowDownRight, ArrowUpRight, Clock, Download, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function AccountDetail() {
  const { id } = useParams<{ id: string }>();
  const accountId = parseInt(id || "0", 10);
  
  const { data: account, isLoading: isLoadingAccount } = useGetAccount(accountId, { query: { enabled: !!accountId } });
  const { data: transactions, isLoading: isLoadingTxns } = useListAccountTransactions(accountId, { query: { enabled: !!accountId } });
  const { refetch: getStatement } = useGetStatementUrl(accountId, { query: { enabled: false } });

  const handleDownloadStatement = async () => {
    const { data } = await getStatement();
    if (data?.url) {
      window.open(data.url, '_blank');
    }
  };

  if (isLoadingAccount || isLoadingTxns) {
    return <div className="animate-pulse p-4 space-y-4"><div className="h-20 bg-gray-200 rounded"></div><div className="h-64 bg-gray-200 rounded"></div></div>;
  }

  if (!account) return <div>Account not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{account.type.toUpperCase()} ACCOUNT</h1>
          <p className="text-gray-500 font-mono mt-1">{account.sortCode} &bull; {account.accountNumber}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleDownloadStatement}>
            <FileText className="w-4 h-4 mr-2" /> Statement
          </Button>
          <Button className="bg-[#2563EB] hover:bg-[#2563EB]/90">
            Send Money
          </Button>
        </div>
      </div>

      <Card className="bg-[#0A1628] text-white border-0 shadow-lg">
        <CardContent className="p-8">
          <p className="text-blue-100/70 font-medium mb-2">Available Balance</p>
          <h2 className="text-5xl font-bold">£{account.balance.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</h2>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Transactions</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-gray-100">
            {transactions?.map((txn) => (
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
            {(!transactions || transactions.length === 0) && (
              <div className="p-8 text-center text-gray-500">
                No transactions found.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
