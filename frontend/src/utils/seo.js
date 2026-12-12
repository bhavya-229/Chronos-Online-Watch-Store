import { useEffect } from 'react';

export const usePageTitle = (title, description) => {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title ? `${title} | CHRONOS` : 'CHRONOS — Luxury Horology & Fine Timepieces';

    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = description;
    }

    return () => {
      document.title = previousTitle;
    };
  }, [title, description]);
};
