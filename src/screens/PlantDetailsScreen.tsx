import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Alert, Image, StyleSheet, Text, View } from 'react-native';
import { AppButton, SectionCard } from '../components/common';
import { formatRupee } from '../data/mock';
import { useApp } from '../context/AppContext';
import { RootStackParamList } from '../types/app';
import { theme } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PlantDetails'>;

export function PlantDetailsScreen({ route, navigation }: Props) {
  const { plants, addToCart, toggleWishlist } = useApp();
  const notify = (message: string) => Alert.alert('GreenGrow', message);

  const plant = plants.find((item) => item.id === route.params.plantId) ?? plants[0];
  const [loadFailed, setLoadFailed] = useState(false);

  if (!plant) {
    return (
      <SectionCard title="Plant not found" subtitle="No plant data available right now.">
        <AppButton text="Back" variant="ghost" onPress={() => navigation.goBack()} />
      </SectionCard>
    );
  }

  return (
    <SectionCard title={plant.name} subtitle={plant.description}>
      <View style={styles.hero}>
        <Image
          source={plant.imageUrl && !loadFailed ? { uri: plant.imageUrl } : require('../../assets/leaf.png')}
          style={styles.heroImage}
          onError={() => setLoadFailed(true)}
        />
      </View>
      <View style={styles.rowMeta}>
        <Text style={styles.meta}>Category</Text>
        <Text style={styles.value}>{plant.category}</Text>
      </View>
      <View style={styles.rowMeta}>
        <Text style={styles.meta}>Stock</Text>
        <Text style={styles.value}>{plant.stock}</Text>
      </View>
      <View style={styles.rowMeta}>
        <Text style={styles.meta}>Price</Text>
        <Text style={styles.value}>{formatRupee(plant.price)}</Text>
      </View>
      <View style={styles.rowButtons}>
        <AppButton
          text="Add to cart"
          onPress={() => {
            void addToCart(plant.id, 1).then((res) => notify(res.message));
          }}
        />
        <AppButton
          text="Wishlist"
          variant="ghost"
          onPress={() => {
            void toggleWishlist(plant.id).then((res) => notify(res.message));
          }}
        />
        <AppButton text="Back" variant="ghost" onPress={() => navigation.goBack()} />
      </View>
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.surfaceAlt,
    paddingVertical: 12,
    alignItems: 'center',
  },
  heroImage: { width: 118, height: 118, resizeMode: 'contain' },
  rowMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingBottom: 8,
  },
  meta: { color: theme.muted, fontWeight: '600' },
  value: { color: theme.text, fontWeight: '700' },
  rowButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
