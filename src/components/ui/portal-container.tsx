import * as React from 'react';

/**
 * Lets a themed surface (for example the public survey shell) tell popovers and
 * selects where to portal, so floating menus inherit that surface's typography
 * instead of falling back to the document body font.
 */
const PortalContainerContext = React.createContext<HTMLElement | null>(null);

export const PortalContainerProvider = PortalContainerContext.Provider;

export const usePortalContainer = (): HTMLElement | undefined =>
  React.useContext(PortalContainerContext) ?? undefined;
