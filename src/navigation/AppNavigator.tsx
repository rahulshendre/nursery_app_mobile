import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator, NativeStackScreenProps } from '@react-navigation/native-stack';
import { ComponentType } from 'react';
import { Text, View } from 'react-native';
import { AppButton, SectionCard } from '../components/common';
import { ScreenShell } from '../components/ScreenShell';
import { useApp } from '../context/AppContext';
import { theme } from '../theme/theme';
import { Role, RootStackParamList } from '../types/app';
import { AdminDashboardScreen, CaretakerDashboardScreen, CustomerDashboardScreen } from '../screens/DashboardScreens';
import { AuthScreen } from '../screens/AuthScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { PlantDetailsScreen } from '../screens/PlantDetailsScreen';
import { PlantsScreen } from '../screens/PlantsScreen';
import {
  AdminOrdersScreen,
  AdminPlantsScreen,
  AssistantScreen,
  CartScreen,
  GrowthTrackerScreen,
  OrderDetailsScreen,
  OrdersScreen,
  TasksScreen,
  UsersScreen,
  WishlistScreen,
} from '../screens/FeatureScreens';

const Stack = createNativeStackNavigator<RootStackParamList>();

function withShell<RouteName extends keyof RootStackParamList>(
  ScreenComponent: ComponentType<NativeStackScreenProps<RootStackParamList, RouteName>>,
  allowedRoles: Role[]
) {
  return function WrappedScreen(props: NativeStackScreenProps<RootStackParamList, RouteName>) {
    const { role } = useApp();
    const isAllowed = allowedRoles.includes(role);
    if (!isAllowed) {
      return (
        <ScreenShell>
          <SectionCard title="Access denied" subtitle={`Role "${role}" cannot open this section.`}>
            <View style={{ gap: 10 }}>
              <Text style={{ color: theme.muted }}>Use your role dashboard to access allowed pages.</Text>
              <AppButton text="Go home" variant="ghost" onPress={() => props.navigation.navigate('Home')} />
            </View>
          </SectionCard>
        </ScreenShell>
      );
    }
    return (
      <ScreenShell>
        <ScreenComponent {...props} />
      </ScreenShell>
    );
  };
}

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Auth">
        <Stack.Screen name="Auth" component={withShell(AuthScreen, ['guest', 'customer', 'caretaker', 'admin'])} />
        <Stack.Screen name="Home" component={withShell(HomeScreen, ['guest', 'customer', 'caretaker', 'admin'])} />
        <Stack.Screen name="Plants" component={withShell(PlantsScreen, ['guest', 'customer', 'caretaker', 'admin'])} />
        <Stack.Screen
          name="PlantDetails"
          component={withShell(PlantDetailsScreen, ['guest', 'customer', 'caretaker', 'admin'])}
        />
        <Stack.Screen name="CustomerDashboard" component={withShell(CustomerDashboardScreen, ['customer'])} />
        <Stack.Screen name="CaretakerDashboard" component={withShell(CaretakerDashboardScreen, ['caretaker'])} />
        <Stack.Screen name="AdminDashboard" component={withShell(AdminDashboardScreen, ['admin'])} />
        <Stack.Screen name="Wishlist" component={withShell(WishlistScreen, ['customer'])} />
        <Stack.Screen name="Orders" component={withShell(OrdersScreen, ['customer'])} />
        <Stack.Screen name="Cart" component={withShell(CartScreen, ['customer'])} />
        <Stack.Screen name="Assistant" component={withShell(AssistantScreen, ['customer'])} />
        <Stack.Screen name="Tasks" component={withShell(TasksScreen, ['caretaker', 'admin'])} />
        <Stack.Screen name="GrowthTracker" component={withShell(GrowthTrackerScreen, ['caretaker'])} />
        <Stack.Screen name="Users" component={withShell(UsersScreen, ['admin'])} />
        <Stack.Screen name="AdminPlants" component={withShell(AdminPlantsScreen, ['admin'])} />
        <Stack.Screen name="AdminOrders" component={withShell(AdminOrdersScreen, ['admin'])} />
        <Stack.Screen
          name="OrderDetails"
          component={withShell(OrderDetailsScreen, ['customer', 'admin'])}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
