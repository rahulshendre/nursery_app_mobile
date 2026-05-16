import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { ActionCard, SectionCard } from '../components/common';
import { theme } from '../theme/theme';
import { RootStackParamList } from '../types/app';

type CustomerProps = NativeStackScreenProps<RootStackParamList, 'CustomerDashboard'>;
type CareProps = NativeStackScreenProps<RootStackParamList, 'CaretakerDashboard'>;
type AdminProps = NativeStackScreenProps<RootStackParamList, 'AdminDashboard'>;

export function CustomerDashboardScreen({ navigation }: CustomerProps) {
  return (
    <View style={styles.wrap}>
      <SectionCard title="Welcome, Customer" subtitle="Signed in as customer.">
        <View style={styles.ribbon}>
          <Text style={styles.ribbonText}>Shop, wishlist and track orders in one flow.</Text>
        </View>
        <View style={styles.grid}>
          <View style={styles.cardSlot}>
            <ActionCard icon="🌱" title="Browse plants" subtitle="Shop catalog" onPress={() => navigation.navigate('Plants')} />
          </View>
          <View style={styles.cardSlot}>
            <ActionCard icon="💚" title="Wishlist" subtitle="Saved plants" onPress={() => navigation.navigate('Wishlist')} />
          </View>
          <View style={styles.cardSlot}>
            <ActionCard icon="🛒" title="Orders" subtitle="Track purchases" onPress={() => navigation.navigate('Orders')} />
          </View>
          <View style={styles.cardSlot}>
            <ActionCard icon="🧺" title="Cart" subtitle="Checkout list" onPress={() => navigation.navigate('Cart')} />
          </View>
          <View style={styles.cardSlot}>
            <ActionCard icon="🤖" title="Plant assistant" subtitle="AI care tips" onPress={() => navigation.navigate('Assistant')} />
          </View>
        </View>
      </SectionCard>
    </View>
  );
}

export function CaretakerDashboardScreen({ navigation }: CareProps) {
  return (
    <View style={styles.wrap}>
      <SectionCard title="Welcome, Caretaker" subtitle="Signed in as caretaker.">
        <View style={styles.ribbon}>
          <Text style={styles.ribbonText}>Daily ops: tasks + growth tracking.</Text>
        </View>
        <View style={styles.grid}>
          <View style={styles.cardSlot}>
            <ActionCard icon="✅" title="Care tasks" subtitle="Schedule & complete work" onPress={() => navigation.navigate('Tasks')} />
          </View>
          <View style={styles.cardSlot}>
            <ActionCard icon="📈" title="Growth tracker" subtitle="Measurements & health" onPress={() => navigation.navigate('GrowthTracker')} />
          </View>
          <View style={styles.cardSlot}>
            <ActionCard icon="🌿" title="Plants" subtitle="Browse nursery" onPress={() => navigation.navigate('Plants')} />
          </View>
        </View>
      </SectionCard>
    </View>
  );
}

export function AdminDashboardScreen({ navigation }: AdminProps) {
  return (
    <View style={styles.wrap}>
      <SectionCard title="Welcome, Admin" subtitle="Administrator access.">
        <View style={styles.ribbon}>
          <Text style={styles.ribbonText}>Control users, inventory, orders and tasks.</Text>
        </View>
        <View style={styles.grid}>
          <View style={styles.cardSlot}>
            <ActionCard icon="👥" title="Users" subtitle="Manage users" onPress={() => navigation.navigate('Users')} />
          </View>
          <View style={styles.cardSlot}>
            <ActionCard icon="🌿" title="Plants" subtitle="Manage inventory" onPress={() => navigation.navigate('AdminPlants')} />
          </View>
          <View style={styles.cardSlot}>
            <ActionCard icon="🧾" title="Orders" subtitle="View customer orders" onPress={() => navigation.navigate('AdminOrders')} />
          </View>
          <View style={styles.cardSlot}>
            <ActionCard icon="📋" title="Tasks" subtitle="Assign care tasks" onPress={() => navigation.navigate('Tasks')} />
          </View>
        </View>
      </SectionCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  ribbon: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    backgroundColor: theme.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  ribbonText: { color: theme.accentStrong, fontSize: 12, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  cardSlot: { width: '48.5%' },
});
