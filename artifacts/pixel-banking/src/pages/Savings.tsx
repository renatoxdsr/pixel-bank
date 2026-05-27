import { useListSavingsGoals } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function Savings() {
  const { data: goals, isLoading } = useListSavingsGoals();

  if (isLoading) return <div className="animate-pulse p-4 h-64 bg-gray-200 rounded"></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Savings Goals</h1>
          <p className="text-gray-500 mt-1">Track your progress towards what matters.</p>
        </div>
        <Button className="bg-[#2563EB] hover:bg-[#2563EB]/90">
          <Plus className="w-4 h-4 mr-2" /> New Goal
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {goals?.map((goal) => {
          const progress = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
          return (
            <Card key={goal.id} className="border-gray-200 shadow-sm">
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 rounded-full bg-[#2563EB]/10 flex items-center justify-center text-xl">
                    {goal.emoji || "🎯"}
                  </div>
                  <span className="text-xs font-semibold bg-gray-100 text-gray-600 px-2 py-1 rounded">
                    {goal.status.toUpperCase()}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-1">{goal.name}</h3>
                <p className="text-gray-500 text-sm mb-6">
                  £{goal.currentAmount.toLocaleString()} of £{goal.targetAmount.toLocaleString()}
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-[#2563EB]">{progress}%</span>
                    <span className="text-gray-500">{goal.deadline ? new Date(goal.deadline).toLocaleDateString() : 'No deadline'}</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
              </CardContent>
            </Card>
          );
        })}
        {(!goals || goals.length === 0) && (
          <div className="col-span-full p-12 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <p className="text-gray-500">You don't have any savings goals yet.</p>
            <Button variant="outline" className="mt-4">Create your first goal</Button>
          </div>
        )}
      </div>
    </div>
  );
}
