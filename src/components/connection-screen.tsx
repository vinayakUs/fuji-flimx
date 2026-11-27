import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = {
  action?: { label: string; run: () => void };
  busy?: boolean;
  connected?: boolean;
  cameraName?: string;
  cameras?: { id: string; name: string }[];
  status?: string;
  feedback?: string;
  legacyAndroid?: boolean;
  onCameraPress?: (id: string) => void;
  onSettings?: () => void;
};

export function ConnectionScreen({
  action,
  busy = false,
  connected = false,
  cameraName,
  cameras = [],
  status,
  feedback,
  legacyAndroid,
  onCameraPress,
  onSettings,
}: Props) {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <Text style={styles.brand}>Fuji FilmX</Text>

          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>
              {connected ? 'Camera connected' : 'Connect a camera'}
            </Text>
            <Text style={styles.body}>
              {cameraName ?? 'Pair your Fujifilm camera over Bluetooth.'}
            </Text>
          </View>

          {action && !cameraName && (
            <View style={styles.guide}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>On your camera</Text>
              <Text style={styles.body}>
                In shooting mode, hold DISP/BACK. Open Bluetooth settings and select Pairing. On some models, look for Pairing Registration in Connection Settings.
              </Text>
              {legacyAndroid && (
                <Text style={styles.body}>Keep Location on while scanning on Android 11 or earlier.</Text>
              )}
            </View>
          )}

          <View style={styles.results}>
            {status && (
              <View style={styles.statusRow}>
                {busy && <ActivityIndicator color="#c8e892" />}
                <Text accessibilityLiveRegion="polite" style={styles.statusText}>{status}</Text>
              </View>
            )}
            {cameras.map(({ id, name }) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={`Connect to ${name}`}
                onPress={() => onCameraPress?.(id)}
                style={({ pressed }) => [styles.cameraRow, pressed && styles.pressed]}>
                <Text style={styles.cameraName}>{name}</Text>
                <Text style={styles.cameraAction}>Connect</Text>
              </Pressable>
            ))}
            {feedback && (
              <Text accessibilityRole="alert" style={styles.feedback}>{feedback}</Text>
            )}
            {onSettings && (
              <Pressable accessibilityRole="button" onPress={onSettings} style={styles.settings}>
                <Text style={styles.cameraAction}>Open app settings</Text>
              </Pressable>
            )}
          </View>

          {action && (!cameraName || connected) && (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={action.run}
              style={({ pressed }) => [styles.button, (pressed || busy) && styles.pressed]}>
              <Text style={styles.buttonText}>{action.label}</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#181b17' },
  scroll: { padding: 24 },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', gap: 24 },
  brand: { color: '#c8e892', fontSize: 15, fontWeight: '700', marginTop: 12 },
  heading: { gap: 8, marginTop: 20 },
  title: { color: '#f3f5ec', fontSize: 36, fontWeight: '700', letterSpacing: -1.4 },
  body: { color: '#bec5b7', fontSize: 16, lineHeight: 24 },
  guide: { backgroundColor: '#232920', padding: 18, borderRadius: 16, gap: 8 },
  sectionTitle: { color: '#f3f5ec', fontSize: 16, fontWeight: '700' },
  results: { gap: 10 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statusText: { flex: 1, color: '#bec5b7', fontSize: 15, lineHeight: 22 },
  cameraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#414a3c',
    gap: 16,
    minHeight: 54,
  },
  cameraName: { flex: 1, color: '#f3f5ec', fontSize: 16, fontWeight: '600' },
  cameraAction: { color: '#c8e892', fontWeight: '700' },
  feedback: { color: '#ffd6ac', fontSize: 15, lineHeight: 22 },
  settings: { justifyContent: 'center', alignSelf: 'flex-start', minHeight: 44 },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#c8e892',
    padding: 16,
    minHeight: 52,
    borderRadius: 12,
  },
  buttonText: { color: '#1b2710', fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.65 },
});
