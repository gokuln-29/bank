import Ionicons from '@expo/vector-icons/Ionicons';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '../../components/Button';
import Card from '../../components/Card';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/ThemeContext';
import { formatDate, formatPhone, formatStatus, getInitials } from '../../utils/formatters';

function KycBadge({ status }) {
  const { theme } = useTheme();
  const palette = {
    verified: { bg: `${theme.colors.success}22`, fg: theme.colors.success, icon: 'shield-checkmark', label: 'KYC Verified' },
    pending: { bg: `${theme.colors.warning}22`, fg: theme.colors.warning, icon: 'time-outline', label: 'KYC Pending' },
    rejected: { bg: `${theme.colors.error}22`, fg: theme.colors.error, icon: 'close-circle-outline', label: 'KYC Rejected' },
  }[status] || { bg: theme.colors.badge, fg: theme.colors.textMuted, icon: 'help-circle-outline', label: 'KYC Unknown' };

  return (
    <View style={[styles.kycBadge, { backgroundColor: palette.bg }]}>
      <Ionicons color={palette.fg} name={palette.icon} size={14} />
      <Text style={[theme.typography.caption, { color: palette.fg, fontWeight: '600' }]}>{palette.label}</Text>
    </View>
  );
}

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

export default function ProfileScreen({ navigation }) {
  const { logout, session, user } = useAuth();
  const { resolvedMode, theme, toggleTheme } = useTheme();

  if (!user) {
    return null;
  }

  const kyc = user.kyc || { status: 'pending', level: 'Tier 1', verifiedAt: null, panMasked: '----', aadhaarMasked: '----' };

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
      if (typeof window !== 'undefined' && window.confirm('Are you sure you want to log out of your private banking session?')) {
        performLogout();
      }
      return;
    }

    Alert.alert('Log out', 'Are you sure you want to end this private banking session?', [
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
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>Review your private banking details, security posture, and interface preferences.</Text>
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
                <KycBadge status={kyc.status} />
                <View style={[styles.tierBadge, { backgroundColor: theme.colors.badge }]}>
                  <Text style={[theme.typography.caption, { color: theme.colors.text }]}>{kyc.level}</Text>
                </View>
              </View>
            </View>
          </View>
        </Card>

        <Card>
          <View style={styles.sectionHeader}>
            <Ionicons color={theme.colors.accent} name="shield-checkmark-outline" size={18} />
            <Text style={[theme.typography.section, { color: theme.colors.text }]}>KYC Verification</Text>
          </View>
          <View style={styles.listWrap}>
            <View style={styles.kycRow}>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Status</Text>
              <KycBadge status={kyc.status} />
            </View>
            <View style={styles.kycRow}>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Verification Level</Text>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>{kyc.level}</Text>
            </View>
            <View style={styles.kycRow}>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Verified On</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{kyc.verifiedAt ? formatDate(kyc.verifiedAt) : 'Awaiting review'}</Text>
            </View>
            <View style={styles.kycRow}>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>PAN</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{kyc.panMasked}</Text>
            </View>
            <View style={styles.kycRow}>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Aadhaar</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{kyc.aadhaarMasked}</Text>
            </View>
            <Button
              icon="document-text-outline"
              onPress={() => navigation.navigate('Kyc')}
              size="sm"
              title={kyc.status === 'verified' ? 'Manage KYC documents' : 'Complete KYC'}
            />
            {kyc.documents?.length ? (
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                {kyc.documents.length} document{kyc.documents.length === 1 ? '' : 's'} on file
              </Text>
            ) : null}
          </View>
        </Card>

        <Card>
          <View style={styles.listWrap}>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Phone</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{formatPhone(user.phone)}</Text>
            </View>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Relationship Manager</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{user.relationshipManager}</Text>
            </View>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Status</Text>
              <Text style={[theme.typography.bodyStrong, { color: user.status === 'active' ? theme.colors.success : theme.colors.error }]}>{formatStatus(user.status)}</Text>
            </View>
          </View>
        </Card>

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
          <View style={[styles.infoDivider, { backgroundColor: theme.colors.border }]} />
          <View style={styles.listWrap}>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Remember Me</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{session?.rememberMe ? 'Enabled' : 'Disabled'}</Text>
            </View>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Biometrics</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{user.security.biometricsEnabled ? 'Ready' : 'Unavailable'}</Text>
            </View>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Temporary Access Code</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{user.security.tempAccessCode || 'None issued'}</Text>
            </View>
          </View>
        </Card>

        <Card>
          <View style={styles.menuList}>
            <MenuRow icon="person-circle-outline" label="Edit Profile" hint="Update name, contact, address" onPress={() => notImplemented('Edit Profile')} />
            <MenuRow icon="lock-closed-outline" label="Change Password" hint="Rotate your sign-in password" onPress={() => notImplemented('Change Password')} />
            <MenuRow icon="notifications-outline" label="Notifications" hint="Alerts, statements, and offers" onPress={() => notImplemented('Notifications')} />
            <MenuRow icon="help-circle-outline" label="Help & Support" hint="Chat with your advisor" onPress={() => notImplemented('Help & Support')} />
            <MenuRow icon="document-text-outline" label="Privacy Policy" hint="How we protect your data" onPress={() => notImplemented('Privacy Policy')} />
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
  infoDivider: {
    height: 1,
    marginVertical: 18,
  },
  kycBadge: {
    alignItems: 'center',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  kycRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  tierBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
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
