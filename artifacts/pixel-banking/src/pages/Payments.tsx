import { useListPaymentReminders } from "@workspace/api-client-react";
import { format } from "date-fns";
import { CalendarClock, Plus, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Payments() {
  const { data: reminders, isLoading } = useListPaymentReminders();

  if (isLoading) return <div className="animate-pulse p-4 h-64 bg-gray-200 rounded"></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
          <p className="text-gray-500 mt-1">Upcoming reminders and auto-payments.</p>
        </div>
        <Button className="bg-[#2563EB] hover:bg-[#2563EB]/90">
          <Plus className="w-4 h-4 mr-2" /> New Reminder
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {reminders?.map((reminder) => (
          <Card key={reminder.id} className="border-gray-200 shadow-sm hover:border-[#2563EB] transition-colors">
            <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-[#2563EB]">
                  {reminder.isAutoPayment ? <RefreshCw className="w-6 h-6" /> : <CalendarClock className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">{reminder.name}</h3>
                  <div className="flex items-center text-sm text-gray-500 mt-1">
                    <span className="capitalize">{reminder.frequency}</span>
                    <span className="mx-2">&bull;</span>
                    <span>Due {format(new Date(reminder.dueDate), 'MMM d, yyyy')}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between w-full sm:w-auto gap-6">
                <div className="text-right">
                  <p className="text-2xl font-bold text-gray-900">£{reminder.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</p>
                  <p className="text-xs text-gray-500">{reminder.status.toUpperCase()}</p>
                </div>
                <Button variant="outline">Edit</Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {(!reminders || reminders.length === 0) && (
          <div className="p-12 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <p className="text-gray-500">No upcoming payments or reminders.</p>
          </div>
        )}
      </div>
    </div>
  );
}
