import { useGetCreditScore } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ShieldCheck, Info } from "lucide-react";

export default function CreditScore() {
  const { data: report, isLoading } = useGetCreditScore();

  if (isLoading) return <div className="animate-pulse p-4 h-64 bg-gray-200 rounded"></div>;
  if (!report) return null;

  // Experian gauge logic (0-999)
  const scorePercentage = Math.min(100, Math.max(0, (report.score / 999) * 100));
  
  const getBandColor = (band: string) => {
    switch (band) {
      case 'excellent': return 'text-emerald-500 bg-emerald-50';
      case 'good': return 'text-blue-500 bg-blue-50';
      case 'fair': return 'text-amber-500 bg-amber-50';
      default: return 'text-red-500 bg-red-50';
    }
  };

  const getGaugeColor = (band: string) => {
    switch (band) {
      case 'excellent': return '#10b981';
      case 'good': return '#3b82f6';
      case 'fair': return '#f59e0b';
      default: return '#ef4444';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Credit Score</h1>
        <p className="text-gray-500 mt-1">Your Experian credit report.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1 border-gray-200 shadow-sm flex flex-col items-center justify-center p-8">
          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full transform -rotate-90">
              <circle cx="50" cy="50" r="40" stroke="#f3f4f6" strokeWidth="8" fill="none" />
              <circle 
                cx="50" cy="50" r="40" 
                stroke={getGaugeColor(report.band)} 
                strokeWidth="8" fill="none" 
                strokeDasharray={`${(scorePercentage / 100) * 251.2} 251.2`} 
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <div className="text-center z-10">
              <span className="text-5xl font-bold text-gray-900">{report.score}</span>
              <p className="text-sm text-gray-500 mt-1">out of 999</p>
            </div>
          </div>
          
          <div className={`mt-6 px-4 py-1.5 rounded-full font-bold uppercase tracking-wider text-sm ${getBandColor(report.band)}`}>
            {report.band.replace('_', ' ')}
          </div>
          <p className="text-xs text-gray-400 mt-4 text-center">
            Updated {new Date(report.lastUpdated).toLocaleDateString()}
          </p>
        </Card>

        <Card className="lg:col-span-2 border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#2563EB]" /> Factor Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {report.factors.map((factor) => (
              <div key={factor.factor} className="space-y-2">
                <div className="flex justify-between items-end">
                  <div>
                    <h4 className="font-semibold text-gray-900 capitalize">{factor.factor.replace(/_/g, ' ')}</h4>
                    <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                      <Info className="w-3 h-3" /> {factor.tip}
                    </p>
                  </div>
                  <span className={`text-sm font-bold px-2 py-0.5 rounded ${
                    factor.status === 'good' ? 'bg-emerald-100 text-emerald-700' :
                    factor.status === 'fair' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {factor.status.toUpperCase()}
                  </span>
                </div>
                <Progress 
                  value={(factor.score / factor.maxScore) * 100} 
                  className="h-1.5" 
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
