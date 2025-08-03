/**
 * Responsive Design Hook
 * 
 * Custom hook for handling responsive design and mobile detection.
 * Provides breakpoint detection, device type identification, and responsive utilities.
 */

import { useState, useEffect, useCallback } from 'react';

interface BreakpointConfig {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
}

interface ResponsiveState {
  width: number;
  height: number;
  breakpoint: keyof BreakpointConfig;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isLandscape: boolean;
  isPortrait: boolean;
  devicePixelRatio: number;
  isTouchDevice: boolean;
}

interface UseResponsiveOptions {
  breakpoints?: Partial<BreakpointConfig>;
  debounceMs?: number;
}

const DEFAULT_BREAKPOINTS: BreakpointConfig = {
  xs: 480,
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
  xxl: 1600
};

export const useResponsive = (options: UseResponsiveOptions = {}) => {
  const {
    breakpoints = DEFAULT_BREAKPOINTS,
    debounceMs = 150
  } = options;

  const mergedBreakpoints = { ...DEFAULT_BREAKPOINTS, ...breakpoints };

  // Get current breakpoint based on width
  const getCurrentBreakpoint = useCallback((width: number): keyof BreakpointConfig => {
    if (width < mergedBreakpoints.xs) return 'xs';
    if (width < mergedBreakpoints.sm) return 'xs';
    if (width < mergedBreakpoints.md) return 'sm';
    if (width < mergedBreakpoints.lg) return 'md';
    if (width < mergedBreakpoints.xl) return 'lg';
    if (width < mergedBreakpoints.xxl) return 'xl';
    return 'xxl';
  }, [mergedBreakpoints]);

  // Detect if device supports touch
  const isTouchDevice = useCallback(() => {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }, []);

  // Get initial state
  const getInitialState = useCallback((): ResponsiveState => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const breakpoint = getCurrentBreakpoint(width);
    
    return {
      width,
      height,
      breakpoint,
      isMobile: width < mergedBreakpoints.md,
      isTablet: width >= mergedBreakpoints.md && width < mergedBreakpoints.lg,
      isDesktop: width >= mergedBreakpoints.lg,
      isLandscape: width > height,
      isPortrait: width <= height,
      devicePixelRatio: window.devicePixelRatio || 1,
      isTouchDevice: isTouchDevice()
    };
  }, [getCurrentBreakpoint, mergedBreakpoints, isTouchDevice]);

  const [state, setState] = useState<ResponsiveState>(getInitialState);

  // Debounced resize handler
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const handleResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setState(getInitialState());
      }, debounceMs);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      clearTimeout(timeoutId);
    };
  }, [getInitialState, debounceMs]);

  // Utility functions
  const isBreakpoint = useCallback((bp: keyof BreakpointConfig) => {
    return state.breakpoint === bp;
  }, [state.breakpoint]);

  const isBreakpointUp = useCallback((bp: keyof BreakpointConfig) => {
    const breakpointOrder: (keyof BreakpointConfig)[] = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
    const currentIndex = breakpointOrder.indexOf(state.breakpoint);
    const targetIndex = breakpointOrder.indexOf(bp);
    return currentIndex >= targetIndex;
  }, [state.breakpoint]);

  const isBreakpointDown = useCallback((bp: keyof BreakpointConfig) => {
    const breakpointOrder: (keyof BreakpointConfig)[] = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
    const currentIndex = breakpointOrder.indexOf(state.breakpoint);
    const targetIndex = breakpointOrder.indexOf(bp);
    return currentIndex <= targetIndex;
  }, [state.breakpoint]);

  const getResponsiveValue = useCallback(<T,>(values: Partial<Record<keyof BreakpointConfig, T>>): T | undefined => {
    const breakpointOrder: (keyof BreakpointConfig)[] = ['xxl', 'xl', 'lg', 'md', 'sm', 'xs'];
    const currentIndex = breakpointOrder.indexOf(state.breakpoint);
    
    // Find the first available value at or below current breakpoint
    for (let i = currentIndex; i < breakpointOrder.length; i++) {
      const bp = breakpointOrder[i];
      if (values[bp] !== undefined) {
        return values[bp];
      }
    }
    
    return undefined;
  }, [state.breakpoint]);

  return {
    ...state,
    breakpoints: mergedBreakpoints,
    isBreakpoint,
    isBreakpointUp,
    isBreakpointDown,
    getResponsiveValue
  };
};

// Hook for media queries
export const useMediaQuery = (query: string) => {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia(query);
    setMatches(mediaQuery.matches);

    const handler = (event: MediaQueryListEvent) => {
      setMatches(event.matches);
    };

    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [query]);

  return matches;
};

// Hook for viewport dimensions
export const useViewport = () => {
  const [viewport, setViewport] = useState({
    width: window.innerWidth,
    height: window.innerHeight
  });

  useEffect(() => {
    const handleResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return viewport;
};

// Hook for device orientation
export const useOrientation = () => {
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(() => {
    return window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
  });

  useEffect(() => {
    const handleOrientationChange = () => {
      setOrientation(window.innerWidth > window.innerHeight ? 'landscape' : 'portrait');
    };

    window.addEventListener('resize', handleOrientationChange);
    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      window.removeEventListener('resize', handleOrientationChange);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  return orientation;
};