import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { RootStackParamList } from '../types/app';
import { BrandHeader } from './common';
import { theme } from '../theme/theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ScreenShell({ children }: { children: ReactNode }) {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const { role, logout } = useApp();
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);
  const navigateDashboard = () => {
    switch (role) {
      case 'admin':
        navigation.navigate('AdminDashboard');
        return;
      case 'caretaker':
        navigation.navigate('CaretakerDashboard');
        return;
      case 'customer':
        navigation.navigate('CustomerDashboard');
        return;
      case 'guest':
        navigation.navigate('Home');
        return;
      default: {
        const neverRole: never = role;
        throw new Error(`Unhandled role ${neverRole}`);
      }
    }
  };

  const activeTab: 'Home' | 'Plants' | 'Dashboard' | 'Auth' =
    route.name === 'Home'
      ? 'Home'
      : route.name === 'Plants' || route.name === 'PlantDetails'
        ? 'Plants'
        : route.name === 'Auth'
          ? 'Auth'
          : 'Dashboard';

  return (
    <SafeAreaView style={styles.safe}>
      <BrandHeader roleLabel={roleLabel} />
      <ScrollView contentContainerStyle={styles.page}>{children}</ScrollView>
      <View style={styles.footerNav}>
        <Pressable onPress={() => navigation.navigate('Home')}>
          <Text style={[styles.footerLink, activeTab === 'Home' ? styles.footerLinkActive : undefined]}>Home</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate('Plants')}>
          <Text style={[styles.footerLink, activeTab === 'Plants' ? styles.footerLinkActive : undefined]}>Plants</Text>
        </Pressable>
        <Pressable onPress={navigateDashboard}>
          <Text style={[styles.footerLink, activeTab === 'Dashboard' ? styles.footerLinkActive : undefined]}>
            Dashboard
          </Text>
        </Pressable>
        {role === 'guest' ? (
          <Pressable onPress={() => navigation.navigate('Auth')}>
            <Text style={[styles.footerLink, activeTab === 'Auth' ? styles.footerLinkActive : undefined]}>Login</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => {
              void logout();
              navigation.navigate('Auth');
            }}
          >
            <Text style={styles.footerLink}>Logout</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg, paddingTop: 8, paddingBottom: 8 },
  page: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 36, gap: 10 },
  footerNav: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: theme.border,
    backgroundColor: theme.surface,
    paddingVertical: 12,
    marginHorizontal: 12,
    marginBottom: 10,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  footerLink: { color: theme.muted, fontWeight: '700', fontSize: 13 },
  footerLinkActive: { color: theme.accent, textDecorationLine: 'underline' },
});
