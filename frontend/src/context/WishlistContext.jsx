import React, { createContext, useState, useEffect, useContext } from 'react';
import { AuthContext } from './AuthContext';

export const WishlistContext = createContext();

const loadLocalWishlist = () => {
  try {
    const stored = localStorage.getItem('wishlistItems');
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

export const WishlistProvider = ({ children }) => {
  const { user, token } = useContext(AuthContext);
  const [wishlistItems, setWishlistItems] = useState(loadLocalWishlist);

  // Sync with MongoDB when user logs in
  useEffect(() => {
    if (!user || !token) {
      return;
    }
    const syncWishlist = async () => {
      try {
        const localIds = loadLocalWishlist().map((p) => p._id).filter(Boolean);
        const res = await fetch('/api/users/wishlist/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ productIds: localIds }),
        });
        if (res.ok) {
          const dbWishlist = await res.json();
          setWishlistItems(Array.isArray(dbWishlist) ? dbWishlist : []);
          localStorage.setItem('wishlistItems', JSON.stringify(dbWishlist || []));
        }
      } catch {
        // fallback to local list silently
      }
    };
    syncWishlist();
  }, [user, token]);

  useEffect(() => {
    try {
      localStorage.setItem('wishlistItems', JSON.stringify(wishlistItems));
    } catch {
      // ignore
    }
  }, [wishlistItems]);

  const addToWishlist = async (product) => {
    setWishlistItems((prev) => {
      const exists = prev.find((x) => x._id === product._id);
      return exists ? prev : [...prev, product];
    });

    if (user && token) {
      try {
        const res = await fetch('/api/users/wishlist', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ productId: product._id }),
        });
        if (res.ok) {
          const data = await res.json();
          setWishlistItems(data);
        }
      } catch {
        // optimistic update kept
      }
    }
  };

  const removeFromWishlist = async (id) => {
    setWishlistItems((prev) => prev.filter((x) => x._id !== id));

    if (user && token) {
      try {
        const res = await fetch(`/api/users/wishlist/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setWishlistItems(data);
        }
      } catch {
        // optimistic update kept
      }
    }
  };

  const toggleWishlist = (product) => {
    if (isInWishlist(product._id)) {
      removeFromWishlist(product._id);
      return false;
    }
    addToWishlist(product);
    return true;
  };

  const isInWishlist = (id) => wishlistItems.some((x) => x._id === id);

  return (
    <WishlistContext.Provider
      value={{ wishlistItems, addToWishlist, removeFromWishlist, toggleWishlist, isInWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  );
};
