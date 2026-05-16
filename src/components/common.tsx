import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from '../theme/theme';
import { Plant } from '../types/app';
import { formatRupee } from '../data/mock';

export function BrandHeader({ roleLabel }: { roleLabel: string }) {
  return (
    <View style={styles.header}>
      <View style={styles.brandRow}>
        <Image source={require('../../assets/logo.png')} style={styles.brandIcon} />
        <View>
          <Text style={styles.brandText}>GreenGrow</Text>
          <Text style={styles.brandTag}>Nursery Management</Text>
        </View>
      </View>
      <Text style={styles.hintText}>Role: {roleLabel}</Text>
    </View>
  );
}

export function AppInput(props: React.ComponentProps<typeof TextInput>) {
  return <TextInput {...props} placeholderTextColor="#8a8a8a" style={[styles.input, props.style]} />;
}

export function AppButton({
  text,
  variant = 'primary',
  onPress,
  disabled = false,
}: {
  text: string;
  variant?: 'primary' | 'ghost';
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' ? styles.buttonPrimary : styles.buttonGhost,
        disabled ? styles.buttonDisabled : undefined,
        pressed ? styles.pressed : undefined,
      ]}
    >
      <Text style={variant === 'primary' ? styles.buttonPrimaryText : styles.buttonGhostText}>{text}</Text>
    </Pressable>
  );
}

export function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSub}>{subtitle}</Text> : null}
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

export function PlantCard({ plant, onPress }: { plant: Plant; onPress: () => void }) {
  const [loadFailed, setLoadFailed] = useState(false);
  const source =
    plant.imageUrl && !loadFailed ? { uri: plant.imageUrl } : require('../../assets/leaf.png');

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.plantCard, pressed ? styles.pressed : undefined]}>
      <View style={styles.plantImageWrap}>
        <Image source={source} style={styles.plantImage} onError={() => setLoadFailed(true)} />
      </View>
      <View style={styles.plantBody}>
        <Text style={styles.badge}>{plant.category}</Text>
        <Text style={styles.plantName}>{plant.name}</Text>
        <Text style={styles.plantDesc}>{plant.description}</Text>
        <Text style={styles.plantPrice}>{formatRupee(plant.price)}</Text>
      </View>
    </Pressable>
  );
}

export function ActionCard({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.actionCard, pressed ? styles.pressed : undefined]}>
      <Text style={styles.actionIcon}>{icon}</Text>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionSub}>{subtitle}</Text>
      <Text style={styles.actionPill}>Open</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    paddingTop: 16,
    paddingBottom: 12,
    paddingHorizontal: 14,
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 14,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandIcon: {
    width: 46,
    height: 46,
    resizeMode: 'contain',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.accentSoft,
  },
  brandText: { color: theme.accentStrong, fontSize: 22, fontWeight: '900' },
  brandTag: { color: theme.muted, fontSize: 11, fontWeight: '700' },
  hintText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    alignSelf: 'flex-start',
    backgroundColor: theme.accentStrong,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: theme.text,
    fontWeight: '500',
  },
  button: {
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  buttonPrimary: { backgroundColor: theme.accent, borderColor: theme.accent },
  buttonGhost: { backgroundColor: theme.surface, borderColor: theme.accentStrong },
  buttonDisabled: { opacity: 0.55 },
  buttonPrimaryText: { color: '#fff', fontWeight: '700' },
  buttonGhostText: { color: theme.accentStrong, fontWeight: '700' },
  sectionCard: {
    backgroundColor: theme.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  sectionTitle: { color: theme.text, fontWeight: '900', fontSize: 21, marginBottom: 3 },
  sectionSub: { color: theme.muted, fontSize: 13, marginBottom: 12, lineHeight: 19 },
  sectionContent: { gap: 9 },
  plantCard: {
    backgroundColor: theme.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.border,
    marginBottom: 10,
    overflow: 'hidden',
  },
  plantImageWrap: {
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e8e8e3',
    borderBottomWidth: 1,
    borderBottomColor: theme.line,
  },
  plantImage: { width: 92, height: 92, resizeMode: 'contain' },
  plantBody: { paddingHorizontal: 14, paddingVertical: 12, gap: 5 },
  badge: { color: theme.accent, fontSize: 11, textTransform: 'uppercase', fontWeight: '700' },
  plantName: { fontSize: 18, fontWeight: '800', color: theme.text },
  plantDesc: { color: theme.muted, lineHeight: 20 },
  plantPrice: { color: theme.text, fontSize: 18, fontWeight: '700' },
  actionCard: {
    width: '100%',
    minHeight: 188,
    backgroundColor: theme.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  actionIcon: { fontSize: 22, marginBottom: 8 },
  actionTitle: { fontSize: 17, fontWeight: '700', color: theme.text },
  actionSub: { fontSize: 13, color: theme.muted, marginTop: 4, marginBottom: 12, lineHeight: 19 },
  actionPill: {
    marginTop: 'auto',
    alignSelf: 'flex-start',
    backgroundColor: theme.surfaceAlt,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    color: theme.accent,
    fontWeight: '700',
    fontSize: 12,
  },
  pressed: { opacity: 0.88, transform: [{ scale: 0.995 }] },
});
