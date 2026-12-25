import { useState } from 'react';
import { View, TextInput, Pressable, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

const CHIPS = ['Stuff For Free', '99 Cents For 3 Item...', 'Woman Clothing', 'Car Microfiber Towel'];

export default function SearchScreen() {
  const [q, setQ] = useState('');
  const go = (text: string) => router.push({ pathname: '/search-results', params: { q: text } });
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff', padding: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable onPress={() => router.back()}><Text style={{ fontSize: 24 }}>‹</Text></Pressable>
        <TextInput autoFocus value={q} onChangeText={setQ} onSubmitEditing={() => go(q || 'Stuff For Free')} placeholder="Stuff For Free" style={styles.input} />
      </View>
      <Text style={{ fontWeight: '700', marginTop: 16, marginBottom: 8 }}>Discover more</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {CHIPS.map((c) => <Pressable key={c} onPress={() => go(c)} style={styles.chip}><Text>{c}</Text></Pressable>)}
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  input: { flex: 1, borderWidth: 2, borderColor: '#111', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chip: { backgroundColor: '#f3f4f6', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },
});
