'use client';

import React, { useState} from 'react';
import { Bell, Info, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/providers/language-provider';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

// Simple native fallback for relative time since date-fns is missing
function timeAgo(dateString: string, lang: 'vi' | 'en') {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return lang === 'vi' ? 'Vừa xong' : 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return lang === 'vi' ? `${minutes} phút trước` : `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return lang === 'vi' ? `${hours} giờ trước` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return lang === 'vi' ? `${days} ngày trước` : `${days}d ago`;
}

export function NotificationPopover() {
  const { t, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  const { data: notifications = [], refetch } = useQuery<Notification[]>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.get('/notifications');
      return res.data;
    },
    refetchInterval: 60000 });

  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/mark-all-read');
      refetch();
    } catch {
      console.error('Failed to mark all as read');
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      refetch();
    } catch {
      console.error('Failed to mark as read');
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-2.5 rounded-xl hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5 text-[#1C1C1C]/60 dark:text-white/60 transition-all relative"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 w-4 h-4 bg-red-500 rounded-full border-2 border-white dark:border-black flex items-center justify-center text-[8px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <button type="button" aria-label="Đóng thông báo" className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-4 w-[360px] bg-white dark:bg-[#1C1C1C] rounded-3xl border border-[#1C1C1C]/10 dark:border-white/10 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
            <div className="p-5 border-b border-[#1C1C1C]/5 dark:border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                 <h3 className="font-bold text-sm">{t('navbar.notifications')}</h3>
                 {unreadCount > 0 && <span className="bg-brand text-brand-foreground text-[9px] px-1.5 py-0.5 rounded-full">{unreadCount}</span>}
              </div>
              <button 
                onClick={markAllAsRead}
                className="text-[10px] font-bold uppercase tracking-widest text-indigo-500 hover:text-indigo-600 transition-colors"
              >
                {language === 'vi' ? 'Đọc tất cả' : 'Read all'}
              </button>
            </div>

            <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
              {notifications.length > 0 ? (
                notifications.map((n) => (
                  <div 
                    key={n.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => markAsRead(n.id)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); markAsRead(n.id); } }}
                    className={cn(
                      "p-5 flex gap-4 hover:bg-[#1C1C1C]/2 dark:hover:bg-white/2 cursor-pointer transition-colors relative border-b last:border-none border-[#1C1C1C]/5 dark:border-white/5",
                      !n.isRead && "bg-indigo-50/30 dark:bg-indigo-950/20"
                    )}
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm bg-indigo-50 dark:bg-indigo-900/20 text-indigo-500"
                    )}>
                      <Info className="w-5 h-5" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold dark:text-white uppercase tracking-wider">{n.title}</span>
                        <span className="text-[10px] text-[#1C1C1C]/30 dark:text-white/30 flex items-center gap-1 font-medium">
                          <Clock className="w-3 h-3" />
                          {timeAgo(n.createdAt, language)}
                        </span>
                      </div>
                      <p className="text-xs text-[#1C1C1C]/60 dark:text-white/60 leading-relaxed line-clamp-2">
                        {n.message}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-20 text-center space-y-3">
                   <div className="w-16 h-16 rounded-full bg-[#1C1C1C]/5 dark:bg-white/5 mx-auto flex items-center justify-center">
                      <Bell className="w-6 h-6 text-[#1C1C1C]/20 dark:text-white/20" />
                   </div>
                   <p className="text-[10px] font-bold text-[#1C1C1C]/30 dark:text-white/30 uppercase tracking-[0.2em]">
                     {language === 'vi' ? 'Không có thông báo mới' : 'No new notifications'}
                   </p>
                </div>
              )}
            </div>

            <div className="p-4 bg-[#F7F9FB] dark:bg-white/5 border-t border-[#1C1C1C]/5 dark:border-white/5">
               <button 
                 onClick={() => setIsOpen(false)}
                 className="w-full py-2.5 rounded-xl bg-[#1C1C1C] dark:bg-white text-white dark:text-black font-bold text-[10px] uppercase tracking-widest hover:opacity-90 transition-opacity"
               >
                 {language === 'vi' ? 'Đóng' : 'Close'}
               </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
