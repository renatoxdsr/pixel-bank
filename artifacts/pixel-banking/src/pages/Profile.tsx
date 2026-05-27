import { useGetMe, useGetProofOfAddress } from "@workspace/api-client-react";
import { User as UserIcon, FileText, Share2, Settings } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Profile() {
  const { data: user, isLoading } = useGetMe();
  const { refetch: getProof } = useGetProofOfAddress({ query: { enabled: false } });

  if (isLoading) return <div className="animate-pulse p-4 h-64 bg-gray-200 rounded"></div>;
  if (!user) return null;

  const handleGetProof = async () => {
    const { data } = await getProof();
    if (data?.url) {
      window.open(data.url, '_blank');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900">Your Profile</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1 border-gray-200 shadow-sm text-center flex flex-col items-center p-6 h-fit">
          <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-4 overflow-hidden border-4 border-white shadow-md">
            {user.profilePhoto ? (
              <img src={user.profilePhoto} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <UserIcon className="w-12 h-12" />
            )}
          </div>
          <h2 className="text-xl font-bold text-gray-900">{user.firstName} {user.lastName}</h2>
          <p className="text-sm text-gray-500 mb-4">{user.email}</p>
          <p className="text-xs text-gray-400 mb-6">
            Customer since {new Date(user.createdAt).getFullYear()}
          </p>
          <Button variant="outline" className="w-full">
            <Settings className="w-4 h-4 mr-2" /> Edit Profile
          </Button>
        </Card>

        <div className="md:col-span-2 space-y-6">
          <Card className="border-gray-200 shadow-sm">
            <CardHeader>
              <CardTitle>Personal Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4 pb-4 border-b border-gray-100">
                <div className="text-sm text-gray-500 font-medium">Full Name</div>
                <div className="col-span-2 text-sm text-gray-900">{user.firstName} {user.lastName}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 pb-4 border-b border-gray-100">
                <div className="text-sm text-gray-500 font-medium">Email</div>
                <div className="col-span-2 text-sm text-gray-900">{user.email}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 pb-4 border-b border-gray-100">
                <div className="text-sm text-gray-500 font-medium">Phone</div>
                <div className="col-span-2 text-sm text-gray-900">{user.phone || 'Not provided'}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 pb-4 border-b border-gray-100">
                <div className="text-sm text-gray-500 font-medium">Address</div>
                <div className="col-span-2 text-sm text-gray-900">{user.address}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 pb-4">
                <div className="text-sm text-gray-500 font-medium">Nationality</div>
                <div className="col-span-2 text-sm text-gray-900">{user.nationality}</div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="border-gray-200 shadow-sm bg-blue-50/50">
              <CardContent className="p-6">
                <FileText className="w-8 h-8 text-[#2563EB] mb-4" />
                <h3 className="font-bold text-gray-900 mb-1">Proof of Address</h3>
                <p className="text-sm text-gray-600 mb-4">Need a document confirming your address? Generate a verified PDF.</p>
                <Button onClick={handleGetProof} className="bg-[#2563EB] hover:bg-[#2563EB]/90">
                  Generate PDF
                </Button>
              </CardContent>
            </Card>

            <Card className="border-gray-200 shadow-sm bg-emerald-50/50">
              <CardContent className="p-6">
                <Share2 className="w-8 h-8 text-emerald-600 mb-4" />
                <h3 className="font-bold text-gray-900 mb-1">Invite Friends</h3>
                <p className="text-sm text-gray-600 mb-4">Share your link and earn £50 each when they open an account.</p>
                <div className="flex items-center gap-2 bg-white p-2 rounded border border-gray-200">
                  <code className="text-sm flex-1 truncate">{user.referralCode || 'N/A'}</code>
                  <Button size="sm" variant="secondary">Copy</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
