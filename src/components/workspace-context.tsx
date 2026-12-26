"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type HomeWorkspaceTab = "overview" | "anatomy" | "compare" | "qa";

export interface TopbarHandlers {
  onSubmitSearch: (query: string) => void;
  onUploadFile: (file: File) => void;
}

interface WorkspaceContextValue {
  homeTab: HomeWorkspaceTab;
  setHomeTab: (tab: HomeWorkspaceTab) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isAnalyzing: boolean;
  setIsAnalyzing: (val: boolean) => void;
  registerHandlers: (handlers: TopbarHandlers | null) => void;
  triggerSearch: (query: string) => boolean;
  triggerFileUpload: (file: File) => boolean;
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
  homeTab: "overview",
  setHomeTab: () => {},
  searchQuery: "",
  setSearchQuery: () => {},
  isAnalyzing: false,
  setIsAnalyzing: () => {},
  registerHandlers: () => {},
  triggerSearch: () => false,
  triggerFileUpload: () => false,
});

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [homeTab, setHomeTab] = useState<HomeWorkspaceTab>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const handlersRef = useRef<TopbarHandlers | null>(null);

  const registerHandlers = useCallback((handlers: TopbarHandlers | null) => {
    handlersRef.current = handlers;
  }, []);

  const triggerSearch = useCallback((query: string) => {
    if (!handlersRef.current) return false;
    handlersRef.current.onSubmitSearch(query);
    return true;
  }, []);

  const triggerFileUpload = useCallback((file: File) => {
    if (!handlersRef.current) return false;
    handlersRef.current.onUploadFile(file);
    return true;
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        homeTab,
        setHomeTab,
        searchQuery,
        setSearchQuery,
        isAnalyzing,
        setIsAnalyzing,
        registerHandlers,
        triggerSearch,
        triggerFileUpload,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}
