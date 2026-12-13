import { createContext, useContext, useState, type ReactNode } from "react";

type PrivacyContextType = {
  hideMio: boolean;
  toggleHideMio: () => void;
};

const PrivacyContext = createContext<PrivacyContextType | undefined>(undefined);

export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [hideMio, setHideMio] = useState(false);
  
  return (
    <PrivacyContext.Provider value={{ hideMio, toggleHideMio: () => setHideMio(v => !v) }}>
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  const context = useContext(PrivacyContext);
  if (!context) throw new Error("usePrivacy must be used within PrivacyProvider");
  return context;
}