'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'vi' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations = {
  vi: {
    'sidebar.system': 'Hệ thống',
    'sidebar.overview': 'Tổng quan',
    'sidebar.posts': 'Bảng tin & Thông báo',
    'sidebar.users': 'Quản lý Nhân viên',
    'sidebar.logs': 'Lịch sử hoạt động',
    'sidebar.recruitment': 'Tuyển dụng',
    'sidebar.pipeline': 'Dòng thời gian',
    'sidebar.jobs': 'Tin tuyển dụng',
    'sidebar.onboarding_hr': 'Theo dõi Onboarding',
    'sidebar.payslips_hr': 'Quản lý Lương',
    'sidebar.personal': 'Cá nhân',
    'sidebar.profile': 'Hồ sơ của tôi',
    'sidebar.leaves': 'Xin nghỉ phép',
    'sidebar.payslips': 'Phiếu lương',
    'sidebar.onboarding': 'Onboarding',
    'sidebar.my_apps': 'Việc làm của tôi',
    'navbar.search': 'Tìm nhanh...',
    'navbar.notifications': 'Thông báo',
    'navbar.settings': 'Cài đặt',
    'navbar.logout': 'Đăng xuất',
    'dashboard.welcome': 'Chào mừng trở lại!',
    'dashboard.hello': 'Xin chào',
    'dashboard.summary': 'Hôm nay bạn có 5 cuộc phỏng vấn và 12 hồ sơ mới.',
    'settings.title': 'Cài đặt Hệ thống',
    'settings.desc': 'Quản lý tài khoản và tùy chỉnh trải nghiệm của bạn',
    'settings.tab.profile': 'Hồ sơ cá nhân',
    'settings.tab.notifications': 'Thông báo',
    'settings.tab.security': 'Bảo mật',
    'settings.tab.language': 'Ngôn ngữ',
    'settings.form.fullname': 'Họ và Tên',
    'settings.form.email': 'Email liên hệ',
    'settings.form.intro': 'Giới thiệu ngắn',
    'settings.form.darkmode': 'Chế độ tối',
    'settings.form.save': 'Lưu Thay Đổi',
    'users.disable': 'Vô hiệu hóa',
    'settings.tab.admin': 'Quản trị hệ thống',
    'settings.form.notifications.email': 'Thông báo qua Email',
    'settings.form.notifications.push': 'Thông báo trên trình duyệt',
    'settings.form.security.password': 'Thay đổi mật khẩu',
    'settings.form.security.2fa': 'Xác thực hai yếu tố (2FA)',
    'settings.form.security.sessions': 'Các phiên đăng nhập gần đây',
    'settings.form.delete_account': 'Xóa tài khoản vĩnh viễn',
    'settings.form.delete_desc': 'Hành động này không thể hoàn tác. Mọi dữ liệu về hồ sơ và lịch sử làm việc của bạn sẽ bị xóa sạch khỏi hệ thống.',
  },
  en: {
    'sidebar.system': 'System',
    'sidebar.overview': 'Overview',
    'sidebar.posts': 'News & Posts',
    'sidebar.users': 'Employee Management',
    'sidebar.logs': 'Activity Logs',
    'sidebar.recruitment': 'Recruitment',
    'sidebar.pipeline': 'Timeline',
    'sidebar.jobs': 'Job Postings',
    'sidebar.onboarding_hr': 'Onboarding Tracker',
    'sidebar.payslips_hr': 'Salary Management',
    'sidebar.personal': 'Personal',
    'sidebar.profile': 'My Profile',
    'sidebar.leaves': 'Leave Requests',
    'sidebar.payslips': 'Pay Slips',
    'sidebar.onboarding': 'Onboarding',
    'sidebar.my_apps': 'My Applications',
    'navbar.search': 'Quick search...',
    'navbar.notifications': 'Notifications',
    'navbar.settings': 'Settings',
    'navbar.logout': 'Logout',
    'dashboard.welcome': 'Welcome back!',
    'dashboard.hello': 'Hello',
    'dashboard.summary': 'Today you have 5 interviews and 12 new applications.',
    'settings.title': 'System Settings',
    'settings.desc': 'Manage your account and customize your experience',
    'settings.tab.profile': 'Personal Profile',
    'settings.tab.notifications': 'Notifications',
    'settings.tab.security': 'Security',
    'settings.tab.language': 'Language',
    'settings.form.fullname': 'Full Name',
    'settings.form.email': 'Contact Email',
    'settings.form.intro': 'Short Intro',
    'settings.form.darkmode': 'Dark Mode',
    'settings.form.save': 'Save Changes',
    'users.disable': 'Disable Account',
    'settings.tab.admin': 'Admin Management',
    'settings.form.notifications.email': 'Email Notifications',
    'settings.form.notifications.push': 'Push Notifications',
    'settings.form.security.password': 'Change Password',
    'settings.form.security.2fa': 'Two-Factor Auth (2FA)',
    'settings.form.security.sessions': 'Recent Login Sessions',
    'settings.form.delete_account': 'Delete Account Permanently',
    'settings.form.delete_desc': 'This action is irreversible. All your profile data and work history will be completely removed from the system.',
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('vi');

  useEffect(() => {
    const saved = localStorage.getItem('ats_language') as Language;
    if (saved && (saved === 'vi' || saved === 'en')) {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('ats_language', lang);
  };

  const t = (key: string) => {
    return translations[language][key as keyof typeof translations['vi']] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
