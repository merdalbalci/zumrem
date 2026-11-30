"use client";

import { createContext, useContext } from "react";

type Viewer = { id: string; isAdmin: boolean } | null;
const ViewerContext = createContext<Viewer>(null);

export function ViewerProvider({ viewer, children }: { viewer: Viewer; children: React.ReactNode }) {
  return <ViewerContext.Provider value={viewer}>{children}</ViewerContext.Provider>;
}

export const useViewer = () => useContext(ViewerContext);
