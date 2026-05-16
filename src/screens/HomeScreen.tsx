import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image, StyleSheet, Text, View } from 'react-native';
import { AppButton, PlantCard, SectionCard } from '../components/common';
import { useApp } from '../context/AppContext';
import { RootStackParamList } from '../types/app';
import { theme } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  const { plants } = useApp();
  const heroPlant = plants[0];

  return (
    <View style={styles.wrap}>
      <SectionCard title="Delivering Plants, Delivering Happiness" subtitle="Plant pleasure · indoor & more">
        <View style={styles.heroImageWrap}>
          <Image
            source={heroPlant?.imageUrl ? { uri: heroPlant.imageUrl } : require('../../assets/leaf.png')}
            style={styles.heroImage}
          />
        </View>
        <View style={styles.row}>
          <View style={styles.buttonHalf}>
            <AppButton text="Shop now" onPress={() => navigation.navigate('Plants')} />
          </View>
          <View style={styles.buttonHalf}>
            <AppButton text="Customer" variant="ghost" onPress={() => navigation.navigate('CustomerDashboard')} />
          </View>
        </View>
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>{plants.length}</Text>
            <Text style={styles.heroStatLabel}>Plants</Text>
          </View>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>24x7</Text>
            <Text style={styles.heroStatLabel}>Care Support</Text>
          </View>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>3 Roles</Text>
            <Text style={styles.heroStatLabel}>Role Access</Text>
          </View>
        </View>
      </SectionCard>

      <Text style={styles.heading}>Featured Plants</Text>
      {plants.slice(0, 2).map((plant) => (
        <PlantCard key={plant.id} plant={plant} onPress={() => navigation.navigate('PlantDetails', { plantId: plant.id })} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  heroImageWrap: {
    width: '100%',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: '#eef2ea',
    paddingVertical: 10,
  },
  heroImage: { width: 120, height: 120, resizeMode: 'contain' },
  row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  buttonHalf: { flex: 1, minWidth: 130 },
  heroStats: { flexDirection: 'row', gap: 8, marginTop: 4 },
  heroStat: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    backgroundColor: '#fff',
    paddingVertical: 8,
    alignItems: 'center',
  },
  heroStatValue: { color: theme.accentStrong, fontWeight: '900', fontSize: 14 },
  heroStatLabel: { color: theme.muted, fontSize: 11, fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '700', color: theme.text, marginVertical: 4 },
});
