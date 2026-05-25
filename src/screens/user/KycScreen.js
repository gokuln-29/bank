import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '../../components/Button';
import Card from '../../components/Card';
import { useAuth } from '../../context/AuthContext';
import { useBank } from '../../context/UserContext';
import { useTheme } from '../../theme/ThemeContext';
import { formatDate } from '../../utils/formatters';

const DOC_TYPES = [
  { key: 'pan', label: 'PAN card', icon: 'card-outline' },
  { key: 'aadhaar', label: 'Aadhaar', icon: 'finger-print-outline' },
  { key: 'passport', label: 'Passport', icon: 'airplane-outline' },
  { key: 'address_proof', label: 'Address proof', icon: 'home-outline' },
];

function StatusPill({ status }) {
  const { theme } = useTheme();
  const palette = {
    verified: { bg: `${theme.colors.success}22`, fg: theme.colors.success, label: 'Verified' },
    pending:  { bg: `${theme.colors.warning}22`, fg: theme.colors.warning, label: 'Pending review' },
    rejected: { bg: `${theme.colors.error}22`,   fg: theme.colors.error,   label: 'Rejected' },
  }[status] || { bg: theme.colors.badge, fg: theme.colors.textMuted, label: 'Unknown' };

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text style={[theme.typography.caption, { color: palette.fg, fontWeight: '600' }]}>{palette.label}</Text>
    </View>
  );
}

export default function KycScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { submitKycDocument } = useBank();
  const [selectedDocType, setSelectedDocType] = useState('pan');
  const [isUploading, setIsUploading] = useState(false);
  const [recentUpload, setRecentUpload] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  if (!user) {
    return null;
  }

  const kyc = user.kyc || { status: 'pending', documents: [] };

  function notify(title, message) {
    if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  }

  async function handlePickAndUpload() {
    setErrorMessage('');

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        notify('Permission required', 'Allow photo library access to upload KYC documents.');
        return;
      }

      const pick = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
      });

      if (pick.canceled || !pick.assets?.length) {
        return;
      }

      const asset = pick.assets[0];
      setIsUploading(true);

      await submitKycDocument({
        userId: user.id,
        docType: selectedDocType,
        fileUri: asset.uri,
        fileName: asset.fileName || `${selectedDocType}-${Date.now()}.jpg`,
        mimeType: asset.mimeType || 'image/jpeg',
      });

      setRecentUpload({ docType: selectedDocType, uploadedAt: new Date().toISOString() });
    } catch (error) {
      setErrorMessage(error?.message || 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[theme.typography.title, { color: theme.colors.text }]}>KYC verification</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
            Upload identity and address documents. Your relationship manager reviews and updates the status here.
          </Text>
        </View>

        <Card>
          <View style={styles.statusRow}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Current status</Text>
              <View style={styles.statusInline}>
                <StatusPill status={kyc.status} />
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>{kyc.level || 'Tier 1'}</Text>
              </View>
              {kyc.verifiedAt ? (
                <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                  Verified on {formatDate(kyc.verifiedAt)}
                </Text>
              ) : null}
            </View>
            <Ionicons color={theme.colors.accent} name="shield-checkmark-outline" size={40} />
          </View>
        </Card>

        <Card delay={60}>
          <Text style={[theme.typography.section, { color: theme.colors.text }]}>Upload a new document</Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 6 }]}>
            Choose the document type, then pick a photo from your library. Files are stored privately in your KYC vault.
          </Text>

          <View style={styles.docGrid}>
            {DOC_TYPES.map((doc) => {
              const isSelected = selectedDocType === doc.key;
              return (
                <Pressable
                  key={doc.key}
                  onPress={() => setSelectedDocType(doc.key)}
                  style={[
                    styles.docTile,
                    {
                      backgroundColor: isSelected ? theme.colors.goldSoft : theme.colors.cardMuted,
                      borderColor: isSelected ? theme.colors.accent : theme.colors.border,
                    },
                  ]}
                >
                  <Ionicons color={isSelected ? theme.colors.accent : theme.colors.textMuted} name={doc.icon} size={20} />
                  <Text style={[theme.typography.bodyStrong, { color: isSelected ? theme.colors.accent : theme.colors.text }]}>
                    {doc.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {errorMessage ? (
            <View style={[styles.errorBanner, { backgroundColor: `${theme.colors.error}12` }]}>
              <Ionicons color={theme.colors.error} name="alert-circle-outline" size={18} />
              <Text style={[theme.typography.caption, { color: theme.colors.error, flex: 1 }]}>{errorMessage}</Text>
            </View>
          ) : null}

          <Button
            icon="cloud-upload-outline"
            loading={isUploading}
            onPress={handlePickAndUpload}
            style={{ marginTop: 16 }}
            title={isUploading ? 'Uploading…' : 'Select photo & upload'}
          />
        </Card>

        {recentUpload ? (
          <Animated.View entering={ZoomIn.duration(320)}>
            <Card style={{ backgroundColor: `${theme.colors.success}10` }}>
              <View style={styles.statusInline}>
                <Ionicons color={theme.colors.success} name="checkmark-circle-outline" size={20} />
                <Text style={[theme.typography.body, { color: theme.colors.success, flex: 1 }]}>
                  {DOC_TYPES.find((doc) => doc.key === recentUpload.docType)?.label} uploaded. The compliance team will review it shortly.
                </Text>
              </View>
            </Card>
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeInDown.delay(100).duration(320)}>
          <Card>
            <Text style={[theme.typography.section, { color: theme.colors.text }]}>Submitted documents</Text>
            {kyc.documents?.length ? (
              <View style={styles.docList}>
                {kyc.documents.map((doc) => (
                  <View key={doc.id} style={[styles.docRow, { borderColor: theme.colors.border }]}>
                    <View style={[styles.docIcon, { backgroundColor: theme.colors.cardMuted }]}>
                      <Ionicons color={theme.colors.accent} name="document-outline" size={18} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>
                        {DOC_TYPES.find((entry) => entry.key === doc.doc_type || entry.key === doc.docType)?.label || doc.doc_type || doc.docType}
                      </Text>
                      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                        Uploaded {formatDate(doc.uploaded_at || doc.uploadedAt)}
                      </Text>
                    </View>
                    <StatusPill status={doc.status} />
                  </View>
                ))}
              </View>
            ) : (
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 12 }]}>
                You haven't uploaded any documents yet. Pick a type above and tap upload.
              </Text>
            )}
          </Card>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, padding: 24, paddingBottom: 40 },
  docGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  docIcon: { alignItems: 'center', borderRadius: 999, height: 36, justifyContent: 'center', width: 36 },
  docList: { gap: 12, marginTop: 14 },
  docRow: { alignItems: 'center', borderRadius: 16, borderWidth: 1, flexDirection: 'row', gap: 12, padding: 12 },
  docTile: { alignItems: 'center', borderRadius: 16, borderWidth: 1, flexBasis: '47%', flexGrow: 1, gap: 8, padding: 14 },
  errorBanner: { alignItems: 'center', borderRadius: 14, flexDirection: 'row', gap: 10, marginTop: 14, padding: 12 },
  hero: { gap: 10 },
  pill: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  screen: { flex: 1 },
  statusInline: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  statusRow: { alignItems: 'center', flexDirection: 'row', gap: 16 },
});
