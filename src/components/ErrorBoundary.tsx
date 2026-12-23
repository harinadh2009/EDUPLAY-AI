import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error) {
    console.error('EduPlay ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)' }}>
          <div className="surface-card max-w-md w-full p-8 text-center">
            <h1 className="font-display text-2xl font-bold mb-2">View Interrupted</h1>
            <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
              {this.state.message || 'An unexpected error occurred while rendering this module.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary px-5 py-2.5 rounded-xl text-sm"
            >
              Reload EduPlay AI
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
