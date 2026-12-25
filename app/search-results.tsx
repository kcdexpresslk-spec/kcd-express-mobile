import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
export default function SearchResultsScreen() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff', padding: 14, gap: 12 }}>
      <Pressable onPress={() => router.back()}><Text style={{ fontSize: 22 }}>‹ Back</Text></Pressable>
      <Text style={{ fontSize: 20, fontWeight: '800' }}>Results: {q ?? 'Stuff For Free'}</Text>
      <Pressable onPress={() => router.push({ pathname: '/product/[id]', params: { id: 'sony-w919' } })}><Text style={{ color: '#e11d48' }}>Open SONY W919 ›</Text></Pressable>
    </SafeAreaView>
  );
}
