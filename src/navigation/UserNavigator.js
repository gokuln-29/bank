import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AccountsScreen from '../screens/user/AccountsScreen';
import HomeScreen from '../screens/user/HomeScreen';
import KycScreen from '../screens/user/KycScreen';
import ProfileScreen from '../screens/user/ProfileScreen';
import TransactionsScreen from '../screens/user/TransactionsScreen';
import { useTheme } from '../theme/ThemeContext';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function getTabIcon(name, focused) {
  const icons = {
    Accounts: focused ? 'wallet' : 'wallet-outline',
    Home: focused ? 'home' : 'home-outline',
    Profile: focused ? 'person-circle' : 'person-circle-outline',
    Transactions: focused ? 'swap-horizontal' : 'swap-horizontal-outline',
  };

  return icons[name];
}

function UserTabs() {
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
      <Tab.Screen component={HomeScreen} name="Home" />
      <Tab.Screen component={AccountsScreen} name="Accounts" />
      <Tab.Screen component={TransactionsScreen} name="Transactions" />
      <Tab.Screen component={ProfileScreen} name="Profile" />
    </Tab.Navigator>
  );
}

export default function UserNavigator() {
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
      <Stack.Screen component={UserTabs} name="UserTabs" options={{ headerShown: false }} />
      <Stack.Screen component={KycScreen} name="Kyc" options={{ title: 'KYC Verification' }} />
    </Stack.Navigator>
  );
}
