import { useEffect, useState } from 'react';

export function useMediaBreakpoints() {
  const [state, setState] = useState(() => ({
    isTabletOrDesktop: typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
    isDesktop: typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  }));

  useEffect(() => {
    const update = () => {
      setState({
        isTabletOrDesktop: window.innerWidth >= 768,
        isDesktop: window.innerWidth >= 1024,
      });
    };
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
    };
  }, []);

  return state;
}
