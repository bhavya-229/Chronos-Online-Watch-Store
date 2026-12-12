import React, { createContext, useState, useEffect } from 'react';

export const CompareContext = createContext();

export const CompareProvider = ({ children }) => {
  const [compareItems, setCompareItems] = useState(() => {
    try {
      const stored = localStorage.getItem('chronos_compare');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('chronos_compare', JSON.stringify(compareItems));
    } catch {
      // ignore
    }
  }, [compareItems]);

  const isInCompare = (id) => compareItems.some((item) => item._id === id);

  const toggleCompare = (product) => {
    if (isInCompare(product._id)) {
      setCompareItems((prev) => prev.filter((p) => p._id !== product._id));
      return { action: 'removed' };
    }
    if (compareItems.length >= 3) {
      return { action: 'limit' };
    }
    setCompareItems((prev) => [...prev, product]);
    return { action: 'added' };
  };

  const removeFromCompare = (id) => {
    setCompareItems((prev) => prev.filter((p) => p._id !== id));
  };

  const clearCompare = () => setCompareItems([]);

  return (
    <CompareContext.Provider
      value={{ compareItems, isInCompare, toggleCompare, removeFromCompare, clearCompare }}
    >
      {children}
    </CompareContext.Provider>
  );
};
