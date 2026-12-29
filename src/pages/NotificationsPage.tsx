import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/primitives';
import { PageHeader } from '@/components/ui/states';
import { formatDateTime } from '@/lib/utils';
import type { NotificationItem, NotificationPreferences } from '@/types/database';

const DEFAULT_PREFS: NotificationPreferences = {
  crop_followups: true,
  expert_responses: true,
  weather_alerts: true,
  farm_reminders: true,
  marketplace_enquiries: true,
  booking_updates: true,
  promotional: false,
};

export function NotificationsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const qc = useQueryClient();
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    ...DEFAULT_PREFS,
    ...(profile?.notification_preferences ?? {}),
  });

  const { data: items = [] } = useQuery({
    queryKey: ['notifications-all', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      return (data ?? []) as NotificationItem[];
    },
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled.');
      await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications-all', user?.id] });
      qc.invalidateQueries({ queryKey: ['unread-notifications-count', user?.id] });
      toast.success('All notifications marked as read.');
    },
  });

  const savePrefs = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Login is temporarily disabled. Re-enable authentication later to save notification preferences.');
      const { error } = await supabase
        .from('profiles')
        .update({ notification_preferences: prefs })
        .eq('id', user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      refreshProfile();
      toast.success('Notification preferences saved.');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle="Stay updated on crop follow-ups, expert responses, weather alerts, and booking updates."
        action={
          items.some((i) => !i.is_read) ? (
            <Button size="sm" variant="outline" onClick={() => markAllRead.mutate()}>
              <CheckCheck className="h-4 w-4" /> Mark all read
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          {items.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-7 w-7" />}
              title="You are all caught up"
              description="No notifications right now. Expert replies, crop follow-up reminders, and marketplace updates will appear here."
            />
          ) : (
            items.map((n) => (
              <Card key={n.id} className={`p-4 ${n.is_read ? '' : 'border-emerald-300 bg-emerald-50/50'}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-[#0D3B26]">{n.title}</p>
                  <span className="text-[10px] text-[#4A5D52]">{formatDateTime(n.created_at)}</span>
                </div>
                <p className="mt-1 text-xs text-[#2E4235]">{n.body}</p>
              </Card>
            ))
          )}
        </div>

        <Card className="h-fit space-y-3 lg:col-span-4">
          <h3 className="text-sm font-extrabold text-[#0D3B26]">Preferences</h3>
          {([
            ['crop_followups', 'Crop follow-up reminders'],
            ['expert_responses', 'Expert responses'],
            ['weather_alerts', 'Weather alerts'],
            ['farm_reminders', 'Farm activity reminders'],
            ['marketplace_enquiries', 'Marketplace enquiries'],
            ['booking_updates', 'Equipment booking updates'],
            ['promotional', 'Promotional messages (opt-in)'],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-2 text-xs text-[#2E4235] cursor-pointer">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
                className="h-4 w-4 accent-[#15803D]"
              />
            </label>
          ))}
          <Button size="sm" className="w-full" loading={savePrefs.isPending} onClick={() => savePrefs.mutate()}>
            Save Preferences
          </Button>
        </Card>
      </div>
    </div>
  );
}
