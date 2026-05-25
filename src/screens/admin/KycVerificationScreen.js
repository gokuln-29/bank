import Ionicons from '@expo/vector-icons/Ionicons';
import { useDeferredValue, useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import { useBank } from '../../context/UserContext';
import { signedKycUrl, supabaseEnabled } from '../../services/supabaseApi';
import { useTheme } from '../../theme/ThemeContext';
import { formatDate, getInitials } from '../../utils/formatters';

const FILTERS = [
  { key: 'pending', label: 'Pending' },
  { key: 'verified', label: 'Verified' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
];

function StatusPill({ status }) {
  const { theme } = useTheme();
  const palette = {
    verified: { bg: `${theme.colors.success}22`, fg: theme.colors.success, label: 'Verified' },
    pending:  { bg: `${theme.colors.warning}22`, fg: theme.colors.warning, label: 'Pending' },
    rejected: { bg: `${theme.colors.error}22`,   fg: theme.colors.error,   label: 'Rejected' },
  }[status] || { bg: theme.colors.badge, fg: theme.colors.textMuted, label: status };

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text style={[theme.typography.caption, { color: palette.fg, fontWeight: '600' }]}>{palette.label}</Text>
    </View>
  );
}

export default function KycVerificationScreen() {
  const { theme } = useTheme();
  const { bankState, reviewKyc } = useBank();
  const [filter, setFilter] = useState('pending');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [pendingAction, setPendingAction] = useState('');

  const clients = bankState?.users?.filter((item) => item.role === 'user') || [];
  const normalizedQuery = deferredQuery.trim().toLowerCase();

  const filteredClients = clients.filter((client) => {
    if (filter !== 'all' && client.kyc?.status !== filter) return false;
    if (!normalizedQuery) return true;
    return [client.name, client.email, client.kyc?.level].join(' ').toLowerCase().includes(normalizedQuery);
  });

  const selectedClient = clients.find((client) => client.id === selectedUserId);

  useEffect(() => {
    if (!selectedClient && filteredClients.length) {
      setSelectedUserId(filteredClients[0].id);
    }
  }, [filteredClients, selectedClient]);

  function notify(title, message) {
    if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  }

  async function openDocument(doc) {
    const path = doc.storage_path || doc.storagePath;
    if (!path) return;

    if (supabaseEnabled) {
      try {
        const url = await signedKycUrl(path);
        if (url) {
          if (Platform.OS === 'web') window.open(url, '_blank');
          else Linking.openURL(url).catch(() => notify('Open failed', 'Unable to open the document URL.'));
        }
      } catch (error) {
        notify('Open failed', error?.message || 'Unable to generate a signed URL.');
      }
      return;
    }

    notify('Mock document', `Local URI: ${path}`);
  }

  async function decide(status) {
    if (!selectedClient) return;
    try {
      setPendingAction(status);
      await reviewKyc({
        userId: selectedClient.id,
        status,
        notes: reviewerNotes.trim() || null,
        level: status === 'verified' ? 'Tier 2' : selectedClient.kyc?.level,
      });
      setReviewerNotes('');
    } catch (error) {
      notify('KYC update failed', error?.message || 'Please try again.');
    } finally {
      setPendingAction('');
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[theme.typography.title, { color: theme.colors.text }]}>KYC Verification</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
            Review and approve client identity documents. Decisions sync to the client dashboard immediately.
          </Text>
        </View>

        <Input icon="search-outline" onChangeText={setQuery} placeholder="Search by client, email, or tier" value={query} />

        <View style={styles.filterRow}>
          {FILTERS.map((entry) => (
            <Button
              fullWidth={false}
              key={entry.key}
              onPress={() => setFilter(entry.key)}
              size="sm"
              title={`${entry.label} ${entry.key !== 'all' ? `(${clients.filter((c) => c.kyc?.status === entry.key).length})` : ''}`.trim()}
              variant={filter === entry.key ? 'gold' : 'secondary'}
            />
          ))}
        </View>

        {filteredClients.length === 0 ? (
          <Card>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>No clients match this filter.</Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 6 }]}>
              Try a different status or widen the search.
            </Text>
          </Card>
        ) : null}

        {filteredClients.map((client, index) => {
          const isSelected = client.id === selectedClient?.id;
          return (
            <Animated.View entering={FadeInDown.delay(index * 40).duration(280)} key={client.id}>
              <Pressable onPress={() => setSelectedUserId(client.id)}>
                <View
                  style={[
                    styles.clientRow,
                    {
                      backgroundColor: theme.colors.card,
                      borderColor: isSelected ? theme.colors.accent : theme.colors.border,
                    },
                  ]}
                >
                  <View style={[styles.avatar, { backgroundColor: theme.colors.goldSoft }]}>
                    <Text style={[theme.typography.bodyStrong, { color: theme.colors.accent }]}>{getInitials(client.name)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>{client.name}</Text>
                    <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                      {client.email} • {client.kyc?.level || 'Tier 1'} • {client.kyc?.documents?.length || 0} docs
                    </Text>
                  </View>
                  <StatusPill status={client.kyc?.status} />
                </View>
              </Pressable>
            </Animated.View>
          );
        })}

        {selectedClient ? (
          <Card delay={60}>
            <View style={styles.sectionHeader}>
              <Ionicons color={theme.colors.accent} name="document-text-outline" size={18} />
              <Text style={[theme.typography.section, { color: theme.colors.text }]}>{selectedClient.name}</Text>
            </View>

            {selectedClient.kyc?.documents?.length ? (
              <View style={styles.docList}>
                {selectedClient.kyc.documents.map((doc) => (
                  <View key={doc.id} style={[styles.docRow, { borderColor: theme.colors.border }]}>
                    <View style={[styles.docIcon, { backgroundColor: theme.colors.cardMuted }]}>
                      <Ionicons color={theme.colors.accent} name="document-outline" size={18} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>
                        {doc.doc_type || doc.docType}
                      </Text>
                      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                        Uploaded {formatDate(doc.uploaded_at || doc.uploadedAt)}
                      </Text>
                    </View>
                    <Button fullWidth={false} onPress={() => openDocument(doc)} size="sm" title="View" variant="secondary" />
                  </View>
                ))}
              </View>
            ) : (
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 12 }]}>
                No documents on file yet for this client.
              </Text>
            )}

            <View style={{ height: 14 }} />
            <Input
              icon="create-outline"
              label="Reviewer notes"
              onChangeText={setReviewerNotes}
              placeholder="Optional notes for the audit trail"
              value={reviewerNotes}
            />

            <View style={styles.decisionRow}>
              <Button
                fullWidth={false}
                icon="checkmark-outline"
                loading={pendingAction === 'verified'}
                onPress={() => decide('verified')}
                size="sm"
                title="Approve"
                variant="gold"
              />
              <Button
                fullWidth={false}
                icon="close-outline"
                loading={pendingAction === 'rejected'}
                onPress={() => decide('rejected')}
                size="sm"
                title="Reject"
                variant="danger"
              />
              <Button
                fullWidth={false}
                icon="refresh-outline"
                loading={pendingAction === 'pending'}
                onPress={() => decide('pending')}
                size="sm"
                title="Mark pending"
                variant="secondary"
              />
            </View>
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', borderRadius: 999, height: 44, justifyContent: 'center', width: 44 },
  clientRow: { alignItems: 'center', borderRadius: 18, borderWidth: 1, flexDirection: 'row', gap: 12, marginBottom: 10, padding: 14 },
  content: { gap: 16, padding: 24, paddingBottom: 36 },
  decisionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  docIcon: { alignItems: 'center', borderRadius: 999, height: 36, justifyContent: 'center', width: 36 },
  docList: { gap: 10, marginTop: 12 },
  docRow: { alignItems: 'center', borderRadius: 14, borderWidth: 1, flexDirection: 'row', gap: 12, padding: 12 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hero: { gap: 10 },
  pill: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  screen: { flex: 1 },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', gap: 10, marginBottom: 6 },
});
