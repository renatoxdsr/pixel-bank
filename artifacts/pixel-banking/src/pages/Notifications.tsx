import { useListNotifications, useMarkAllNotificationsRead, useMarkNotificationRead } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Bell, Info, AlertTriangle, CheckCircle, Tag, Check } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Notifications() {
  const { data: notifications, isLoading, refetch } = useListNotifications();
  const markAllRead = useMarkAllNotificationsRead();
  const markRead = useMarkNotificationRead();

  const handleMarkAllRead = () => {
    markAllRead.mutate(undefined, {
      onSuccess: () => refetch()
    });
  };

  const handleMarkRead = (id: number) => {
    markRead.mutate({ id }, {
      onSuccess: () => refetch()
    });
  };

  if (isLoading) return <div className="animate-pulse p-4 h-64 bg-gray-200 rounded"></div>;

  const getIcon = (type: string) => {
    switch(type) {
      case 'warning': return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'alert': return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'success': return <CheckCircle className="w-5 h-5 text-emerald-500" />;
      case 'promotion': return <Tag className="w-5 h-5 text-purple-500" />;
      default: return <Info className="w-5 h-5 text-[#2563EB]" />;
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
        </div>
        <Button variant="outline" onClick={handleMarkAllRead} disabled={markAllRead.isPending}>
          <Check className="w-4 h-4 mr-2" /> Mark all read
        </Button>
      </div>

      <div className="space-y-3">
        {notifications?.map((notif) => (
          <Card 
            key={notif.id} 
            className={`border-gray-200 transition-colors ${!notif.isRead ? 'bg-blue-50/50 border-blue-200 shadow-sm' : 'bg-white shadow-none'}`}
          >
            <CardContent className="p-4 flex gap-4">
              <div className={`mt-1 w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${!notif.isRead ? 'bg-white shadow-sm' : 'bg-gray-50'}`}>
                {getIcon(notif.type)}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start gap-4">
                  <h3 className={`font-semibold ${!notif.isRead ? 'text-gray-900' : 'text-gray-700'}`}>
                    {notif.title}
                  </h3>
                  <span className="text-xs text-gray-500 whitespace-nowrap">
                    {format(new Date(notif.createdAt), 'MMM d, h:mm a')}
                  </span>
                </div>
                <p className={`text-sm mt-1 leading-relaxed ${!notif.isRead ? 'text-gray-800' : 'text-gray-500'}`}>
                  {notif.message}
                </p>
                
                {!notif.isRead && (
                  <button 
                    onClick={() => handleMarkRead(notif.id)}
                    className="text-xs font-medium text-[#2563EB] mt-3 hover:underline"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {(!notifications || notifications.length === 0) && (
          <div className="p-12 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <Bell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">You're all caught up.</p>
          </div>
        )}
      </div>
    </div>
  );
}
