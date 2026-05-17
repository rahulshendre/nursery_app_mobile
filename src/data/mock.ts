import { Order, Plant, TaskItem } from '../types/app';

export const plants: Plant[] = [
  {
    id: 1,
    name: 'Snake Plant',
    description: 'Hardy indoor plant. Low water. Great for beginners.',
    price: 499,
    category: 'indoors',
    stock: 18,
  },
  {
    id: 2,
    name: 'Areca Palm',
    description: 'Air-purifying palm with bright green fronds.',
    price: 799,
    category: 'indoors',
    stock: 9,
  },
  {
    id: 3,
    name: 'Bougainvillea',
    description: 'Outdoor flowering favorite. Loves sunlight.',
    price: 649,
    category: 'outdoors',
    stock: 13,
  },
  {
    id: 4,
    name: 'Money Plant',
    description: 'Easy vine plant for desks and windows.',
    price: 299,
    category: 'indoors',
    stock: 24,
  },
];

export const orders: Order[] = [
  { id: 'ORD-1012', status: 'Delivered', total: 1298, date: '2026-04-21' },
  { id: 'ORD-1016', status: 'Packed', total: 799, date: '2026-04-26' },
];

export const tasks: TaskItem[] = [
  { id: 'T-201', title: 'Water indoor section', when: 'Today · 4:00 PM', status: 'pending' },
  { id: 'T-203', title: 'Check leaf spots', when: 'Tomorrow · 9:00 AM', status: 'in_progress' },
  { id: 'T-206', title: 'Fertilize pots row C', when: 'Wed · 8:30 AM', status: 'completed' },
];

export function formatRupee(value: number): string {
  return `₹${value.toFixed(2)}`;
}
