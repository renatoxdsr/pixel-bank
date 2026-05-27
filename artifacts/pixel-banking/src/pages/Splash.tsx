import { Link } from "wouter";
import { Mascot } from "@/components/Mascot";
import { Button } from "@/components/ui/button";

export default function Splash() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0A1628] text-white p-6 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-[#2563EB] rounded-full blur-[120px] opacity-20"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-[#2563EB] rounded-full blur-[120px] opacity-20"></div>
      </div>

      <div className="z-10 flex flex-col items-center text-center max-w-md">
        <div className="mb-8 p-6 bg-white/5 rounded-3xl backdrop-blur-sm border border-white/10 shadow-2xl">
          <Mascot className="w-32 h-32 text-white" />
        </div>
        
        <h1 className="text-4xl font-bold tracking-tight mb-4">
          The Pixel Banking Group
        </h1>
        <p className="text-lg text-blue-100/70 mb-10">
          Clean, modern banking with personality. The bank you actually want to open.
        </p>

        <div className="w-full flex flex-col gap-4">
          <Link href="/signup" className="w-full">
            <Button size="lg" className="w-full bg-[#2563EB] hover:bg-[#2563EB]/90 text-white border-0 text-lg h-14 rounded-xl">
              Get Started
            </Button>
          </Link>
          <Link href="/login" className="w-full">
            <Button size="lg" variant="outline" className="w-full bg-transparent border-white/20 text-white hover:bg-white/10 hover:text-white text-lg h-14 rounded-xl">
              Sign In
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
