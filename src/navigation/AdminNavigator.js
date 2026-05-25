import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AddUserScreen from '../screens/admin/AddUserScreen';
import AdminDashboard from '../screens/admin/AdminDashboard';
import AdminProfileScreen from '../screens/admin/AdminProfileScreen';
import KycVerificationScreen from '../screens/admin/KycVerificationScreen';
import SendMoneyScreen from '../screens/admin/SendMoneyScreen';
import TransactionLogsScreen from '../screens/admin/TransactionLogsScreen';
import UserDetailScreen from '../screens/admin/UserDetailScreen';
import { useTheme } from '../theme/ThemeContext';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function getTabIcon(name, focused) {
  const icons = {
    Dashboard: focused ? 'grid' : 'grid-outline',
    Kyc: focused ? 'shield-checkmark' : 'shield-checkmark-outline',
    Logs: focused ? 'document-text' : 'document-text-outline',
    Profile: focused ? 'person-circle' : 'person-circle-outline',
    SendMoney: focused ? 'paper-plane' : 'paper-plane-outline',
  };

  return icons[name];
}

function AdminTabs() {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.tabBarActive,
        tabBarInactiveTintColor: theme.colors.tabBarInactive,
        tabBarIcon: ({ color, focused, size }) => (
          <Ionicons color={color} name={getTabIcon(route.name, focused)} size={size} />
        ),
        tabBarLabelStyle: {
          fontFamily: theme.fontFamilies.medium,
          fontSize: 12,
        },
        tabBarStyle: {
          backgroundColor: theme.colors.tabBar,
          borderTopColor: theme.colors.tabBarBorder,
          height: 78,
          paddingBottom: 10,
          paddingTop: 10,
        },
      })}
    >
      <Tab.Screen component={AdminDashboard} name="Dashboard" />
      <Tab.Screen component={SendMoneyScreen} name="SendMoney" options={{ title: 'Send Money' }} />
      <Tab.Screen component={KycVerificationScreen} name="Kyc" options={{ title: 'KYC' }} />
      <Tab.Screen component={TransactionLogsScreen} name="Logs" />
      <Tab.Screen component={AdminProfileScreen} name="Profile" />
    </Tab.Navigator>
  );
}

export default function AdminNavigator() {
  const { theme } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        contentStyle: { backgroundColor: theme.colors.background },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.text,
        headerTitleStyle: {
          color: theme.colors.text,
          fontFamily: theme.fontFamilies.semiBold,
        },
      }}
    >
      <Stack.Screen component={AdminTabs} name="AdminTabs" options={{ headerShown: false }} />
      <Stack.Screen component={UserDetailScreen} name="UserDetail" options={{ title: 'Client Detail' }} />
      <Stack.Screen component={AddUserScreen} name="AddUser" options={{ title: 'Onboard Client' }} />
    </Stack.Navigator>
  );
}
