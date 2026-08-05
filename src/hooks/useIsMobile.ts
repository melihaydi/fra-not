import { useEffect, useState } from 'react';

// Below this, use the phone-style shell (bottom tab bar, no sidebar,
// full-width single-focus views). Deliberately wider than a phone: at
// 860-1150px the desktop 3-panel/2-column layouts (fixed 280px sidebar +
// fixed-width secondary panels) don't have room to breathe, so tablets in
// that range are better served by the same polished mobile shell.
const MOBILE_BREAKPOINT = 1150;

// Single source of truth for the mobile/phone layout breakpoint, used by
// App/Sidebar/BottomTabBar/NotesView so they all switch in lockstep.
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= MOBILE_BREAKPOINT
  );

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`);
    const handleChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  return isMobile;
}
