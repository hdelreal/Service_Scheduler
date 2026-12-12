import React, { useEffect, useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { getProofUri, openProof, releaseProofUri } from '../utils/proofStorage';

// The payment proof of a booking: a thumbnail on cards, or full size with `large`
export default function ProofPreview({ proof, large = false }) {
  const [uri, setUri] = useState(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let loaded = null;
    setUri(null);
    setMissing(false);
    getProofUri(proof.key)
      .then((found) => {
        loaded = found;
        if (cancelled) {
          if (found) releaseProofUri(found);
          return;
        }
        setUri(found);
        setMissing(!found);
      })
      .catch((e) => {
        console.warn('Failed to load payment proof', e);
        if (!cancelled) setMissing(true);
      });
    return () => {
      cancelled = true;
      if (loaded) releaseProofUri(loaded);
    };
  }, [proof.key]);

  if (missing) return <Text style={styles.name}>Payment proof could not be loaded.</Text>;

  const isImage = proof.mimeType.startsWith('image/');
  return (
    <View style={large ? null : styles.row}>
      {isImage && uri ? (
        <Image
          source={{ uri }}
          style={large ? styles.large : styles.thumbnail}
          resizeMode={large ? 'contain' : 'cover'}
          accessibilityLabel="Payment proof"
        />
      ) : null}
      <Text style={styles.name} numberOfLines={1}>
        {large ? `📎 ${proof.name}` : '📎 Payment proof'}
      </Text>
      {large && uri ? (
        <TouchableOpacity
          style={styles.open}
          onPress={() =>
            openProof(uri, proof.mimeType).catch((e) => console.warn('Failed to open proof', e))
          }
          accessibilityRole="button"
        >
          <Text style={styles.openText}>Open proof</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  thumbnail: { width: 48, height: 48, borderRadius: 8, backgroundColor: '#F3F4F6' },
  large: { width: '100%', height: 260, borderRadius: 12, backgroundColor: '#F3F4F6' },
  name: { fontSize: 13, color: '#047857', fontWeight: '600', marginTop: 6 },
  open: { alignSelf: 'flex-start', paddingVertical: 8 },
  openText: { color: '#7C3AED', fontSize: 14, fontWeight: '700' },
});
