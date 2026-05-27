import { useListBillRequests } from "@workspace/api-client-react";
import { Plus, Users, Receipt } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function BillSplit() {
  const { data: bills, isLoading } = useListBillRequests();

  if (isLoading) return <div className="animate-pulse p-4 h-64 bg-gray-200 rounded"></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Bill Split</h1>
          <p className="text-gray-500 mt-1">Split expenses with friends easily.</p>
        </div>
        <Button className="bg-[#2563EB] hover:bg-[#2563EB]/90">
          <Plus className="w-4 h-4 mr-2" /> Split a Bill
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bills?.map((bill) => (
          <Card key={bill.id} className="border-gray-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-50 text-[#2563EB] rounded-full flex items-center justify-center">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{bill.title}</h3>
                    <p className="text-xs text-gray-500">{new Date(bill.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <span className={`text-xs font-semibold px-2 py-1 rounded uppercase tracking-wider ${
                  bill.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                }`}>
                  {bill.status}
                </span>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg flex justify-between items-center mb-4">
                <div>
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">Total Amount</p>
                  <p className="text-xl font-bold text-gray-900">£{bill.totalAmount.toLocaleString(undefined, {minimumFractionDigits:2})}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">Per Person</p>
                  <p className="text-xl font-bold text-[#2563EB]">£{bill.amountPerPerson?.toLocaleString(undefined, {minimumFractionDigits:2})}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Users className="w-4 h-4" />
                <span>Split with {bill.splitWith.length} people: {bill.splitWith.join(', ')}</span>
              </div>
            </CardContent>
          </Card>
        ))}

        {(!bills || bills.length === 0) && (
          <div className="col-span-full p-12 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No bill split requests.</p>
          </div>
        )}
      </div>
    </div>
  );
}
