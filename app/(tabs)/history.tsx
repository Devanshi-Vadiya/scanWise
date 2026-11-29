import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Image,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useHistoryStore } from '../../src/store/history';
import { SavedSession } from '../../src/types';
import { EmptyState } from '../../src/components/EmptyState';
import { useThemeColors } from '../../src/hooks/useThemeColors';
import { theme } from '../../src/theme';

export default function HistoryScreen() {
  const router = useRouter();
  const { colors } = useThemeColors();
  const {
    sessions,
    isLoading,
    error,
    loadUserData,
    deleteSession,
    clearHistory,
  } = useHistoryStore();

  const formatDate = (ts: number) => {
    const date = new Date(ts);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Delete session',
      'Are you sure you want to delete this comparison from your history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteSession(id);
          },
        },
      ]
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear your history',
      'This will delete all saved comparisons for your account only.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear all',
          style: 'destructive',
          onPress: () => {
            clearHistory();
          },
        },
      ]
    );
  };

  const renderSessionItem = ({ item }: { item: SavedSession }) => {
    const bestFit = item.rankedResults.find((r) => r.isBestFit);

    return (
      <Pressable
        onPress={() => router.push(`/history/${item.id}`)}
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.cardHeader}>
          <Text style={[styles.date, { color: colors.textMuted }]}>
            {formatDate(item.createdAt)}
          </Text>
          <Pressable
            onPress={() => handleDelete(item.id)}
            hitSlop={12}
            style={styles.deleteButton}
          >
            <Text style={[styles.deleteIcon, { color: colors.textMuted }]}>
              ✕
            </Text>
          </Pressable>
        </View>

        <View style={styles.cardBody}>
          {bestFit?.product.image && (
            <View
              style={[
                styles.thumbnailContainer,
                { backgroundColor: colors.surface },
              ]}
            >
              <Image
                source={{ uri: bestFit.product.image }}
                style={styles.thumbnail}
                resizeMode="contain"
              />
            </View>
          )}

          <View style={styles.infoContainer}>
            <Text
              style={[styles.bestFitTitle, { color: colors.text }]}
              numberOfLines={1}
            >
              {bestFit
                ? `★ Best fit: ${bestFit.product.name}`
                : 'No Best fit match'}
            </Text>

            <View style={styles.metaRow}>
              <Text
                style={[styles.targetBadge, { color: theme.colors.primaryDark }]}
              >
                Target: {item.calorieTarget} kcal
              </Text>
              <Text style={[styles.dot, { color: colors.textMuted }]}>·</Text>
              <Text style={[styles.count, { color: colors.textSecondary }]}>
                {item.products.length} product
                {item.products.length === 1 ? '' : 's'}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>History</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Your saved product comparisons.
            </Text>
          </View>
          {sessions.length > 0 && (
            <Pressable
              onPress={handleClearAll}
              hitSlop={8}
              style={styles.clearButton}
            >
              <Text style={[styles.clearText, { color: theme.colors.blocked }]}>
                Clear all
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {error ? (
        <View
          style={[
            styles.errorBanner,
            {
              backgroundColor: theme.colors.blockedBg,
              borderColor: theme.colors.blocked,
            },
          ]}
        >
          <Text style={[styles.errorText, { color: theme.colors.blocked }]}>
            {error}
          </Text>
          <Pressable onPress={loadUserData} hitSlop={8}>
            <Text style={[styles.retryText, { color: theme.colors.primaryDark }]}>
              Retry
            </Text>
          </Pressable>
        </View>
      ) : null}

      {isLoading && sessions.length === 0 ? (
        <View style={styles.loadingState}>
          <ActivityIndicator color={theme.colors.primary} />
        </View>
      ) : sessions.length === 0 ? (
        <EmptyState
          title="No history yet"
          description="Comparisons you save will appear here for reference."
          actionTitle="Start a comparison"
          onAction={() => router.push('/compare')}
        />
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(item) => item.id}
          renderItem={renderSessionItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={loadUserData}
              tintColor={theme.colors.primary}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: theme.fontSize.xxl,
    fontWeight: '800',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: theme.fontSize.sm,
  },
  clearButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  clearText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: theme.fontSize.xs,
    fontWeight: '600',
    marginRight: theme.spacing.sm,
  },
  retryText: {
    fontSize: theme.fontSize.xs,
    fontWeight: '700',
  },
  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: theme.spacing.lg,
    paddingBottom: 80,
  },
  card: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  date: {
    fontSize: theme.fontSize.xs,
  },
  deleteButton: {
    padding: 4,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteIcon: {
    fontSize: 14,
    fontWeight: '700',
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbnailContainer: {
    width: 48,
    height: 48,
    borderRadius: theme.radii.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  infoContainer: {
    flex: 1,
  },
  bestFitTitle: {
    fontSize: theme.fontSize.sm,
    fontWeight: '700',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  targetBadge: {
    fontSize: theme.fontSize.xs,
    fontWeight: '600',
  },
  dot: {
    marginHorizontal: 6,
    fontSize: theme.fontSize.xs,
  },
  count: {
    fontSize: theme.fontSize.xs,
  },
});
