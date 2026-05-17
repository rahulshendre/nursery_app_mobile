import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { Order, Plant, Role, TaskItem } from '../types/app';
import { api } from '../services/api';

type AppContextValue = {
  role: Role;
  setRole: (role: Role) => void;
  plants: Plant[];
  orders: Order[];
  tasks: TaskItem[];
  wishlist: number[];
  cart: { plantId: number; qty: number }[];
  loading: boolean;
  toggleWishlist: (plantId: number) => Promise<{ success: boolean; message: string }>;
  addToCart: (plantId: number, qty?: number) => Promise<{ success: boolean; message: string }>;
  updateCartQty: (plantId: number, qty: number) => Promise<{ success: boolean; message: string }>;
  checkout: () => Promise<{ success: boolean; message?: string }>;
  refreshCustomerData: () => Promise<void>;
  refreshTasks: () => Promise<{ success: boolean; message?: string; count?: number }>;
  logout: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>('guest');
  const [plants, setPlants] = useState<Plant[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [cart, setCart] = useState<{ plantId: number; qty: number }[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshCustomerData = async () => {
    const [wishlistRes, cartRes, ordersRes] = await Promise.all([api.getWishlist(), api.getCart(), api.getOrders()]);
    if (wishlistRes.success) {
      setWishlist(wishlistRes.data);
    }
    if (cartRes.success) {
      setCart(cartRes.data);
    }
    if (ordersRes.success) {
      setOrders(ordersRes.data);
    }
  };

  const refreshTasks = async () => {
    const tasksRes = await api.getTasks();
    if (tasksRes.success) {
      setTasks(tasksRes.data);
      return { success: true, count: tasksRes.data.length };
    }
    setTasks([]);
    return { success: false, message: tasksRes.message || 'Could not load tasks', count: 0 };
  };

  const toggleWishlist = async (plantId: number) => {
    const exists = wishlist.includes(plantId);
    const res = exists ? await api.removeWishlist(plantId) : await api.addWishlist(plantId);
    if (!res.success) {
      return { success: false, message: res.message || 'Wishlist update failed' };
    }
    await refreshCustomerData();
    return { success: true, message: exists ? 'Removed from wishlist' : 'Added to wishlist' };
  };

  const addToCart = async (plantId: number, qty = 1) => {
    const res = await api.addToCart(plantId, qty);
    if (!res.success) {
      return { success: false, message: res.message || 'Could not add to cart' };
    }
    await refreshCustomerData();
    return { success: true, message: 'Added to cart' };
  };

  const updateCartQty = async (plantId: number, qty: number) => {
    const res = await api.updateCartQty(plantId, qty);
    if (!res.success) {
      return { success: false, message: res.message || 'Could not update quantity' };
    }
    await refreshCustomerData();
    return { success: true, message: qty <= 0 ? 'Removed from cart' : 'Cart updated' };
  };

  const checkout = async () => {
    const cartItems = cart
      .map((item) => {
        const plant = plants.find((p) => p.id === item.plantId);
        if (!plant) {
          return null;
        }
        return { plantId: item.plantId, qty: item.qty, price: plant.price };
      })
      .filter((item): item is { plantId: number; qty: number; price: number } => item !== null);

    const res = await api.checkoutOrder(cartItems);
    if (!res.success) {
      return { success: false, message: res.message };
    }
    await refreshCustomerData();
    return { success: true as const };
  };

  const logout = async () => {
    await api.logout();
    setRole('guest');
    setWishlist([]);
    setCart([]);
    setOrders([]);
    setTasks([]);
  };

  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      setLoading(true);
      let resolvedRole: Role = 'guest';
      const sessionRole = await api.getSessionRole();
      if (mounted && sessionRole.success) {
        const nextRole = sessionRole.data.role;
        if (nextRole === 'admin' || nextRole === 'caretaker' || nextRole === 'customer') {
          resolvedRole = nextRole;
          setRole(nextRole);
        } else {
          setRole('guest');
        }
      }
      const plantsRes = await api.getPlants();
      if (mounted && plantsRes.success) {
        setPlants(plantsRes.data);
      }

      if (resolvedRole === 'customer') {
        await refreshCustomerData();
      }

      if (resolvedRole === 'caretaker') {
        await refreshTasks();
      }
      if (mounted) {
        setLoading(false);
      }
    };

    loadData();
    return () => {
      mounted = false;
    };
  }, [role]);

  const value = useMemo(
    () => ({
      role,
      setRole,
      plants,
      orders,
      tasks,
      wishlist,
      cart,
      loading,
      toggleWishlist,
      addToCart,
      updateCartQty,
      checkout,
      refreshCustomerData,
      refreshTasks,
      logout,
    }),
    [role, plants, orders, tasks, wishlist, cart, loading]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return context;
}
