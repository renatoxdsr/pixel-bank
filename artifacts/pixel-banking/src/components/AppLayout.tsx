import { Link, useLocation } from "wouter";
import { 
  Home, 
  Wallet, 
  PiggyBank, 
  CreditCard, 
  CalendarClock, 
  LineChart, 
  Bell, 
  User, 
  Receipt,
  LogOut,
  Brain
} from "lucide-react";
import { useGetMe, useLogout } from "@workspace/api-client-react";
import { Mascot } from "./Mascot";
import { ChatSupport } from "./ChatSupport";

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: Home },
  { name: "Accounts", href: "/accounts", icon: Wallet },
  { name: "Savings", href: "/savings", icon: PiggyBank },
  { name: "Cards", href: "/credit-cards", icon: CreditCard },
  { name: "Payments", href: "/payments", icon: CalendarClock },
  { name: "Credit Score", href: "/credit-score", icon: LineChart },
  { name: "Bills", href: "/bill-split", icon: Receipt },
  { name: "Profile", href: "/profile", icon: User },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { data: user, isLoading } = useGetMe();
  const logout = useLogout();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="w-8 h-8 rounded-full border-4 border-[#2563EB] border-t-transparent animate-spin"></div></div>;
  }

  if (!user) {
    setLocation("/login");
    return null;
  }

  const isStaff = user.role === "staff";

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        localStorage.removeItem("pbg_token");
        setLocation("/login");
      }
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-white border-r border-gray-200 sticky top-0 h-screen">
        <div className="p-6 flex items-center gap-3">
          <Mascot className="w-8 h-8 text-[#2563EB]" />
          <span className="font-bold text-lg text-[#0A1628]">Pixel Bank</span>
        </div>
        
        <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || location.startsWith(`${item.href}/`);
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${
                  isActive 
                    ? "bg-[#2563EB]/10 text-[#2563EB]" 
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? "text-[#2563EB]" : "text-gray-400"}`} />
                {item.name}
              </Link>
            );
          })}

          {/* Staff-only section */}
          {isStaff && (
            <div className="pt-3 mt-3 border-t border-gray-100">
              <p className="px-3 pb-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Staff Portal</p>
              <Link
                href="/staff/loan-predictions"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${
                  location.startsWith("/staff")
                    ? "bg-[#0A1628]/10 text-[#0A1628]"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <Brain className={`w-5 h-5 ${location.startsWith("/staff") ? "text-[#0A1628]" : "text-gray-400"}`} />
                Loan Predictions
                <span className="ml-auto text-[10px] font-semibold bg-[#0A1628] text-white rounded px-1.5 py-0.5">Staff</span>
              </Link>
            </div>
          )}
        </nav>
        
        <div className="p-4 border-t border-gray-100">
          {isStaff && (
            <div className="mb-3 flex items-center gap-2 px-3 py-2 bg-[#0A1628]/5 rounded-lg border border-[#0A1628]/10">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span className="text-xs font-medium text-[#0A1628]">Staff access</span>
            </div>
          )}
          <button 
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
          >
            <LogOut className="w-5 h-5 text-gray-400" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative pb-[70px] md:pb-0">
        <header className="md:hidden bg-white border-b border-gray-200 p-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <Mascot className="w-6 h-6 text-[#2563EB]" />
            <span className="font-bold text-[#0A1628]">Pixel Bank</span>
          </div>
          <div className="flex items-center gap-2">
            {isStaff && (
              <Link href="/staff/loan-predictions" className="p-2 text-[#0A1628]">
                <Brain className="w-5 h-5" />
              </Link>
            )}
            <Link href="/notifications" className="relative p-2 text-gray-600">
              <Bell className="w-5 h-5" />
            </Link>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-5xl mx-auto w-full">
            {children}
          </div>
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex items-center justify-around px-2 py-2 pb-safe z-30">
        {[
          { name: "Home", href: "/dashboard", icon: Home },
          { name: "Accounts", href: "/accounts", icon: Wallet },
          { name: "Cards", href: "/credit-cards", icon: CreditCard },
          { name: "More", href: "/profile", icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || location.startsWith(`${item.href}/`);
          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={`flex flex-col items-center justify-center p-2 rounded-lg min-w-[64px] ${
                isActive ? "text-[#2563EB]" : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <Icon className="w-6 h-6 mb-1" />
              <span className="text-[10px] font-medium">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Floating chat support widget */}
      <ChatSupport />
    </div>
  );
}
