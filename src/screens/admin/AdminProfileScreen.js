import Ionicons from '@expo/vector-icons/Ionicons';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '../../components/Button';
import Card from '../../components/Card';
import { useAuth } from '../../context/AuthContext';
import { useBank } from '../../context/UserContext';
import { useTheme } from '../../theme/ThemeContext';
import { formatDate, formatPhone, getInitials } from '../../utils/formatters';

function MenuRow({ icon, label, hint, onPress }) {
  const { theme } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuRow, { opacity: pressed ? 0.6 : 1 }]}>
      <View style={[styles.menuIcon, { backgroundColor: theme.colors.goldSoft }]}>
        <Ionicons color={theme.colors.accent} name={icon} size={18} />
      </View>
      <View style={styles.menuCopy}>
        <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>{label}</Text>
        {hint ? <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>{hint}</Text> : null}
      </View>
      <Ionicons color={theme.colors.textMuted} name="chevron-forward" size={18} />
    </Pressable>
  );
}

export default function AdminProfileScreen() {
  const { logout, session, user } = useAuth();
  const { bankState } = useBank();
  const { resolvedMode, theme, toggleTheme } = useTheme();

  if (!user) {
    return null;
  }

  const clients = bankState?.users?.filter((item) => item.role === 'user') || [];
  const activeClients = clients.filter((client) => client.status === 'active').length;

  async function performLogout() {
    try {
      await logout();
    } catch (error) {
      if (Platform.OS === 'web') {
        window.alert('Unable to log out. Please try again.');
      } else {
        Alert.alert('Logout failed', 'Unable to log out. Please try again.');
      }
    }
  }

  function confirmLogout() {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('End your treasury control session?')) {
        performLogout();
      }
      return;
    }

    Alert.alert('Log out', 'End your treasury control session?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => performLogout() },
    ]);
  }

  function notImplemented(label) {
    if (Platform.OS === 'web') {
      window.alert(`${label}\n\nThis action is illustrative in the local demo build.`);
      return;
    }
    Alert.alert(label, 'This action is illustrative in the local demo build.');
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[theme.typography.title, { color: theme.colors.text }]}>Profile</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>Treasury operator details, access, and workspace preferences.</Text>
        </View>

        <Card>
          <View style={styles.profileHeader}>
            <View style={[styles.avatar, { backgroundColor: theme.colors.goldSoft, borderColor: theme.colors.accent }]}>
              <Text style={[theme.typography.section, { color: theme.colors.accent }]}>{getInitials(user.name)}</Text>
            </View>
            <View style={styles.profileSummary}>
              <Text style={[theme.typography.section, { color: theme.colors.text }]}>{user.name}</Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>{user.email}</Text>
              <View style={styles.badgeRow}>
                <View style={[styles.badge, { backgroundColor: `${theme.colors.success}22` }]}>
                  <Ionicons color={theme.colors.success} name="shield-checkmark" size={14} />
                  <Text style={[theme.typography.caption, { color: theme.colors.success, fontWeight: '600' }]}>Administrator</Text>
                </View>
                {user.title ? (
                  <View style={[styles.badge, { backgroundColor: theme.colors.badge }]}>
                    <Text style={[theme.typography.caption, { color: theme.colors.text }]}>{user.title}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>
        </Card>

        <Card>
          <View style={styles.sectionHeader}>
            <Ionicons color={theme.colors.accent} name="briefcase-outline" size={18} />
            <Text style={[theme.typography.section, { color: theme.colors.text }]}>Operator Details</Text>
          </View>
          <View style={styles.listWrap}>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Phone</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{formatPhone(user.phone)}</Text>
            </View>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Role</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>Treasury Administrator</Text>
            </View>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Session Started</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{session?.loggedInAt ? formatDate(session.loggedInAt) : '—'}</Text>
            </View>
          </View>
        </Card>

        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Clients</Text>
            <Text style={[theme.typography.metric, { color: theme.colors.text, marginTop: 6 }]}>{clients.length}</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Active</Text>
            <Text style={[theme.typography.metric, { color: theme.colors.text, marginTop: 6 }]}>{activeClients}</Text>
          </Card>
        </View>

        <Card>
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={[theme.typography.section, { color: theme.colors.text }]}>Dark Appearance</Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Current mode: {resolvedMode === 'dark' ? 'Dark' : 'Light'}</Text>
            </View>
            <Switch
              onValueChange={toggleTheme}
              thumbColor={resolvedMode === 'dark' ? theme.colors.accent : undefined}
              trackColor={{ false: theme.colors.borderStrong, true: `${theme.colors.accent}55` }}
              value={resolvedMode === 'dark'}
            />
          </View>
        </Card>

        <Card>
          <View style={styles.menuList}>
            <MenuRow icon="person-circle-outline" label="Edit Profile" hint="Update operator details" onPress={() => notImplemented('Edit Profile')} />
            <MenuRow icon="lock-closed-outline" label="Change Password" hint="Rotate admin password" onPress={() => notImplemented('Change Password')} />
            <MenuRow icon="shield-outline" label="Security Logs" hint="Recent sign-in activity" onPress={() => notImplemented('Security Logs')} />
            <MenuRow icon="notifications-outline" label="Notifications" hint="Alerts and approvals" onPress={() => notImplemented('Notifications')} />
            <MenuRow icon="help-circle-outline" label="Help & Support" hint="Contact platform support" onPress={() => notImplemented('Help & Support')} />
            <MenuRow icon="document-text-outline" label="Privacy Policy" hint="Compliance and data use" onPress={() => notImplemented('Privacy Policy')} />
            <MenuRow icon="information-circle-outline" label="About" hint="App version 1.0.0" onPress={() => notImplemented('About')} />
          </View>
        </Card>

        <Button icon="log-out-outline" onPress={confirmLogout} title="Logout" variant="danger" />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 2,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  badge: {
    alignItems: 'center',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  content: {
    gap: 20,
    padding: 24,
    paddingBottom: 40,
  },
  hero: {
    gap: 10,
  },
  listWrap: {
    gap: 14,
  },
  menuCopy: {
    flex: 1,
    gap: 2,
  },
  menuIcon: {
    alignItems: 'center',
    borderRadius: 999,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  menuList: {
    gap: 6,
  },
  menuRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
    paddingVertical: 12,
  },
  profileHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 16,
  },
  profileSummary: {
    flex: 1,
    gap: 2,
  },
  screen: {
    flex: 1,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  toggleCopy: {
    flex: 1,
    gap: 4,
  },
  toggleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
});
