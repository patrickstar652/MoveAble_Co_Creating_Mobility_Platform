import { useState, useEffect } from 'react';

/**
 * Hook to determine responsive view mode
 * @returns {Object} { isMobile: boolean, daysToShow: number }
 */
export function useResponsiveView() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    // Initial check
    checkScreenSize();

    // Listen for window resize
    window.addEventListener('resize', checkScreenSize);

    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  return {
    isMobile,
    daysToShow: isMobile ? 1 : 7,
  };
}
