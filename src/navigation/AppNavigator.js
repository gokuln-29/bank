import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../context/AuthContext';
import { useBank } from '../context/UserContext';
import SkeletonLoader from '../components/SkeletonLoader';
import { useTheme } from '../theme/ThemeContext';
import AdminNavigator from './AdminNavigator';
import AuthNavigator from './AuthNavigator';
import UserNavigator from './UserNavigator';

function BootScreen() {
  const { theme } = useTheme();

  return (
    <SafeAreaView style={[styles.bootScreen, { backgroundColor: theme.colors.background }]}>
      <View style={styles.bootCopy}>
        <Text style={[theme.typography.hero, { color: theme.colors.text }]}>Lombard Odier</Text>
        <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>Securing your private banking workspace.</Text>
      </View>
      <View style={styles.bootSkeletons}>
        <SkeletonLoader height={180} />
        <SkeletonLoader height={88} />
        <SkeletonLoader height={88} />
      </View>
    </SafeAreaView>
  );
}

export default function AppNavigator() {
  const { theme, ready: themeReady } = useTheme();
  const { isReady } = useBank();
  const { status, user } = useAuth();

  if (!themeReady || !isReady || status === 'loading') {
    return <BootScreen />;
  }

  return (
    <NavigationContainer theme={theme.navigationTheme}>
      <StatusBar style={theme.statusBarStyle} />
      {status === 'authenticated' ? user?.role === 'admin' ? <AdminNavigator /> : <UserNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  bootCopy: {
    gap: 8,
  },
  bootScreen: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  bootSkeletons: {
    gap: 16,
    marginTop: 32,
  },
});
