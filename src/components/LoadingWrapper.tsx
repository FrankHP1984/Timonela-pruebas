import { useEffect, useState } from 'react';

interface LoadingWrapperProps {
  children: React.ReactNode;
}

export const LoadingWrapper = ({ children }: LoadingWrapperProps) => {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const handleFontsLoaded = () => {
      setIsLoaded(true);
      
      // Remove loading spinner and show content
      const root = document.getElementById('root');
      const spinner = document.getElementById('loading-spinner');
      
      if (root) {
        root.classList.remove('loading-hidden');
        root.classList.add('fonts-loaded');
      }
      
      if (spinner) {
        spinner.style.display = 'none';
      }
    };

    // Check if fonts are already loaded
    if (document.fonts.status === 'loaded') {
      handleFontsLoaded();
    } else {
      // Wait for fonts to load
      document.fonts.ready.then(handleFontsLoaded);
    }

    // Fallback timeout in case font loading takes too long
    const timeout = setTimeout(() => {
      if (!isLoaded) {
        console.warn('Font loading timeout, showing content anyway');
        handleFontsLoaded();
      }
    }, 3000);

    return () => clearTimeout(timeout);
  }, [isLoaded]);

  return <>{children}</>;
};
