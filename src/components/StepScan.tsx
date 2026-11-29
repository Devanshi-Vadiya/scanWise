import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  Modal,
  Linking,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useSessionStore } from '../store/session';
import {
  fetchProduct,
  ProductNotFoundError,
  NetworkError,
} from '../lib/openFoodFacts';
import { ProductRow } from './ProductRow';
import { Button } from './Button';
import { Toast, ToastType } from './Toast';
import { useThemeColors } from '../hooks/useThemeColors';
import { theme } from '../theme';

interface StepScanProps {
  onCompare: () => void;
  onBack: () => void;
}

export const StepScan: React.FC<StepScanProps> = ({ onCompare, onBack }) => {
  const { colors } = useThemeColors();
  const { scanned, addProduct, removeProduct } = useSessionStore();

  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [loading, setLoading] = useState(false);

  // Toast state
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<ToastType>('info');

  // Manual barcode modal
  const [manualModalVisible, setManualModalVisible] = useState(false);
  const [manualInput, setManualInput] = useState('');

  // Lock ref for scan debounce & in-flight prevention
  const scanLockRef = useRef(false);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (lockTimerRef.current) {
        clearTimeout(lockTimerRef.current);
      }
    };
  }, []);

  const showToast = (message: string, type: ToastType = 'info') => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
  };

  /**
   * Universal scan handler used by both camera scan and manual entry
   */
  const handleBarcodeScanned = async (barcode: string) => {
    if (scanLockRef.current) return;
    scanLockRef.current = true;
    setLoading(true);

    try {
      const product = await fetchProduct(barcode);
      const added = addProduct(product);

      if (added) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        showToast(`Added: ${product.name}`, 'success');
      } else {
        showToast('Already added', 'info');
      }
    } catch (err: any) {
      if (err instanceof ProductNotFoundError) {
        showToast('Product not found', 'error');
      } else if (err instanceof NetworkError) {
        showToast('No connection or timeout', 'error');
      } else {
        showToast(err.message || 'Error looking up barcode', 'error');
      }
    } finally {
      setLoading(false);
      // Keep lock for ~1.5s after completion to prevent duplicate triggers
      lockTimerRef.current = setTimeout(() => {
        scanLockRef.current = false;
      }, 1500);
    }
  };

  const handleManualSubmit = async () => {
    const code = manualInput.trim();
    if (!code) return;
    setManualModalVisible(false);
    setManualInput('');
    await handleBarcodeScanned(code);
  };

  const renderLoadingRow = () => {
    if (!loading) return null;
    return (
      <View
        style={[
          styles.loadingRow,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <ActivityIndicator size="small" color={theme.colors.primary} />
        <Text style={[styles.loadingRowText, { color: colors.textSecondary }]}>
          Looking up product...
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Toast
        message={toastMessage}
        type={toastType}
        visible={toastVisible}
        onDismiss={() => setToastVisible(false)}
      />

      {/* Camera Section (~45% screen height) */}
      <View style={styles.cameraContainer}>
        {!permission ? (
          <View style={[styles.cameraFallback, { backgroundColor: '#000000' }]}>
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        ) : !permission.granted ? (
          <View style={[styles.cameraFallback, { backgroundColor: colors.surface }]}>
            <Text style={[styles.permissionTitle, { color: colors.text }]}>
              Camera Access Required
            </Text>
            <Text style={[styles.permissionDesc, { color: colors.textSecondary }]}>
              We need camera access to scan product barcodes directly from packaging.
            </Text>
            {permission.canAskAgain ? (
              <Button
                title="Grant Permission"
                onPress={requestPermission}
                size="sm"
                style={{ marginTop: 12 }}
              />
            ) : (
              <Button
                title="Open Settings"
                onPress={() => Linking.openSettings()}
                size="sm"
                style={{ marginTop: 12 }}
              />
            )}
          </View>
        ) : (
          <>
            <CameraView
              style={styles.camera}
              facing="back"
              enableTorch={torch}
              barcodeScannerSettings={{
                barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'],
              }}
              onBarcodeScanned={({ data }) => {
                if (data) handleBarcodeScanned(data);
              }}
            />
            {/* Viewfinder Overlay */}
            <View
              style={[StyleSheet.absoluteFill, styles.overlay]}
              pointerEvents="box-none"
            >
              <View style={styles.reticle} />

              {/* Torch toggle button */}
              <Pressable
                onPress={() => setTorch((prev) => !prev)}
                style={styles.torchButton}
                hitSlop={12}
              >
                <Text style={styles.torchText}>
                  {torch ? '🔦 Torch ON' : '💡 Torch OFF'}
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </View>

      {/* Manual Barcode fallback button */}
      <View
        style={[
          styles.manualRow,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <Pressable
          onPress={() => setManualModalVisible(true)}
          style={styles.manualButton}
          hitSlop={12}
        >
          <Text style={[styles.manualButtonText, { color: theme.colors.primary }]}>
            ⌨ Enter barcode manually
          </Text>
        </Pressable>
      </View>

      {/* Scanned Products List */}
      <View style={styles.listContainer}>
        <View style={styles.listHeader}>
          <Text style={[styles.listTitle, { color: colors.text }]}>
            Scanned Products ({scanned.length})
          </Text>
          <Pressable onPress={onBack} hitSlop={10} style={styles.editTargetBtn}>
            <Text style={[styles.editCriteriaText, { color: theme.colors.primary }]}>
              Edit target
            </Text>
          </Pressable>
        </View>

        {scanned.length === 0 && !loading ? (
          <View style={styles.emptyList}>
            <Text style={[styles.emptyListText, { color: colors.textMuted }]}>
              Point the camera at a barcode or enter one manually above.
            </Text>
          </View>
        ) : (
          <FlatList
            data={scanned}
            keyExtractor={(item) => item.barcode}
            ListHeaderComponent={renderLoadingRow}
            renderItem={({ item }) => (
              <ProductRow product={item} onRemove={removeProduct} />
            )}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {/* Footer compare button */}
      <View
        style={[
          styles.footer,
          { backgroundColor: colors.card, borderTopColor: colors.border },
        ]}
      >
        {scanned.length === 1 && (
          <Text style={[styles.singleHint, { color: colors.textSecondary }]}>
            Add more to compare
          </Text>
        )}
        <Button
          title={`Compare (${scanned.length})`}
          onPress={onCompare}
          disabled={scanned.length === 0}
          size="lg"
        />
      </View>

      {/* Manual Entry Modal */}
      <Modal
        visible={manualModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setManualModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Enter Barcode
            </Text>
            <Text
              style={[styles.modalSubtitle, { color: colors.textSecondary }]}
            >
              Type the numeric barcode numbers from the package.
            </Text>

            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              value={manualInput}
              onChangeText={setManualInput}
              placeholder="e.g. 737628064502"
              placeholderTextColor={colors.placeholder}
              keyboardType="numeric"
              autoFocus
            />

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setManualModalVisible(false)}
                style={{ flex: 1, marginRight: 8 }}
              />
              <Button
                title="Lookup"
                onPress={handleManualSubmit}
                disabled={!manualInput.trim()}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  cameraContainer: {
    height: '45%',
    position: 'relative',
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  cameraFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  permissionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  permissionDesc: {
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
    lineHeight: 18,
  },
  overlay: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  reticle: {
    width: 220,
    height: 140,
    borderRadius: theme.radii.md,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  torchButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: theme.radii.full,
  },
  torchText: {
    color: '#FFFFFF',
    fontSize: theme.fontSize.xs,
    fontWeight: '700',
  },
  manualRow: {
    paddingVertical: 4,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  manualButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  manualButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  listTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '700',
  },
  editTargetBtn: {
    minHeight: 44,
    justifyContent: 'center',
  },
  editCriteriaText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginBottom: theme.spacing.sm,
  },
  loadingRowText: {
    marginLeft: theme.spacing.sm + 4,
    fontSize: theme.fontSize.sm,
    fontWeight: '500',
  },
  listContent: {
    paddingBottom: 16,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emptyListText: {
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
  footer: {
    padding: theme.spacing.md,
    borderTopWidth: 1,
  },
  singleHint: {
    fontSize: theme.fontSize.xs,
    textAlign: 'center',
    marginBottom: 6,
    fontWeight: '500',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalContent: {
    borderRadius: theme.radii.lg,
    padding: 20,
    borderWidth: 1,
  },
  modalTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: theme.fontSize.xs,
    marginBottom: 16,
  },
  modalInput: {
    height: 48,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: 14,
    fontSize: theme.fontSize.md,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
  },
});
