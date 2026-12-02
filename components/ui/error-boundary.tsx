"use client";

import { Component, ReactNode, ErrorInfo } from "react";
import { Button } from "./button";
import { cn } from "@/lib/format";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          className={cn(
            "rounded-lg border border-danger bg-danger-surface p-6 text-center",
            "flex flex-col items-center gap-4"
          )}
          role="alert"
        >
          <AlertTriangle aria-hidden="true" className="h-12 w-12 text-danger" />
          <div className="grid gap-1">
            <h2 className="text-lg font-semibold text-text">Algo deu errado</h2>
            <p className="text-sm text-muted max-w-md">
              Ocorreu um erro inesperado. A equipe foi notificada automaticamente.
            </p>
            {this.state.error && (
              <details className="text-left max-w-md">
                <summary className="text-xs font-semibold text-muted cursor-pointer">
                  Detalhes técnicos
                </summary>
                <pre className="mt-2 p-3 rounded-sm bg-surface text-xs text-danger overflow-auto">
                  {this.state.error.message}
                  {this.state.error.stack && `\n\n${this.state.error.stack}`}
                </pre>
              </details>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={this.handleRetry}>
              <RefreshCw aria-hidden="true" className="h-4 w-4" /> Tentar novamente
            </Button>
            <Button variant="ghost" onClick={() => window.location.reload()}>
              Recarregar página
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}