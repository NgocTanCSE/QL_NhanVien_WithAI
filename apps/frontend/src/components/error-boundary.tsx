'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[400px] flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-xl font-bold text-[#1C1C1C] mb-2">Đã xảy ra lỗi</h2>
            <p className="text-sm text-[#1C1C1C]/40 mb-6">
              {this.state.error?.message || 'Một lỗi không mong muốn đã xảy ra. Vui lòng thử lại.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <Button
                onClick={this.handleReset}
                variant="outline"
                className="rounded-xl h-10 px-6 font-bold text-xs uppercase tracking-widest"
              >
                <RefreshCw className="w-4 h-4 mr-2" /> Thử lại
              </Button>
              <Button
                onClick={this.handleReload}
                className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl h-10 px-6 font-bold text-xs uppercase tracking-widest"
              >
                Tải lại trang
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
