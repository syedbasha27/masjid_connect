/**
 * Masjid Search Input Component
 */

import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, Modal } from 'react-native';
import { TextInput, Text, ActivityIndicator, Card } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api } from '../services/api';
import { Colors, Spacing } from '../constants';

interface MasjidResult {
  masjidId: string;
  name: string;
  city: string;
  country: string;
  distance?: number;
}

interface MasjidSearchInputProps {
  onSelect: (masjid: MasjidResult) => void;
  placeholder?: string;
  lat?: number;
  lng?: number;
}

const MasjidSearchInput: React.FC<MasjidSearchInputProps> = ({
  onSelect,
  placeholder = 'Search masjids...',
  lat,
  lng,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MasjidResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const handleSearch = useCallback(
    async (text: string) => {
      setQuery(text);
      if (text.length < 2) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        const response = await api.searchMasjids(text, lat, lng);
        setResults(response.data);
        setModalVisible(true);
      } catch (error) {
        console.error('Search error:', error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [lat, lng]
  );

  const handleSelectMasjid = (masjid: MasjidResult) => {
    onSelect(masjid);
    setQuery('');
    setResults([]);
    setModalVisible(false);
  };

  return (
    <>
      <TextInput
        mode="outlined"
        placeholder={placeholder}
        value={query}
        onChangeText={handleSearch}
        left={<TextInput.Icon icon="magnify" />}
        right={
          loading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : null
        }
        style={styles.input}
      />

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContent}>
          {results.length > 0 ? (
            <FlatList
              data={results}
              keyExtractor={(item) => item.masjidId}
              renderItem={({ item }) => (
                <Card
                  style={styles.resultCard}
                  onPress={() => handleSelectMasjid(item)}
                >
                  <Card.Content style={styles.resultContent}>
                    <View style={styles.resultHeader}>
                      <MaterialCommunityIcons
                        name="mosque"
                        size={24}
                        color={Colors.primary}
                      />
                      <Text
                        variant="titleSmall"
                        style={styles.masjidName}
                      >
                        {item.name}
                      </Text>
                    </View>
                    <Text variant="bodySmall" style={styles.masjidLocation}>
                      {item.city}, {item.country}
                      {item.distance && ` · ${item.distance} km away`}
                    </Text>
                  </Card.Content>
                </Card>
              )}
            />
          ) : (
            <View style={styles.noResults}>
              <Text variant="bodyLarge" style={styles.noResultsText}>
                No masjids found
              </Text>
            </View>
          )}
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  input: {
    marginBottom: Spacing.lg,
    backgroundColor: Colors.surface,
  },
  modalContent: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Spacing.lg,
  },
  resultCard: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    borderRadius: 12,
  },
  resultContent: {
    paddingVertical: Spacing.md,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  masjidName: {
    color: Colors.textPrimary,
    marginLeft: Spacing.md,
    flex: 1,
  },
  masjidLocation: {
    color: Colors.textSecondary,
    marginLeft: 32,
  },
  noResults: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noResultsText: {
    color: Colors.textSecondary,
  },
});

export default MasjidSearchInput;
