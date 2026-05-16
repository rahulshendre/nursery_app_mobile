import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton, AppInput, PlantCard, SectionCard } from '../components/common';
import { useApp } from '../context/AppContext';
import { RootStackParamList } from '../types/app';
import { theme } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Plants'>;

export function PlantsScreen({ navigation }: Props) {
  const { plants, role, addToCart, toggleWishlist, wishlist } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | 'indoors' | 'outdoors'>('all');
  const notify = (message: string) => Alert.alert('GreenGrow', message);

  const filtered = useMemo(
    () =>
      plants.filter((plant) => {
        const inSearch = plant.name.toLowerCase().includes(search.trim().toLowerCase());
        if (!inSearch) {
          return false;
        }
        if (category === 'all') {
          return true;
        }
        if (category === 'indoors') {
          return plant.category === 'indoors';
        }
        return plant.category === 'outdoors';
      }),
    [plants, search, category]
  );

  return (
    <SectionCard title="Plant Catalog" subtitle="Fresh picks with stock. Prices in ₹.">
      <AppInput value={search} onChangeText={setSearch} placeholder="Search plants..." />
      <View style={styles.filterRow}>
        {(['all', 'indoors', 'outdoors'] as const).map((item) => (
          <Pressable
            key={item}
            onPress={() => setCategory(item)}
            style={[styles.filterChip, category === item ? styles.filterChipActive : undefined]}
          >
            <Text style={[styles.filterChipText, category === item ? styles.filterChipTextActive : undefined]}>
              {item === 'all' ? 'All' : item === 'indoors' ? 'Indoor' : 'Outdoor'}
            </Text>
          </Pressable>
        ))}
      </View>
      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No plant found</Text>
          <Text style={styles.emptySub}>Try another search term.</Text>
        </View>
      ) : (
        filtered.map((plant) => {
          const inWishlist = wishlist.includes(plant.id);
          return (
            <View key={plant.id}>
              <PlantCard plant={plant} onPress={() => navigation.navigate('PlantDetails', { plantId: plant.id })} />
              {role === 'customer' ? (
                <View style={styles.actionsRow}>
                  <View style={styles.actionHalf}>
                    <AppButton
                      text={inWishlist ? 'Remove Wishlist' : 'Add Wishlist'}
                      onPress={() => {
                        void toggleWishlist(plant.id).then((res) => notify(res.message));
                      }}
                    />
                  </View>
                  <View style={styles.actionHalf}>
                    <AppButton
                      text="Add to Cart"
                      variant="ghost"
                      onPress={() => {
                        void addToCart(plant.id).then((res) => notify(res.message));
                      }}
                    />
                  </View>
                </View>
              ) : null}
            </View>
          );
        })
      )}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: 'row', gap: 8, marginTop: 2, marginBottom: 8 },
  filterChip: {
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surfaceAlt,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  filterChipActive: { backgroundColor: theme.accent, borderColor: theme.accent },
  filterChipText: { color: theme.muted, fontWeight: '700', fontSize: 12 },
  filterChipTextActive: { color: '#fff' },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: -2, marginBottom: 12 },
  actionHalf: { flex: 1 },
  empty: {
    backgroundColor: theme.surfaceAlt,
    borderColor: theme.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyTitle: { color: theme.text, fontWeight: '700', marginBottom: 4 },
  emptySub: { color: theme.muted, fontSize: 13 },
});
