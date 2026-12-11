import { Component, type ErrorInfo, type ReactNode } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { Button } from "@/components/ui/Button";

function ErrorFallback({ onReset }: { onReset: () => void }) {
  const { t } = useI18n();

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-cream px-5 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
        <TriangleAlert className="h-6 w-6" />
      </span>
      <h1 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
        {t("error.boundaryTitle")}
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{t("error.boundaryBody")}</p>
      <Button
        className="mt-6"
        variant="secondary"
        icon={<RefreshCw className="h-4 w-4" />}
        onClick={onReset}
      >
        {t("common.retry")}
      </Button>
    </div>
  );
}

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[WADAAG] Unhandled UI error", error, info.componentStack);
  }

  reset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return <ErrorFallback onReset={this.reset} />;
    }
    return this.props.children;
  }
}
