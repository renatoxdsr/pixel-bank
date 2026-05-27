import { useListCreditCards } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard as CardIcon, Plus, Settings } from "lucide-react";

export default function CreditCards() {
  const { data: cards, isLoading } = useListCreditCards();

  if (isLoading) return <div className="animate-pulse p-4 h-64 bg-gray-200 rounded"></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Credit Cards</h1>
          <p className="text-gray-500 mt-1">Manage your credit cards and limits.</p>
        </div>
        <Button className="bg-[#0A1628] hover:bg-[#0A1628]/90">
          <Plus className="w-4 h-4 mr-2" /> Request Card
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {cards?.map((card) => (
          <div key={card.id} className="space-y-4">
            {/* The Card Visual */}
            <div className="relative h-56 rounded-2xl bg-gradient-to-br from-[#0A1628] to-[#1e3a8a] text-white p-6 shadow-xl overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 right-0 w-64 h-64 bg-[#2563EB] rounded-full blur-[80px] opacity-30 pointer-events-none"></div>
              
              <div className="flex justify-between items-start z-10">
                <span className="font-bold text-xl tracking-wider opacity-90">PIXEL</span>
                <div className="px-2 py-1 bg-white/20 backdrop-blur-md rounded text-xs font-medium uppercase">
                  {card.cardType}
                </div>
              </div>
              
              <div className="z-10">
                <div className="w-12 h-8 bg-yellow-400/80 rounded mb-4 opacity-80"></div>
                <div className="font-mono text-xl tracking-[0.2em] mb-2 text-white/90">
                  **** **** **** {card.cardNumber.slice(-4)}
                </div>
                <div className="flex justify-between items-end text-sm text-white/70">
                  <div className="uppercase tracking-widest">{card.cardHolder}</div>
                  <div className="font-mono">{card.expiryMonth.toString().padStart(2, '0')}/{card.expiryYear.toString().slice(-2)}</div>
                </div>
              </div>
            </div>

            <Card className="border-gray-200 shadow-sm">
              <CardContent className="p-6">
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Current Balance</p>
                    <p className="text-2xl font-bold text-gray-900">£{card.currentBalance.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Available Credit</p>
                    <p className="text-2xl font-bold text-emerald-600">£{card.availableCredit.toLocaleString()}</p>
                  </div>
                </div>
                
                <div className="pt-4 border-t border-gray-100 flex justify-between items-center">
                  <span className="text-sm text-gray-600">Limit: £{card.creditLimit.toLocaleString()}</span>
                  <Button variant="outline" size="sm">
                    <Settings className="w-4 h-4 mr-2" /> Manage Limit
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        ))}

        {(!cards || cards.length === 0) && (
          <div className="col-span-full p-12 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <CardIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">You don't have any credit cards.</p>
            <Button className="mt-4 bg-[#2563EB]">See card offers</Button>
          </div>
        )}
      </div>
    </div>
  );
}
