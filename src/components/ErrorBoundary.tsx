import { Component, type ErrorInfo, type ReactNode } from 'react';
import { logError } from '@/lib/error-log';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
  area?: 'app' | 'cart' | 'admin' | 'upload';
}

interface State {
  hasError: boolean;
  message?: string;
}

/** Attrape les plantages de rendu et les journalise (alerte régression). */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logError(this.props.area ?? 'app', error, {
      severity: 'critical',
      details: { componentStack: info.componentStack?.slice(0, 1500) },
    });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-xl font-bold text-foreground">Oups, une erreur est survenue</h1>
        <p className="text-sm text-muted-foreground">
          L'incident a été enregistré. Recharge la page pour continuer.
        </p>
        <Button onClick={() => window.location.reload()} className="h-12 rounded-xl">
          Recharger
        </Button>
      </div>
    );
  }
}
