import { GrowthMeasurement, Order, Plant, TaskItem } from '../types/app';
import { getCurrentAuthUser } from '../lib/auth';
import { supabase } from '../lib/supabase';

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
};

export const api = {
  async getSessionRole(): Promise<ApiResponse<{ role: string }>> {
    const { user, error: userError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: { role: 'guest' }, message: userError || 'No active session' };
    }

    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    const roleFromProfile = profileError ? null : profileData?.role;
    const normalizedRole =
      roleFromProfile === 'admin' || roleFromProfile === 'caretaker' || roleFromProfile === 'customer'
        ? roleFromProfile
        : 'customer';

    return { success: true, data: { role: normalizedRole } };
  },

  async login(email: string, password: string): Promise<ApiResponse<{ role: string; token: string }>> {
    const { data: authData, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !authData.user) {
      return { success: false, data: { role: 'guest', token: '' }, message: error?.message || 'Login failed' };
    }

    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', authData.user.id)
      .maybeSingle();

    const roleFromProfile = profileError ? null : profileData?.role;
    const normalizedRole =
      roleFromProfile === 'admin' || roleFromProfile === 'caretaker' || roleFromProfile === 'customer'
        ? roleFromProfile
        : 'customer';

    return {
      success: true,
      data: {
        role: normalizedRole,
        token: authData.session?.access_token || '',
      },
    };
  },

  async logout(): Promise<ApiResponse<boolean>> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async getPlants(): Promise<ApiResponse<Plant[]>> {
    const { data, error } = await supabase
      .from('plants')
      .select('id, name, description, price, stock_quantity, category, image_url')
      .order('name', { ascending: true });

    if (error) {
      return { success: false, data: [], message: error.message };
    }

    const mapped: Plant[] = (data || []).map((row) => ({
      id: Number(row.id),
      name: row.name,
      description: row.description || '',
      price: Number(row.price),
      stock: Number(row.stock_quantity || 0),
      category: row.category === 'flowering' ? 'outdoors' : 'indoors',
      imageUrl: row.image_url || undefined,
    }));
    return { success: true, data: mapped };
  },

  async getOrders(): Promise<ApiResponse<Order[]>> {
    const { user, error: authError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: [], message: authError || 'Not authenticated' };
    }

    const { data, error } = await supabase
      .from('orders')
      .select('id, status, total_amount, order_date')
      .eq('customer_id', user.id)
      .order('order_date', { ascending: false });

    if (error) {
      return { success: false, data: [], message: error.message };
    }

    const mapped: Order[] = data.map((row) => ({
      id: `ORD-${row.id}`,
      status: row.status,
      total: Number(row.total_amount),
      date: row.order_date ? row.order_date.slice(0, 10) : '',
    }));
    return { success: true, data: mapped };
  },

  async getOrderDetails(
    orderId: number
  ): Promise<
    ApiResponse<{
      order: {
        id: number;
        status: string;
        totalAmount: number;
        orderDate: string;
        paymentMethod: string;
        deliveryAddress: string;
        customerId: string;
      };
      items: Array<{ id: number; name: string; quantity: number; price: number; imageUrl?: string }>;
    }>
  > {
    const { data: orderRow, error: orderError } = await supabase
      .from('orders')
      .select('id, status, total_amount, order_date, payment_method, delivery_address, customer_id')
      .eq('id', orderId)
      .maybeSingle();

    if (orderError || !orderRow) {
      return {
        success: false,
        data: { order: null as never, items: [] },
        message: orderError?.message || 'Order not found',
      };
    }

    const { data: itemRows, error: itemError } = await supabase
      .from('order_items')
      .select('id, quantity, price, plants(name, image_url)')
      .eq('order_id', orderId);
    if (itemError) {
      return {
        success: false,
        data: { order: null as never, items: [] },
        message: itemError.message,
      };
    }

    const items = (itemRows || []).map((row) => ({
      id: Number(row.id),
      quantity: Number(row.quantity || 0),
      price: Number(row.price || 0),
      name: Array.isArray(row.plants) ? row.plants[0]?.name || 'Plant' : row.plants?.name || 'Plant',
      imageUrl: Array.isArray(row.plants) ? row.plants[0]?.image_url || undefined : row.plants?.image_url || undefined,
    }));

    return {
      success: true,
      data: {
        order: {
          id: Number(orderRow.id),
          status: orderRow.status || 'pending',
          totalAmount: Number(orderRow.total_amount || 0),
          orderDate: orderRow.order_date || '',
          paymentMethod: orderRow.payment_method || 'cod',
          deliveryAddress: orderRow.delivery_address || '',
          customerId: orderRow.customer_id || '',
        },
        items,
      },
    };
  },

  async getTasks(): Promise<ApiResponse<TaskItem[]>> {
    const { user, error: authError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: [], message: authError || 'Not authenticated' };
    }

    const { data, error } = await supabase
      .from('care_tasks')
      .select('id, task_description, scheduled_date, status')
      .eq('caretaker_id', user.id)
      .order('scheduled_date', { ascending: true });

    if (error) {
      return { success: false, data: [], message: error.message };
    }

    const mapped: TaskItem[] = (data || []).map((row) => {
      const rawStatus = row.status || 'pending';
      const status: TaskItem['status'] =
        rawStatus === 'in_progress' || rawStatus === 'completed' ? rawStatus : 'pending';
      return {
        id: `T-${row.id}`,
        title: row.task_description || 'Task',
        when: row.scheduled_date || 'Scheduled',
        status,
      };
    });
    return { success: true, data: mapped };
  },

  async getAllTasks(): Promise<
    ApiResponse<Array<{ id: number; title: string; when: string; status: 'pending' | 'in_progress' | 'completed' }>>
  > {
    const { data, error } = await supabase
      .from('care_tasks')
      .select('id, task_description, scheduled_date, status')
      .order('scheduled_date', { ascending: true });
    if (error) {
      return { success: false, data: [], message: error.message };
    }
    return {
      success: true,
      data: (data || []).map((row) => ({
        id: Number(row.id),
        title: row.task_description || 'Task',
        when: row.scheduled_date || '',
        status: (row.status || 'pending') as 'pending' | 'in_progress' | 'completed',
      })),
    };
  },

  async createTask(payload: {
    plantId: number;
    caretakerId: string;
    description: string;
    scheduledDate: string;
  }): Promise<ApiResponse<boolean>> {
    const { error } = await supabase.from('care_tasks').insert({
      plant_id: payload.plantId,
      caretaker_id: payload.caretakerId,
      task_description: payload.description,
      scheduled_date: payload.scheduledDate,
      status: 'pending',
    });
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async deleteTask(taskId: number): Promise<ApiResponse<boolean>> {
    const { error } = await supabase.from('care_tasks').delete().eq('id', taskId);
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async getCaretakers(): Promise<ApiResponse<Array<{ id: string; label: string }>>> {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, first_name, last_name, username, email, role')
      .eq('role', 'caretaker')
      .order('created_at', { ascending: false });
    if (error) {
      return { success: false, data: [], message: error.message };
    }
    return {
      success: true,
      data: (data || []).map((row) => {
        const fullName = `${row.first_name || ''} ${row.last_name || ''}`.trim();
        const fallback = row.username || row.email || 'Caretaker';
        const label = fullName ? `${fullName} (${fallback})` : fallback;
        return { id: row.id, label };
      }),
    };
  },

  async getUsers(): Promise<
    ApiResponse<Array<{ id: string; name: string; username: string; email: string; role: string; createdAt: string }>>
  > {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, first_name, last_name, username, email, role, created_at')
      .order('created_at', { ascending: false });
    if (error) {
      return { success: false, data: [], message: error.message };
    }
    return {
      success: true,
      data: (data || []).map((row) => ({
        id: row.id,
        name: `${row.first_name || ''} ${row.last_name || ''}`.trim() || row.username || 'User',
        username: row.username || '',
        email: row.email || '',
        role: row.role || 'customer',
        createdAt: row.created_at || '',
      })),
    };
  },

  async updateUserRole(userId: string, role: 'admin' | 'caretaker' | 'customer'): Promise<ApiResponse<boolean>> {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', userId);
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async deleteUserProfile(userId: string): Promise<ApiResponse<boolean>> {
    const { error } = await supabase.from('profiles').delete().eq('id', userId);
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async createUserProfile(payload: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    username: string;
    phone?: string;
    role: 'admin' | 'caretaker' | 'customer';
  }): Promise<ApiResponse<boolean>> {
    const { data, error } = await supabase.functions.invoke('admin-create-user', {
      body: {
        email: payload.email,
        password: payload.password,
        first_name: payload.firstName,
        last_name: payload.lastName,
        username: payload.username,
        phone: payload.phone || null,
        role: payload.role,
      },
    });
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    if (data?.success === false) {
      return { success: false, data: false, message: data?.message || 'Create user failed' };
    }
    return { success: true, data: true };
  },

  async getAdminOrders(): Promise<
    ApiResponse<Array<{ id: number; status: string; total: number; date: string; customerId: string }>>
  > {
    const { data, error } = await supabase
      .from('orders')
      .select('id, status, total_amount, order_date, customer_id')
      .order('order_date', { ascending: false });
    if (error) {
      return { success: false, data: [], message: error.message };
    }
    return {
      success: true,
      data: (data || []).map((row) => ({
        id: Number(row.id),
        status: row.status || 'pending',
        total: Number(row.total_amount || 0),
        date: row.order_date ? row.order_date.slice(0, 10) : '',
        customerId: row.customer_id || '',
      })),
    };
  },

  async updateOrderStatus(orderId: number, status: string): Promise<ApiResponse<boolean>> {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async createPlant(payload: {
    name: string;
    description: string;
    category: 'indoors' | 'outdoors';
    price: number;
    stock: number;
    imageUrl?: string;
  }): Promise<ApiResponse<boolean>> {
    const { error } = await supabase.from('plants').insert({
      name: payload.name,
      description: payload.description,
      category: payload.category === 'outdoors' ? 'flowering' : 'indoor',
      price: payload.price,
      stock_quantity: payload.stock,
      image_url: payload.imageUrl || null,
    });
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async updatePlant(
    plantId: number,
    payload: {
      name: string;
      description: string;
      category: 'indoors' | 'outdoors';
      price: number;
      stock: number;
      imageUrl?: string;
    }
  ): Promise<ApiResponse<boolean>> {
    const { error } = await supabase
      .from('plants')
      .update({
        name: payload.name,
        description: payload.description,
        category: payload.category === 'outdoors' ? 'flowering' : 'indoor',
        price: payload.price,
        stock_quantity: payload.stock,
        image_url: payload.imageUrl || null,
      })
      .eq('id', plantId);
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async deletePlant(plantId: number): Promise<ApiResponse<boolean>> {
    const { error } = await supabase.from('plants').delete().eq('id', plantId);
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async getWishlist(): Promise<ApiResponse<number[]>> {
    const { user, error: authError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: [], message: authError || 'Not authenticated' };
    }

    const { data, error } = await supabase
      .from('wishlist')
      .select('plant_id')
      .eq('user_id', user.id)
      .order('added_date', { ascending: false });

    if (error) {
      return { success: false, data: [], message: error.message };
    }

    return { success: true, data: (data || []).map((row) => Number(row.plant_id)) };
  },

  async addWishlist(plantId: number): Promise<ApiResponse<boolean>> {
    const { user, error: authError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: false, message: authError || 'Not authenticated' };
    }

    const { error } = await supabase.from('wishlist').insert({ user_id: user.id, plant_id: plantId });
    if (error) {
      if (error.code === '23505') {
        return { success: true, data: true, message: 'Already in wishlist' };
      }
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async removeWishlist(plantId: number): Promise<ApiResponse<boolean>> {
    const { user, error: authError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: false, message: authError || 'Not authenticated' };
    }
    const { error } = await supabase.from('wishlist').delete().eq('user_id', user.id).eq('plant_id', plantId);
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async getCart(): Promise<ApiResponse<{ plantId: number; qty: number }[]>> {
    const { user, error: authError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: [], message: authError || 'Not authenticated' };
    }

    const { data, error } = await supabase
      .from('cart')
      .select('plant_id, quantity')
      .eq('user_id', user.id)
      .order('id', { ascending: false });

    if (error) {
      return { success: false, data: [], message: error.message };
    }

    return {
      success: true,
      data: (data || []).map((row) => ({ plantId: Number(row.plant_id), qty: Number(row.quantity) })),
    };
  },

  async addToCart(plantId: number, qty = 1): Promise<ApiResponse<boolean>> {
    const { user, error: authError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: false, message: authError || 'Not authenticated' };
    }

    const { data: existing, error: existingError } = await supabase
      .from('cart')
      .select('id, quantity')
      .eq('user_id', user.id)
      .eq('plant_id', plantId)
      .maybeSingle();

    if (existingError) {
      return { success: false, data: false, message: existingError.message };
    }

    if (existing) {
      const { error } = await supabase
        .from('cart')
        .update({ quantity: Number(existing.quantity) + qty })
        .eq('id', existing.id);
      if (error) {
        return { success: false, data: false, message: error.message };
      }
      return { success: true, data: true };
    }

    const { error } = await supabase.from('cart').insert({ user_id: user.id, plant_id: plantId, quantity: qty });
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async updateCartQty(plantId: number, qty: number): Promise<ApiResponse<boolean>> {
    const { user, error: authError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: false, message: authError || 'Not authenticated' };
    }

    if (qty <= 0) {
      const { error } = await supabase.from('cart').delete().eq('user_id', user.id).eq('plant_id', plantId);
      if (error) {
        return { success: false, data: false, message: error.message };
      }
      return { success: true, data: true };
    }

    const { error } = await supabase
      .from('cart')
      .update({ quantity: qty })
      .eq('user_id', user.id)
      .eq('plant_id', plantId);
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async checkoutOrder(
    items: { plantId: number; qty: number; price: number }[],
    deliveryAddress = 'Campus Hostel',
    paymentMethod = 'cod'
  ): Promise<ApiResponse<boolean>> {
    const { user, error: authError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: false, message: authError || 'Not authenticated' };
    }
    if (items.length === 0) {
      return { success: false, data: false, message: 'Cart empty' };
    }

    const totalAmount = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert({
        customer_id: user.id,
        total_amount: totalAmount,
        delivery_address: deliveryAddress,
        payment_method: paymentMethod,
      })
      .select('id')
      .single();

    if (orderError || !orderData) {
      return { success: false, data: false, message: orderError?.message || 'Order failed' };
    }

    const orderItems = items.map((item) => ({
      order_id: orderData.id,
      plant_id: item.plantId,
      quantity: item.qty,
      price: item.price,
    }));

    const { error: itemError } = await supabase.from('order_items').insert(orderItems);
    if (itemError) {
      return { success: false, data: false, message: itemError.message };
    }

    const { error: clearError } = await supabase.from('cart').delete().eq('user_id', user.id);
    if (clearError) {
      return { success: false, data: false, message: clearError.message };
    }
    return { success: true, data: true };
  },

  async updateTaskStatus(taskId: number, status: 'pending' | 'in_progress' | 'completed'): Promise<ApiResponse<boolean>> {
    const { error } = await supabase.from('care_tasks').update({ status }).eq('id', taskId);
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },

  async getGrowthMeasurements(): Promise<ApiResponse<GrowthMeasurement[]>> {
    const { user, error: authError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: [], message: authError || 'Not authenticated' };
    }

    const { data, error } = await supabase
      .from('plant_analytics')
      .select(
        'id, plant_name, height_cm, width_cm, leaf_count, stem_diameter_mm, leaf_color, leaf_condition, sunlight_hours, temperature_celsius, humidity_percent, notes, measured_at'
      )
      .eq('caretaker_id', user.id)
      .order('measured_at', { ascending: false });
    if (error) {
      return { success: false, data: [], message: error.message };
    }
    return {
      success: true,
      data: (data || []).map((row) => ({
        id: Number(row.id),
        plantName: row.plant_name || 'Plant',
        heightCm: row.height_cm ? Number(row.height_cm) : undefined,
        widthCm: row.width_cm ? Number(row.width_cm) : undefined,
        leafCount: row.leaf_count ? Number(row.leaf_count) : undefined,
        stemDiameterMm: row.stem_diameter_mm ? Number(row.stem_diameter_mm) : undefined,
        leafColor: row.leaf_color || undefined,
        leafCondition: row.leaf_condition || undefined,
        sunlightHours: row.sunlight_hours ? Number(row.sunlight_hours) : undefined,
        temperatureCelsius: row.temperature_celsius ? Number(row.temperature_celsius) : undefined,
        humidityPercent: row.humidity_percent ? Number(row.humidity_percent) : undefined,
        notes: row.notes || undefined,
        measuredAt: row.measured_at || '',
      })),
    };
  },

  async addGrowthMeasurement(payload: {
    plantName: string;
    heightCm?: number;
    widthCm?: number;
    leafCount?: number;
    stemDiameterMm?: number;
    leafColor?: string;
    leafCondition?: string;
    sunlightHours?: number;
    temperatureCelsius?: number;
    humidityPercent?: number;
    notes?: string;
  }): Promise<ApiResponse<boolean>> {
    const { user, error: authError } = await getCurrentAuthUser();
    if (!user) {
      return { success: false, data: false, message: authError || 'Not authenticated' };
    }
    const { error } = await supabase.from('plant_analytics').insert({
      plant_name: payload.plantName,
      caretaker_id: user.id,
      height_cm: payload.heightCm ?? null,
      width_cm: payload.widthCm ?? null,
      leaf_count: payload.leafCount ?? null,
      stem_diameter_mm: payload.stemDiameterMm ?? null,
      leaf_color: payload.leafColor ?? null,
      leaf_condition: payload.leafCondition ?? null,
      sunlight_hours: payload.sunlightHours ?? null,
      temperature_celsius: payload.temperatureCelsius ?? null,
      humidity_percent: payload.humidityPercent ?? null,
      notes: payload.notes ?? null,
    });
    if (error) {
      return { success: false, data: false, message: error.message };
    }
    return { success: true, data: true };
  },
};
