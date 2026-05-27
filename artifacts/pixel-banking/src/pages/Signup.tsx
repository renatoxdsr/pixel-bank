import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSignup } from "@workspace/api-client-react";
import { Mascot } from "@/components/Mascot";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";

const signupSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email required"),
  address: z.string().min(5, "Full address required"),
  nationality: z.string().min(2, "Nationality required"),
  salary: z.coerce.number().min(0, "Positive number required"),
  password: z.string().min(6, "Password too short"),
});

type SignupForm = z.infer<typeof signupSchema>;

export default function Signup() {
  const [step, setStep] = useState(1);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const signupMutation = useSignup();

  const { register, handleSubmit, formState: { errors }, trigger } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
  });

  const nextStep = async (fieldsToValidate: (keyof SignupForm)[]) => {
    const isStepValid = await trigger(fieldsToValidate);
    if (isStepValid) setStep(step + 1);
  };

  const onSubmit = (data: SignupForm) => {
    signupMutation.mutate({ data }, {
      onSuccess: (response) => {
        localStorage.setItem("pbg_token", response.token);
        toast({ title: "Welcome to Pixel!", description: "Your account has been created." });
        setLocation("/dashboard");
      },
      onError: (error) => {
        toast({ variant: "destructive", title: "Signup failed", description: error.message });
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
        <div className="p-6 bg-[#0A1628] text-white flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#2563EB] rounded-full blur-[60px] opacity-40"></div>
          <div className="z-10">
            <h1 className="text-xl font-bold tracking-tight">Open your account</h1>
            <p className="text-blue-100/70 text-sm mt-1">Step {step} of 3</p>
          </div>
          <Mascot className="w-12 h-12 text-white z-10" />
        </div>
        
        <div className="p-8">
          <form onSubmit={handleSubmit(onSubmit)}>
            {step === 1 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input id="firstName" {...register("firstName")} className={errors.firstName ? "border-red-500" : ""} />
                    {errors.firstName && <p className="text-xs text-red-500">{errors.firstName.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input id="lastName" {...register("lastName")} className={errors.lastName ? "border-red-500" : ""} />
                    {errors.lastName && <p className="text-xs text-red-500">{errors.lastName.message}</p>}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input id="email" type="email" {...register("email")} className={errors.email ? "border-red-500" : ""} />
                  {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
                </div>

                <Button type="button" onClick={() => nextStep(["firstName", "lastName", "email"])} className="w-full bg-[#2563EB] hover:bg-[#2563EB]/90 mt-4">
                  Continue
                </Button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="space-y-2">
                  <Label htmlFor="address">Full Address</Label>
                  <Input id="address" {...register("address")} className={errors.address ? "border-red-500" : ""} />
                  {errors.address && <p className="text-xs text-red-500">{errors.address.message}</p>}
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nationality">Nationality</Label>
                    <Input id="nationality" {...register("nationality")} className={errors.nationality ? "border-red-500" : ""} />
                    {errors.nationality && <p className="text-xs text-red-500">{errors.nationality.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="salary">Annual Salary (£)</Label>
                    <Input id="salary" type="number" {...register("salary")} className={errors.salary ? "border-red-500" : ""} />
                    {errors.salary && <p className="text-xs text-red-500">{errors.salary.message}</p>}
                  </div>
                </div>

                <div className="flex gap-4 mt-4">
                  <Button type="button" variant="outline" onClick={() => setStep(1)} className="w-full">Back</Button>
                  <Button type="button" onClick={() => nextStep(["address", "nationality", "salary"])} className="w-full bg-[#2563EB] hover:bg-[#2563EB]/90">
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <Card className="bg-blue-50 border-blue-100 mb-6 shadow-none">
                  <CardContent className="p-4 text-sm text-blue-900">
                    Almost there! Secure your account with a password.
                  </CardContent>
                </Card>

                <div className="space-y-2">
                  <Label htmlFor="password">Create Password</Label>
                  <Input id="password" type="password" {...register("password")} className={errors.password ? "border-red-500" : ""} />
                  {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
                </div>

                <div className="flex gap-4 mt-6">
                  <Button type="button" variant="outline" onClick={() => setStep(2)} className="w-full">Back</Button>
                  <Button type="submit" disabled={signupMutation.isPending} className="w-full bg-[#2563EB] hover:bg-[#2563EB]/90">
                    {signupMutation.isPending ? "Creating..." : "Complete Setup"}
                  </Button>
                </div>
              </div>
            )}
          </form>

          <div className="mt-8 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[#2563EB] hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
