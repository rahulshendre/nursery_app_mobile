import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppButton, AppInput, SectionCard } from '../components/common';
import { formatRupee } from '../data/mock';
import { useApp } from '../context/AppContext';
import { theme } from '../theme/theme';
import { api } from '../services/api';
import { GrowthMeasurement, Plant, RootStackParamList, TaskItem } from '../types/app';

function ListRow({ left, right }: { left: string; right: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.left}>{left}</Text>
      <Text style={styles.right}>{right}</Text>
    </View>
  );
}

export function WishlistScreen() {
  const { plants, wishlist, toggleWishlist } = useApp();
  const wishlistPlants = plants.filter((plant) => wishlist.includes(plant.id));
  const [notice, setNotice] = useState('');
  return (
    <SectionCard title="Wishlist" subtitle="Saved by customer">
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {wishlistPlants.length === 0 ? <Text style={styles.empty}>No wishlist items yet.</Text> : null}
      {wishlistPlants.map((plant) => {
        return (
          <View key={plant.id} style={styles.stack}>
            <ListRow left={plant.name} right={formatRupee(plant.price)} />
            <AppButton
              text="Remove"
              variant="ghost"
              onPress={() => {
                void toggleWishlist(plant.id).then((res) => setNotice(res.message));
              }}
            />
          </View>
        );
      })}
    </SectionCard>
  );
}

type OrdersProps = NativeStackScreenProps<RootStackParamList, 'Orders'>;
type AdminOrdersProps = NativeStackScreenProps<RootStackParamList, 'AdminOrders'>;
type OrderDetailsProps = NativeStackScreenProps<RootStackParamList, 'OrderDetails'>;

export function OrdersScreen({ navigation }: OrdersProps) {
  const { orders } = useApp();
  return (
    <SectionCard title="Orders" subtitle="Track purchases">
      {orders.length === 0 ? <Text style={styles.empty}>No orders yet. Place your first order from cart.</Text> : null}
      {orders.map((order) => (
        <Pressable key={order.id} onPress={() => navigation.navigate('OrderDetails', { orderId: order.id })}>
          <ListRow left={`${order.id} · ${order.date}`} right={`${order.status} · ${formatRupee(order.total)}`} />
        </Pressable>
      ))}
    </SectionCard>
  );
}

export function CartScreen() {
  const { cart, plants, updateCartQty, checkout } = useApp();
  const [notice, setNotice] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const total = cart.reduce((sum, item) => {
    const plant = plants.find((p) => p.id === item.plantId);
    return sum + (plant ? plant.price * item.qty : 0);
  }, 0);
  const onCheckout = async () => {
    if (placingOrder) {
      return;
    }
    setPlacingOrder(true);
    const res = await checkout();
    Alert.alert('GreenGrow', res.success ? 'Order placed successfully.' : res.message || 'Checkout failed');
    setPlacingOrder(false);
  };

  return (
    <SectionCard title="Cart" subtitle="Checkout summary">
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {cart.map((item) => {
        const plant = plants.find((p) => p.id === item.plantId);
        if (!plant) {
          return null;
        }
        return (
          <View key={item.plantId} style={styles.stack}>
            <ListRow left={`${plant.name} x${item.qty}`} right={formatRupee(plant.price * item.qty)} />
            <View style={styles.buttonRow}>
              <AppButton
                text="-1"
                variant="ghost"
                onPress={() => {
                  void updateCartQty(item.plantId, item.qty - 1).then((res) => setNotice(res.message));
                }}
              />
              <AppButton
                text="+1"
                onPress={() => {
                  void updateCartQty(item.plantId, item.qty + 1).then((res) => setNotice(res.message));
                }}
              />
            </View>
          </View>
        );
      })}
      {cart.length === 0 ? <Text style={styles.empty}>Your cart is empty.</Text> : null}
      <View style={styles.totalRow}>
        <Text style={styles.total}>Total</Text>
        <Text style={styles.total}>{formatRupee(total)}</Text>
      </View>
      <AppButton
        text={placingOrder ? 'Placing order...' : 'Checkout'}
        onPress={() => void onCheckout()}
        disabled={cart.length === 0 || placingOrder}
      />
    </SectionCard>
  );
}

export function AssistantScreen() {
  return (
    <SectionCard title="Plant Assistant" subtitle="Frontend chat view">
      <View style={styles.chatUser}>
        <Text style={styles.chatUserText}>How much water for snake plant?</Text>
      </View>
      <View style={styles.chatBot}>
        <Text style={styles.chatBotText}>Water every 10-14 days when top soil layer gets dry.</Text>
      </View>
      <AppInput placeholder="Ask plant question..." />
    </SectionCard>
  );
}

export function TasksScreen() {
  const { role, tasks, refreshTasks, plants } = useApp();
  const [allTasks, setAllTasks] = useState<Array<{ id: number; title: string; when: string; status: string }>>([]);
  const [caretakers, setCaretakers] = useState<Array<{ id: string; label: string }>>([]);
  const [newTaskPlantId, setNewTaskPlantId] = useState('');
  const [newTaskCaretakerId, setNewTaskCaretakerId] = useState('');
  const [newTaskDate, setNewTaskDate] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const isAdmin = role === 'admin';

  const taskStats = useMemo(() => {
    const source: Array<{ status: string }> = isAdmin
      ? allTasks
      : tasks.map((task) => ({ status: task.status }));
    const pending = source.filter((task) => task.status === 'pending').length;
    const inProgress = source.filter((task) => task.status === 'in_progress').length;
    const completed = source.filter((task) => task.status === 'completed').length;
    return { total: source.length, pending, inProgress, completed };
  }, [allTasks, isAdmin, tasks]);

  const loadCaretakerTasks = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setMessage('');
    const res = await refreshTasks();
    if (!res.success) {
      setLoadError(true);
      setMessage(res.message || 'Could not load your tasks.');
    } else if ((res.count ?? 0) === 0) {
      setMessage('No tasks assigned yet.');
    }
    setLoading(false);
  }, [refreshTasks]);

  useFocusEffect(
    useCallback(() => {
      if (!isAdmin) {
        void loadCaretakerTasks();
      }
    }, [isAdmin, loadCaretakerTasks])
  );

  useEffect(() => {
    const loadAdminTaskData = async () => {
      if (!isAdmin) {
        return;
      }
      setLoading(true);
      setLoadError(false);
      setMessage('');
      const [allTasksRes, caretakersRes] = await Promise.all([api.getAllTasks(), api.getCaretakers()]);
      if (allTasksRes.success) {
        setAllTasks(allTasksRes.data);
        if (allTasksRes.data.length === 0) {
          setMessage('No tasks in system yet.');
        }
      } else {
        setLoadError(true);
        setMessage(allTasksRes.message || 'Could not load tasks.');
      }
      if (caretakersRes.success) {
        setCaretakers(caretakersRes.data);
      }
      setLoading(false);
    };
    void loadAdminTaskData();
  }, [isAdmin]);

  const refreshAdminTasks = async () => {
    const allTasksRes = await api.getAllTasks();
    if (allTasksRes.success) {
      setAllTasks(allTasksRes.data);
    }
  };

  const createTask = async () => {
    const plantId = Number(newTaskPlantId);
    if (!plantId || !newTaskCaretakerId || !newTaskDate || !newTaskDesc.trim()) {
      setMessage('Fill all task fields.');
      return;
    }
    const res = await api.createTask({
      plantId,
      caretakerId: newTaskCaretakerId,
      description: newTaskDesc.trim(),
      scheduledDate: newTaskDate,
    });
    if (!res.success) {
      setMessage(res.message || 'Could not create task');
      return;
    }
    setMessage('Task assigned.');
    setNewTaskDesc('');
    setNewTaskDate('');
    await refreshAdminTasks();
  };

  const removeTask = async (taskId: number) => {
    await api.deleteTask(taskId);
    await refreshAdminTasks();
  };

  const completeAdminTask = async (taskId: number) => {
    await api.updateTaskStatus(taskId, 'completed');
    await refreshAdminTasks();
  };

  const completeTask = async (taskId: string) => {
    const numId = Number(taskId.replace('T-', ''));
    if (!Number.isFinite(numId)) {
      return;
    }
    const res = await api.updateTaskStatus(numId, 'completed');
    if (!res.success) {
      setMessage(res.message || 'Could not update task');
      return;
    }
    await loadCaretakerTasks();
  };

  const caretakerTasks: Array<{ id: number; title: string; when: string; status: TaskItem['status'] }> = tasks.map(
    (task) => ({
      id: Number(task.id.replace('T-', '')),
      title: task.title,
      when: task.when,
      status: task.status,
    })
  );

  return (
    <SectionCard title="Care Tasks" subtitle="Caretaker assignments">
      {!isAdmin ? (
        <AppButton text={loading ? 'Refreshing...' : 'Refresh'} variant="ghost" onPress={() => void loadCaretakerTasks()} />
      ) : null}
      {message ? <Text style={loadError ? styles.errorNotice : styles.notice}>{message}</Text> : null}
      <View style={styles.statsRow}>
        <ListRow left="Total" right={String(taskStats.total)} />
        <ListRow left="Pending" right={String(taskStats.pending)} />
      </View>
      <View style={styles.statsRow}>
        <ListRow left="In Progress" right={String(taskStats.inProgress)} />
        <ListRow left="Completed" right={String(taskStats.completed)} />
      </View>

      {isAdmin ? (
        <View style={styles.adminForm}>
          <Text style={styles.sectionLabel}>Assign New Task</Text>
          <AppInput value={newTaskPlantId} onChangeText={setNewTaskPlantId} placeholder="Plant ID" keyboardType="number-pad" />
          <AppInput value={newTaskCaretakerId} onChangeText={setNewTaskCaretakerId} placeholder="Caretaker ID" />
          <AppInput value={newTaskDate} onChangeText={setNewTaskDate} placeholder="Scheduled date (YYYY-MM-DD)" />
          <AppInput value={newTaskDesc} onChangeText={setNewTaskDesc} placeholder="Task description" />
          {message ? <Text style={styles.note}>{message}</Text> : null}
          <AppButton text="Assign Task" onPress={() => void createTask()} />
          <Text style={styles.note}>Caretakers: {caretakers.map((c) => c.label).join(', ') || 'none found'}</Text>
          <Text style={styles.note}>Plants: {plants.map((p) => `${p.id}:${p.name}`).slice(0, 8).join(', ')}</Text>
        </View>
      ) : null}

      {loading ? <Text style={styles.empty}>Loading tasks...</Text> : null}
      {!loading &&
        (isAdmin ? allTasks : caretakerTasks).map((task) => (
          <View key={String(task.id)} style={styles.stack}>
            <ListRow left={`${task.title} · ${task.when}`} right={String(task.status)} />
            {isAdmin ? (
              <View style={styles.buttonRow}>
                <AppButton text="Complete" variant="ghost" onPress={() => void completeAdminTask(task.id)} />
                <AppButton text="Delete" onPress={() => void removeTask(task.id)} />
              </View>
            ) : task.status !== 'completed' ? (
              <AppButton text="Mark completed" variant="ghost" onPress={() => void completeTask(`T-${task.id}`)} />
            ) : null}
          </View>
        ))}
    </SectionCard>
  );
}

export function GrowthTrackerScreen() {
  const [measurements, setMeasurements] = useState<GrowthMeasurement[]>([]);
  const [plantName, setPlantName] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [widthCm, setWidthCm] = useState('');
  const [leafCount, setLeafCount] = useState('');
  const [leafCondition, setLeafCondition] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadMeasurements = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setMessage('');
    const res = await api.getGrowthMeasurements();
    if (res.success) {
      setMeasurements(res.data);
      if (res.data.length === 0) {
        setMessage('No measurements logged yet.');
      }
    } else {
      setMeasurements([]);
      setLoadError(true);
      setMessage(res.message || 'Could not load measurements.');
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadMeasurements();
    }, [loadMeasurements])
  );

  const save = async () => {
    if (!plantName.trim()) {
      setMessage('Plant name is required.');
      return;
    }
    if (!heightCm && !widthCm && !leafCount) {
      setMessage('Add at least one measurement value.');
      return;
    }
    const res = await api.addGrowthMeasurement({
      plantName: plantName.trim(),
      heightCm: heightCm ? Number(heightCm) : undefined,
      widthCm: widthCm ? Number(widthCm) : undefined,
      leafCount: leafCount ? Number(leafCount) : undefined,
      leafCondition: leafCondition || undefined,
      notes: notes || undefined,
    });
    if (!res.success) {
      setMessage(res.message || 'Could not save measurement');
      return;
    }
    setMessage('Measurement saved.');
    setHeightCm('');
    setWidthCm('');
    setLeafCount('');
    setLeafCondition('');
    setNotes('');
    await loadMeasurements();
  };

  const uniquePlants = new Set(measurements.map((item) => item.plantName)).size;
  const totalLeaves = measurements.reduce((sum, item) => sum + (item.leafCount || 0), 0);
  const byCondition = measurements.reduce<Record<string, number>>((acc, item) => {
    const key = item.leafCondition || 'unknown';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const byPlant = measurements.reduce<Record<string, number>>((acc, item) => {
    acc[item.plantName] = (acc[item.plantName] || 0) + 1;
    return acc;
  }, {});

  return (
    <SectionCard title="Growth Tracker" subtitle="Your plant measurements and health logs">
      <AppButton text={loading ? 'Refreshing...' : 'Refresh'} variant="ghost" onPress={() => void loadMeasurements()} />
      {message ? <Text style={loadError ? styles.errorNotice : styles.notice}>{message}</Text> : null}
      {loading ? <Text style={styles.empty}>Loading measurements...</Text> : null}
      <View style={styles.statsRow}>
        <ListRow left="Total Measurements" right={String(measurements.length)} />
        <ListRow left="Plants Tracked" right={String(uniquePlants)} />
      </View>
      <ListRow left="Total Leaves Counted" right={String(totalLeaves)} />
      <View style={styles.adminForm}>
        <Text style={styles.sectionLabel}>Condition Distribution</Text>
        {Object.keys(byCondition).length === 0 ? <Text style={styles.note}>No condition data yet.</Text> : null}
        {Object.entries(byCondition).map(([condition, count]) => (
          <ListRow key={condition} left={condition} right={`${count}`} />
        ))}
      </View>
      <View style={styles.adminForm}>
        <Text style={styles.sectionLabel}>Plant Tracking Count</Text>
        {Object.keys(byPlant).length === 0 ? <Text style={styles.note}>No plants tracked yet.</Text> : null}
        {Object.entries(byPlant).map(([plant, count]) => (
          <ListRow key={plant} left={plant} right={`${count} records`} />
        ))}
      </View>
      <View style={styles.adminForm}>
        <Text style={styles.sectionLabel}>Add Measurement</Text>
        <AppInput value={plantName} onChangeText={setPlantName} placeholder="Plant name" />
        <View style={styles.buttonRow}>
          <View style={styles.flex1}>
            <AppInput value={heightCm} onChangeText={setHeightCm} placeholder="Height (cm)" keyboardType="decimal-pad" />
          </View>
          <View style={styles.flex1}>
            <AppInput value={widthCm} onChangeText={setWidthCm} placeholder="Width (cm)" keyboardType="decimal-pad" />
          </View>
        </View>
        <AppInput value={leafCount} onChangeText={setLeafCount} placeholder="Leaf count" keyboardType="number-pad" />
        <AppInput value={leafCondition} onChangeText={setLeafCondition} placeholder="Leaf condition (good, wilting...)" />
        <AppInput value={notes} onChangeText={setNotes} placeholder="Observations" />
        {message ? <Text style={styles.note}>{message}</Text> : null}
        <AppButton text="Save Measurement" onPress={() => void save()} />
      </View>
      {measurements.slice(0, 20).map((item) => (
        <ListRow
          key={item.id}
          left={`${item.plantName} · ${item.measuredAt.slice(0, 10)}`}
          right={`H:${item.heightCm ?? '-'} W:${item.widthCm ?? '-'} L:${item.leafCount ?? '-'}`}
        />
      ))}
    </SectionCard>
  );
}

export function UsersScreen() {
  const [users, setUsers] = useState<Array<{ id: string; name: string; username: string; email: string; role: string; createdAt: string }>>([]);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'caretaker' | 'customer'>('caretaker');
  const [message, setMessage] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const load = async () => {
      const res = await api.getUsers();
      if (res.success) {
        setUsers(res.data);
      }
    };
    void load();
  }, []);

  const cycleRole = async (userId: string, current: string) => {
    const next = current === 'customer' ? 'caretaker' : current === 'caretaker' ? 'admin' : 'customer';
    await api.updateUserRole(userId, next);
    const refreshed = await api.getUsers();
    if (refreshed.success) {
      setUsers(refreshed.data);
    }
  };

  const removeUser = async (userId: string) => {
    await api.deleteUserProfile(userId);
    const refreshed = await api.getUsers();
    if (refreshed.success) {
      setUsers(refreshed.data);
    }
  };

  const createUser = async () => {
    if (creating) {
      return;
    }
    if (!firstName.trim() || !lastName.trim() || !email.includes('@') || !username.trim() || password.length < 6) {
      setMessage('Fill all required fields. Password must be at least 6 characters.');
      return;
    }
    setCreating(true);
    const res = await api.createUserProfile({
      email: email.trim(),
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      username: username.trim(),
      phone: phone.trim() || undefined,
      role: newRole,
    });
    if (!res.success) {
      setMessage(
        res.message ||
          'Create user failed. Ensure Edge Function "admin-create-user" is deployed and allowed for admin.'
      );
      setCreating(false);
      return;
    }
    setMessage(newRole === 'caretaker' ? 'Caretaker created.' : 'User created.');
    setFirstName('');
    setLastName('');
    setEmail('');
    setUsername('');
    setPassword('');
    setPhone('');
    setNewRole('caretaker');
    const refreshed = await api.getUsers();
    if (refreshed.success) {
      setUsers(refreshed.data);
    }
    setCreating(false);
  };

  const createRamCaretaker = async () => {
    const res = await api.createUserProfile({
      email: 'ram.caretaker@greengrow.app',
      password: '123456',
      firstName: 'Ram',
      lastName: 'Caretaker',
      username: 'ram',
      role: 'caretaker',
    });
    if (!res.success) {
      setMessage(res.message || 'Could not create ram caretaker. If user exists already, just login with ram / 123456.');
      return;
    }
    setMessage('Caretaker ram created. Use email ram.caretaker@greengrow.app and password 123456.');
    const refreshed = await api.getUsers();
    if (refreshed.success) {
      setUsers(refreshed.data);
    }
  };

  return (
    <SectionCard title="Users" subtitle="Manage users and role permissions">
      <View style={styles.adminForm}>
        <Text style={styles.sectionLabel}>Create Caretaker (Admin)</Text>
        <View style={styles.buttonRow}>
          <View style={styles.flex1}>
            <AppInput value={firstName} onChangeText={setFirstName} placeholder="First name" />
          </View>
          <View style={styles.flex1}>
            <AppInput value={lastName} onChangeText={setLastName} placeholder="Last name" />
          </View>
        </View>
        <AppInput value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" keyboardType="email-address" />
        <AppInput value={username} onChangeText={setUsername} placeholder="Username" autoCapitalize="none" />
        <AppInput value={password} onChangeText={setPassword} placeholder="Password (min 6 chars)" secureTextEntry />
        <AppInput value={phone} onChangeText={setPhone} placeholder="Phone (optional)" keyboardType="phone-pad" />
        <Text style={styles.note}>Default role is caretaker. Change only if needed.</Text>
        <View style={styles.filterWrap}>
          {(['customer', 'caretaker', 'admin'] as const).map((roleOption) => (
            <Pressable
              key={roleOption}
              onPress={() => setNewRole(roleOption)}
              style={[styles.filterChip, newRole === roleOption ? styles.filterChipActive : undefined]}
            >
              <Text style={[styles.filterChipText, newRole === roleOption ? styles.filterChipTextActive : undefined]}>
                {roleOption}
              </Text>
            </Pressable>
          ))}
        </View>
        <AppButton
          text={creating ? 'Creating...' : newRole === 'caretaker' ? 'Create Caretaker' : 'Create User'}
          onPress={() => void createUser()}
          disabled={creating}
        />
        <AppButton text="Quick Create: ram / 123456" variant="ghost" onPress={() => void createRamCaretaker()} />
        {message ? <Text style={styles.note}>{message}</Text> : null}
      </View>
      <Text style={styles.note}>Tap "Change Role" to cycle customer → caretaker → admin.</Text>
      {users.map((user) => (
        <View key={user.id} style={styles.stack}>
          <ListRow left={`${user.name} · ${user.username}`} right={user.role} />
          <Text style={styles.note}>{user.email}</Text>
          <View style={styles.buttonRow}>
            <AppButton text="Change Role" variant="ghost" onPress={() => void cycleRole(user.id, user.role)} />
            <AppButton text="Delete" onPress={() => void removeUser(user.id)} />
          </View>
        </View>
      ))}
    </SectionCard>
  );
}

export function AdminPlantsScreen() {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [category, setCategory] = useState<'indoors' | 'outdoors'>('indoors');
  const [imageUrl, setImageUrl] = useState('');
  const [message, setMessage] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setPrice('');
    setStock('');
    setCategory('indoors');
    setImageUrl('');
  };

  useEffect(() => {
    const load = async () => {
      const res = await api.getPlants();
      if (res.success) {
        setPlants(res.data);
      }
    };
    void load();
  }, []);

  const reloadPlants = async () => {
    const res = await api.getPlants();
    if (res.success) {
      setPlants(res.data);
    }
  };

  const savePlant = async () => {
    const payload = {
      name: name.trim(),
      description: description.trim(),
      price: Number(price),
      stock: Number(stock),
      category,
      imageUrl: imageUrl.trim() || undefined,
    };
    if (!payload.name || !Number.isFinite(payload.price) || !Number.isFinite(payload.stock)) {
      setMessage('Name, price and stock are required.');
      return;
    }
    const res = editingId ? await api.updatePlant(editingId, payload) : await api.createPlant(payload);
    if (!res.success) {
      setMessage(res.message || 'Save failed');
      return;
    }
    setMessage(editingId ? 'Plant updated.' : 'Plant created.');
    resetForm();
    await reloadPlants();
  };

  const editPlant = (plant: (typeof plants)[number]) => {
    setEditingId(plant.id);
    setName(plant.name);
    setDescription(plant.description);
    setPrice(String(plant.price));
    setStock(String(plant.stock));
    setCategory(plant.category);
    setImageUrl(plant.imageUrl || '');
  };

  const removePlant = async (plantId: number) => {
    const res = await api.deletePlant(plantId);
    if (!res.success) {
      setMessage(res.message || 'Delete failed');
      return;
    }
    setMessage('Plant deleted.');
    await reloadPlants();
  };

  return (
    <SectionCard title="Manage Plants" subtitle="Create, edit and delete inventory">
      <View style={styles.adminForm}>
        <Text style={styles.sectionLabel}>{editingId ? `Edit Plant #${editingId}` : 'Add New Plant'}</Text>
        <AppInput value={name} onChangeText={setName} placeholder="Plant name" />
        <AppInput value={description} onChangeText={setDescription} placeholder="Description" />
        <AppInput value={price} onChangeText={setPrice} placeholder="Price" keyboardType="decimal-pad" />
        <AppInput value={stock} onChangeText={setStock} placeholder="Stock quantity" keyboardType="number-pad" />
        <AppInput value={imageUrl} onChangeText={setImageUrl} placeholder="Image URL (optional)" autoCapitalize="none" />
        <View style={styles.buttonRow}>
          <AppButton text={category === 'indoors' ? 'Category: Indoor' : 'Category: Outdoor'} variant="ghost" onPress={() => setCategory((prev) => (prev === 'indoors' ? 'outdoors' : 'indoors'))} />
          <AppButton text={editingId ? 'Update' : 'Create'} onPress={() => void savePlant()} />
        </View>
        {editingId ? <AppButton text="Cancel Edit" variant="ghost" onPress={resetForm} /> : null}
        {message ? <Text style={styles.note}>{message}</Text> : null}
      </View>
      {plants.map((plant) => (
        <View key={plant.id} style={styles.stack}>
          <ListRow key={plant.id} left={`${plant.id} · ${plant.name}`} right={`₹${plant.price} · Stock ${plant.stock}`} />
          <View style={styles.buttonRow}>
            <AppButton text="Edit" variant="ghost" onPress={() => editPlant(plant)} />
            <AppButton text="Delete" onPress={() => void removePlant(plant.id)} />
          </View>
        </View>
      ))}
    </SectionCard>
  );
}

function orderMatchesFilter(status: string, filter: 'all' | 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled') {
  if (filter === 'all') {
    return true;
  }
  return (status || '').toLowerCase() === filter;
}

export function AdminOrdersScreen({ navigation }: AdminOrdersProps) {
  const [orders, setOrders] = useState<Array<{ id: number; status: string; total: number; date: string; customerId: string }>>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'>('all');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setNotice('');
    const res = await api.getAdminOrders();
    if (res.success) {
      setOrders(res.data);
      if (res.data.length === 0) {
        setNotice('No customer orders yet.');
      }
    } else {
      setOrders([]);
      setLoadError(true);
      setNotice(res.message || 'Could not load orders. Check admin role and database policies.');
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadOrders();
    }, [loadOrders])
  );

  const filteredOrders = orders.filter((order) => orderMatchesFilter(order.status, filter));
  const emptyMessage = loadError
    ? null
    : orders.length === 0
      ? null
      : filteredOrders.length === 0
        ? 'No orders match this filter.'
        : null;

  const updateStatus = async (orderId: number, status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled') => {
    const res = await api.updateOrderStatus(orderId, status);
    if (!res.success) {
      Alert.alert('GreenGrow', res.message || 'Could not update order status.');
      return;
    }
    Alert.alert('GreenGrow', `Order #${orderId} set to ${status}.`);
    await loadOrders();
  };

  return (
    <SectionCard title="Admin Orders" subtitle="All customer orders">
      <View style={styles.buttonRow}>
        <AppButton text={loading ? 'Refreshing...' : 'Refresh'} variant="ghost" onPress={() => void loadOrders()} />
      </View>
      {notice ? <Text style={loadError ? styles.errorNotice : styles.notice}>{notice}</Text> : null}
      <View style={styles.filterWrap}>
        {(['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const).map((item) => (
          <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filterChip, filter === item ? styles.filterChipActive : undefined]}>
            <Text style={[styles.filterChipText, filter === item ? styles.filterChipTextActive : undefined]}>{item}</Text>
          </Pressable>
        ))}
      </View>
      {loading ? <Text style={styles.empty}>Loading orders...</Text> : null}
      {!loading && emptyMessage ? <Text style={styles.empty}>{emptyMessage}</Text> : null}
      {filteredOrders.map((order) => (
        <View key={order.id} style={styles.stack}>
          <Pressable onPress={() => navigation.navigate('OrderDetails', { orderId: `ORD-${order.id}` })}>
            <ListRow left={`#${order.id} · ${order.date}`} right={`${order.status} · ${formatRupee(order.total)}`} />
          </Pressable>
          <Text style={styles.note}>Customer: {order.customerId}</Text>
          <View style={styles.buttonRow}>
            <AppButton text="Confirm" variant="ghost" onPress={() => void updateStatus(order.id, 'confirmed')} />
            <AppButton text="Ship" variant="ghost" onPress={() => void updateStatus(order.id, 'shipped')} />
            <AppButton text="Deliver" onPress={() => void updateStatus(order.id, 'delivered')} />
          </View>
        </View>
      ))}
    </SectionCard>
  );
}

export function OrderDetailsScreen({ route, navigation }: OrderDetailsProps) {
  const { role } = useApp();
  const orderIdNum = Number(route.params.orderId.replace('ORD-', ''));
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [details, setDetails] = useState<{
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
  } | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!Number.isFinite(orderIdNum) || orderIdNum <= 0) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setStatusMessage('');
      const res = await api.getOrderDetails(orderIdNum);
      if (res.success) {
        setDetails(res.data);
      } else {
        setDetails(null);
        setStatusMessage(res.message || 'Could not load order details.');
      }
      setLoading(false);
    };
    void load();
  }, [orderIdNum]);

  if (loading) {
    return (
      <SectionCard title="Order Details" subtitle="Loading order details...">
        <Text style={styles.note}>Please wait.</Text>
      </SectionCard>
    );
  }

  if (!details) {
    return (
      <SectionCard title="Order Details" subtitle="Order not found">
        {statusMessage ? <Text style={styles.errorNotice}>{statusMessage}</Text> : null}
        <AppButton text="Back to Orders" variant="ghost" onPress={() => navigation.goBack()} />
      </SectionCard>
    );
  }

  const shipping = 50;
  const grandTotal = details.order.totalAmount + shipping;
  const statusOptions: Array<'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'> = [
    'pending',
    'confirmed',
    'shipped',
    'delivered',
    'cancelled',
  ];

  const updateStatus = async (nextStatus: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled') => {
    const res = await api.updateOrderStatus(details.order.id, nextStatus);
    if (!res.success) {
      setStatusMessage(res.message || 'Could not update status');
      return;
    }
    setStatusMessage(`Updated to ${nextStatus}.`);
    const refreshed = await api.getOrderDetails(details.order.id);
    if (refreshed.success) {
      setDetails(refreshed.data);
    }
  };

  return (
    <SectionCard title={`Order #${details.order.id}`} subtitle="Items, summary and delivery details">
      {details.items.map((item) => (
        <ListRow
          key={item.id}
          left={`${item.name} x${item.quantity}`}
          right={formatRupee(item.price * item.quantity)}
        />
      ))}
      <View style={styles.adminForm}>
        <ListRow left="Status" right={details.order.status} />
        <ListRow left="Date" right={details.order.orderDate.slice(0, 10)} />
        <ListRow left="Items Total" right={formatRupee(details.order.totalAmount)} />
        <ListRow left="Shipping" right={formatRupee(shipping)} />
        <ListRow left="Payment" right={details.order.paymentMethod === 'online' ? 'Online' : 'Cash on delivery'} />
        <ListRow left="Grand Total" right={formatRupee(grandTotal)} />
      </View>
      <Text style={styles.note}>Address: {details.order.deliveryAddress || 'Not provided'}</Text>
      {role === 'admin' ? (
        <View style={styles.adminForm}>
          <Text style={styles.sectionLabel}>Update Status</Text>
          <View style={styles.filterWrap}>
            {statusOptions.map((status) => (
              <Pressable
                key={status}
                onPress={() => void updateStatus(status)}
                style={[
                  styles.filterChip,
                  details.order.status.toLowerCase() === status ? styles.filterChipActive : undefined,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    details.order.status.toLowerCase() === status ? styles.filterChipTextActive : undefined,
                  ]}
                >
                  {status}
                </Text>
              </Pressable>
            ))}
          </View>
          {statusMessage ? <Text style={styles.note}>{statusMessage}</Text> : null}
        </View>
      ) : null}
      <AppButton text="Back to Orders" variant="ghost" onPress={() => navigation.goBack()} />
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  buttonRow: { flexDirection: 'row', gap: 8 },
  flex1: { flex: 1 },
  statsRow: { gap: 8 },
  adminForm: { gap: 8, borderWidth: 1, borderColor: theme.border, borderRadius: 12, padding: 10, backgroundColor: theme.surfaceAlt },
  sectionLabel: { color: theme.text, fontWeight: '700' },
  note: { color: theme.muted, fontSize: 12, lineHeight: 18 },
  notice: {
    color: theme.accentStrong,
    backgroundColor: theme.accentSoft,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '700',
  },
  errorNotice: {
    color: '#9b1c1c',
    backgroundColor: '#fdecec',
    borderWidth: 1,
    borderColor: '#f5c2c2',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '700',
  },
  filterWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  filterChip: { borderWidth: 1, borderColor: theme.border, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: theme.surfaceAlt },
  filterChipActive: { backgroundColor: theme.accent, borderColor: theme.accent },
  filterChipText: { color: theme.muted, fontSize: 11, fontWeight: '700' },
  filterChipTextActive: { color: '#fff' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: '#fff',
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  left: { color: theme.text, fontWeight: '800', fontSize: 14, flex: 1, marginRight: 8 },
  right: { color: theme.muted, fontSize: 12, fontWeight: '600' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 6 },
  total: { color: theme.text, fontSize: 16, fontWeight: '800' },
  empty: { color: theme.muted, fontWeight: '600' },
  chatUser: {
    alignSelf: 'flex-end',
    backgroundColor: theme.accent,
    borderRadius: 12,
    borderBottomRightRadius: 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    maxWidth: '84%',
  },
  chatBot: {
    alignSelf: 'flex-start',
    backgroundColor: theme.surfaceAlt,
    borderRadius: 12,
    borderBottomLeftRadius: 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    maxWidth: '90%',
    borderWidth: 1,
    borderColor: theme.border,
  },
  chatUserText: { color: '#fff', fontWeight: '500', lineHeight: 20 },
  chatBotText: { color: theme.text, fontWeight: '500', lineHeight: 20 },
});
