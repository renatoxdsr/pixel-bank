import { Redirect } from "expo-router";
import { useAuth } from "@/context/auth";
import { LoadingScreen } from "@/components/LoadingScreen";

export default function Index() {
  const { token, isLoading } = useAuth();
  if (isLoading) return <LoadingScreen />;
  return <Redirect href={token ? "/(tabs)" : "/login"} />;
}
