import React, { createContext, useState, useEffect } from 'react';

export const CartContext = createContext();

const loadCart = () => {
  try {
    const stored = localStorage.getItem('cartItems');
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const getItemKey = (productId, variantId) =>
  variantId ? `${productId}::${variantId}` : String(productId);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(loadCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
    } catch {
      // ignore storage errors
    }
  }, [cartItems]);

  const addToCart = (product, qty = 1, options = {}) => {
    const { exactQty = false, openDrawer = false, variant = null } = options;
    const productId = product._id || product.product;
    const variantId = variant?._id || product.variantId || '';
    const variantLabel = variant?.label || product.variantLabel || '';
    const lineKey = getItemKey(productId, variantId);

    const maxStock =
      variant?.countInStock !== undefined
        ? Number(variant.countInStock)
        : product.countInStock !== undefined
        ? Number(product.countInStock)
        : 99;

    const unitPrice = variant?.price ?? product.price;
    const unitImage = variant?.image || product.images?.[0] || product.image || '';

    setCartItems((prev) => {
      const existing = prev.find(
        (x) => getItemKey(x.product, x.variantId) === lineKey
      );
      if (existing) {
        const nextQty = exactQty ? qty : existing.quantity + qty;
        const clampedQty = Math.max(1, Math.min(nextQty, maxStock || 10));
        return prev.map((x) =>
          getItemKey(x.product, x.variantId) === lineKey
            ? {
                ...x,
                quantity: clampedQty,
                price: unitPrice ?? x.price,
                countInStock: maxStock,
              }
            : x
        );
      }

      const clampedQty = Math.max(1, Math.min(qty, maxStock || 10));
      return [
        ...prev,
        {
          lineKey,
          product: productId,
          variantId,
          variantLabel,
          name: product.name,
          brand: product.brand || '',
          image: unitImage,
          price: unitPrice,
          originalPrice: product.originalPrice || null,
          countInStock: maxStock,
          quantity: clampedQty,
        },
      ];
    });

    if (openDrawer) setIsDrawerOpen(true);
  };

  const updateQuantity = (lineKeyOrProductId, qty) => {
    setCartItems((prev) =>
      prev.map((item) => {
        const k = item.lineKey || getItemKey(item.product, item.variantId);
        if (k !== lineKeyOrProductId && item.product !== lineKeyOrProductId) return item;
        const maxStock = item.countInStock || 10;
        const clamped = Math.max(1, Math.min(Number(qty) || 1, maxStock));
        return { ...item, quantity: clamped };
      })
    );
  };

  const removeFromCart = (lineKeyOrProductId) => {
    setCartItems((prev) =>
      prev.filter((x) => {
        const k = x.lineKey || getItemKey(x.product, x.variantId);
        return k !== lineKeyOrProductId && x.product !== lineKeyOrProductId;
      })
    );
  };

  const clearCart = () => setCartItems([]);

  const totalItems = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cartItems.reduce((acc, item) => acc + item.quantity * item.price, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        totalItems,
        subtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
