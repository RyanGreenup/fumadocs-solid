"use client";
import type { Framework } from "fumadocs-core/framework";
import type { ComponentProps } from "react";

import { ReactRouterProvider } from "fumadocs-core/framework/react-router";

import { RootProvider as BaseProvider } from "@/provider/base";

export interface RootProviderProps extends ComponentProps<typeof BaseProvider> {
  /**
   * Custom framework components to override React Router defaults
   */
  components?: {
    Link?: Framework["Link"];
    Image?: Framework["Image"];
  };
}

export function RootProvider({ components, ...props }: RootProviderProps) {
  return (
    <ReactRouterProvider Link={components?.Link} Image={components?.Image}>
      <BaseProvider {...props}>{props.children}</BaseProvider>
    </ReactRouterProvider>
  );
}
