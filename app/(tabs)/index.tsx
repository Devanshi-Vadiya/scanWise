import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useHistoryStore } from '../../src/store/history';
import { useAuthStore } from '../../src/store/auth';
import { EmptyState } from '../../src/components/EmptyState';
import { useThemeColors } from '../../src/hooks/useThemeColors';
import { theme } from '../../src/theme';

export default function DashboardScreen() {
  const router = useRouter();
  const { colors } = useThemeColors();
  const {
    sessions,
    recentSessions,
    stats,
    isLoading,
    error,
    loadUserData,
  } = useHistoryStore();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          logout();
        },
      },
    ]);
  };

  const formatDate = (ts: number) => {
    const date = new Date(ts);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const allergenFlagsCount = stats.cautionCount + stats.blockedCount;

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading && sessions.length > 0}
            onRefresh={loadUserData}
            tintColor={theme.colors.primary}
          />
        }
      >
        <View style={styles.topHeaderRow}>
          <View style={styles.topHeaderLeft}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Barcode Compare
            </Text>
            {user?.fullName ? (
              <Text style={[styles.userGreeting, { color: colors.textSecondary }]}>
                Signed in as {user.fullName}
              </Text>
            ) : null}
          </View>
          <Pressable
            onPress={handleLogout}
            hitSlop={8}
            style={[
              styles.logoutButton,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Log out"
          >
            <Text style={[styles.logoutText, { color: colors.text }]}>
              Log out
            </Text>
          </Pressable>
        </View>
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
          Compare grocery products side by side by calories & allergens.
        </Text>

        {/* Start a new compare Card */}
        <Pressable
          onPress={() => router.push('/compare')}
          style={[
            styles.ctaCard,
            { backgroundColor: colors.card, borderColor: theme.colors.primary },
          ]}
        >
          <View style={styles.ctaIconCircle}>
            <Text style={styles.ctaPlusText}>+</Text>
          </View>
          <View style={styles.ctaTextContainer}>
            <Text style={[styles.ctaTitle, { color: colors.text }]}>
              Start a new compare
            </Text>
            <Text style={[styles.ctaSubtitle, { color: colors.textSecondary }]}>
              Set calories, pick allergens, and scan packages.
            </Text>
          </View>
        </Pressable>

        {/* User-Specific Dashboard Stats */}
        <View style={styles.statsGrid}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statValue, { color: colors.text }]}>
              {stats.totalProductsScanned}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Products Scanned
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statValue, { color: colors.text }]}>
              {stats.totalSessions}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Saved Compares
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statValue, { color: theme.colors.safe }]}>
              {stats.safeCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Safe Results
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text
              style={[
                styles.statValue,
                {
                  color:
                    stats.blockedCount > 0
                      ? theme.colors.blocked
                      : theme.colors.caution,
                },
              ]}
            >
              {allergenFlagsCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Allergen Flags
            </Text>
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

        {/* Recent Sessions */}
        <View style={styles.recentSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Recent Sessions
            </Text>
            {sessions.length > 3 && (
              <Pressable onPress={() => router.push('/(tabs)/history')} hitSlop={8}>
                <Text style={[styles.viewAllText, { color: theme.colors.primary }]}>
                  View all ({sessions.length})
                </Text>
              </Pressable>
            )}
          </View>

          {isLoading && recentSessions.length === 0 ? (
            <View style={styles.loadingState}>
              <ActivityIndicator color={theme.colors.primary} />
            </View>
          ) : recentSessions.length === 0 ? (
            <EmptyState
              title="No sessions yet"
              description="Tap the plus button below or above to start your first barcode comparison session."
              actionTitle="Start comparing"
              onAction={() => router.push('/compare')}
            />
          ) : (
            recentSessions.map((session) => {
              const bestFit = session.rankedResults.find((r) => r.isBestFit);

              return (
                <Pressable
                  key={session.id}
                  onPress={() => router.push(`/history/${session.id}`)}
                  style={[
                    styles.sessionCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.sessionHeaderRow}>
                    <Text style={[styles.sessionDate, { color: colors.textMuted }]}>
                      {formatDate(session.createdAt)}
                    </Text>
                    <Text
                      style={[
                        styles.sessionTarget,
                        { color: theme.colors.primaryDark },
                      ]}
                    >
                      Target: {session.calorieTarget} kcal
                    </Text>
                  </View>

                  <View style={styles.sessionBodyRow}>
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

                    <View style={styles.sessionDetails}>
                      <Text
                        style={[styles.bestFitName, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {bestFit
                          ? `★ Best fit: ${bestFit.product.name}`
                          : 'No best fit match'}
                      </Text>
                      <Text
                        style={[
                          styles.productCount,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {session.products.length} product
                        {session.products.length === 1 ? '' : 's'} compared
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: 80,
  },
  headerTitle: {
    fontSize: theme.fontSize.xxl,
    fontWeight: '800',
    marginBottom: 2,
  },
  topHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  topHeaderLeft: {
    flex: 1,
    paddingRight: theme.spacing.sm,
  },
  userGreeting: {
    fontSize: theme.fontSize.xs,
    fontWeight: '600',
  },
  logoutButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutText: {
    fontSize: theme.fontSize.xs,
    fontWeight: '600',
  },
  headerSubtitle: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
    marginBottom: theme.spacing.lg,
  },
  ctaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderRadius: theme.radii.lg,
    borderWidth: 1.5,
    marginBottom: theme.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  ctaIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  ctaPlusText: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '300',
    marginTop: -2,
  },
  ctaTextContainer: {
    flex: 1,
  },
  ctaTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '700',
    marginBottom: 2,
  },
  ctaSubtitle: {
    fontSize: theme.fontSize.xs,
    lineHeight: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },
  statCard: {
    width: '48.5%',
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginBottom: theme.spacing.sm,
  },
  statValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: '800',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: theme.fontSize.xs,
    fontWeight: '500',
  },
  errorBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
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
    paddingVertical: 40,
    alignItems: 'center',
  },
  recentSection: {
    marginTop: theme.spacing.xs,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700',
  },
  viewAllText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
  },
  sessionCard: {
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginBottom: theme.spacing.sm + 4,
  },
  sessionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sessionDate: {
    fontSize: theme.fontSize.xs,
  },
  sessionTarget: {
    fontSize: theme.fontSize.xs,
    fontWeight: '700',
  },
  sessionBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbnailContainer: {
    width: 44,
    height: 44,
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
  sessionDetails: {
    flex: 1,
  },
  bestFitName: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    marginBottom: 2,
  },
  productCount: {
    fontSize: theme.fontSize.xs,
  },
});
