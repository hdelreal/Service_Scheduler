import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { MAPS_ENABLED, searchPlaces } from '../utils/googleMaps';

const MIN_LENGTH = 3;

// Address field with Google suggestions. Calls onChange with a place, or null.
// Without an API key, or if Google can't be reached, the typed address is used as is.
export default function AddressPicker({ place, onChange }) {
  const [text, setText] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [status, setStatus] = useState('');
  const [searchFailed, setSearchFailed] = useState(false);
  const query = text.trim();

  useEffect(() => {
    setSuggestions([]);
    setStatus('');
    setSearchFailed(false);
    if (!MAPS_ENABLED || query.length < MIN_LENGTH) return undefined;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const found = await searchPlaces(query);
        if (cancelled) return;
        setSuggestions(found);
        if (found.length === 0) setStatus('No addresses found.');
      } catch (e) {
        console.warn('Address search failed', e);
        if (cancelled) return;
        setSearchFailed(true);
        setStatus('Address suggestions are not available right now.');
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  if (place) {
    return (
      <View style={[styles.box, styles.selected]}>
        <Text style={styles.selectedText}>📍 {place.address}</Text>
        <TouchableOpacity onPress={() => onChange(null)} accessibilityRole="button" hitSlop={10}>
          <Text style={styles.action}>Change</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View>
      <TextInput
        style={[styles.box, styles.input]}
        value={text}
        onChangeText={setText}
        accessibilityLabel="Address"
        placeholder="Street, number and city"
        placeholderTextColor="#9CA3AF"
        autoCorrect={false}
      />
      {suggestions.length ? (
        <View style={styles.suggestions}>
          {suggestions.map((suggestion) => (
            <TouchableOpacity
              key={suggestion.placeId}
              style={styles.suggestion}
              onPress={() => onChange(suggestion)}
              accessibilityRole="button"
            >
              <Text style={styles.suggestionText}>{suggestion.address}</Text>
            </TouchableOpacity>
          ))}
          <Text style={styles.attribution}>Google Maps</Text>
        </View>
      ) : null}
      {status ? <Text style={styles.status}>{status}</Text> : null}
      {(!MAPS_ENABLED || searchFailed) && query.length >= MIN_LENGTH ? (
        <TouchableOpacity
          style={styles.useButton}
          onPress={() => onChange({ address: query, placeId: null })}
          accessibilityRole="button"
        >
          <Text style={styles.action}>Use this address</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    padding: 14,
  },
  input: { fontSize: 16, color: '#1E1B4B' },
  selected: { flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: '#7C3AED' },
  selectedText: { flex: 1, fontSize: 14, color: '#1E1B4B' },
  action: { color: '#7C3AED', fontSize: 14, fontWeight: '700' },
  useButton: { alignSelf: 'flex-start', paddingVertical: 10 },
  suggestions: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    marginTop: 6,
  },
  suggestion: { padding: 14, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  suggestionText: { fontSize: 14, color: '#374151' },
  attribution: { fontSize: 12, color: '#5E5E5E', textAlign: 'right', padding: 8 },
  status: { fontSize: 13, color: '#6B7280', marginTop: 8 },
});
