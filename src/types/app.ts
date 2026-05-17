export type Role = 'guest' | 'customer' | 'caretaker' | 'admin';

export type RootStackParamList = {
  Auth: undefined;
  Home: undefined;
  Plants: undefined;
  PlantDetails: { plantId: number };
  CustomerDashboard: undefined;
  CaretakerDashboard: undefined;
  AdminDashboard: undefined;
  Wishlist: undefined;
  Orders: undefined;
  Cart: undefined;
  Assistant: undefined;
  Tasks: undefined;
  GrowthTracker: undefined;
  Users: undefined;
  AdminPlants: undefined;
  AdminOrders: undefined;
  OrderDetails: { orderId: string };
};

export type PlantCategory = 'indoors' | 'outdoors';

export type Plant = {
  id: number;
  name: string;
  description: string;
  price: number;
  category: PlantCategory;
  stock: number;
  imageUrl?: string;
};

export type Order = {
  id: string;
  status: string;
  total: number;
  date: string;
};

export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export type TaskItem = {
  id: string;
  title: string;
  when: string;
  status: TaskStatus;
};

export type GrowthMeasurement = {
  id: number;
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
  measuredAt: string;
};
