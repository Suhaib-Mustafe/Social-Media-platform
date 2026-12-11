import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { CreatePostModal } from "./CreatePostModal";

interface CreatePostOptions {
  communityId?: string;
}

interface CreatePostContextValue {
  open: (options?: CreatePostOptions) => void;
  close: () => void;
}

const CreatePostContext = createContext<CreatePostContextValue | null>(null);

export function CreatePostProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; communityId?: string }>({ open: false });

  const open = useCallback((options?: CreatePostOptions) => {
    setState({ open: true, communityId: options?.communityId });
  }, []);
  const close = useCallback(() => setState((current) => ({ ...current, open: false })), []);

  const value = useMemo(() => ({ open, close }), [open, close]);

  return (
    <CreatePostContext.Provider value={value}>
      {children}
      <CreatePostModal
        open={state.open}
        onClose={close}
        defaultCommunityId={state.communityId}
      />
    </CreatePostContext.Provider>
  );
}

export function useCreatePost() {
  const context = useContext(CreatePostContext);
  if (!context) throw new Error("useCreatePost must be used inside CreatePostProvider");
  return context;
}
