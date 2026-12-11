import { useEffect } from "react";

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    const base = "WADAAG — Share what matters";
    document.title = title ? `${title} · WADAAG` : base;
  }, [title]);
}
