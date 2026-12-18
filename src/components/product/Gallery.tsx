import { useRef, useState } from "react";
import { View, Text, Image, FlatList, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, spacing } from "@/theme";

export default function Gallery({ images }: { images: string[] }) {
  const [w, setW] = useState(0);
  const [index, setIndex] = useState(0);
  const [liked, setLiked] = useState(false);
  const list = useRef<FlatList>(null);

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <>
          <View>
            <FlatList
              ref={list}
              data={images}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(u, i) => u + i}
              getItemLayout={(_, i) => ({ length: w, offset: w * i, index: i })}
              onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / w))}
              renderItem={({ item }) => <Image source={{ uri: item }} style={{ width: w, height: w }} />}
            />
            <View style={s.badge}>
              <Text style={s.badgeText}>Item {index + 1}/{images.length}</Text>
            </View>
            <Pressable style={s.heart} onPress={() => setLiked(!liked)}>
              <Ionicons name={liked ? "heart" : "heart-outline"} size={24} color={liked ? colors.price : colors.text} />
            </Pressable>
          </View>

          <FlatList
            data={images}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ padding: spacing.sm, gap: spacing.sm }}
            keyExtractor={(u, i) => u + i}
            renderItem={({ item, index: i }) => (
              <Pressable
                onPress={() => {
                  list.current?.scrollToIndex({ index: i });
                  setIndex(i);
                }}
              >
                <Image
                  source={{ uri: item }}
                  style={[s.thumb, i === index && { borderColor: colors.text, borderWidth: 2 }]}
                />
              </Pressable>
            )}
          />
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  badge: {
    position: "absolute", left: 12, bottom: 12, backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: radius.lg, paddingHorizontal: 12, paddingVertical: 6,
  },
  badgeText: { fontWeight: "700", color: colors.text },
  heart: {
    position: "absolute", right: 12, bottom: 12, width: 44, height: 44, borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.95)", alignItems: "center", justifyContent: "center",
  },
  thumb: { width: 64, height: 64, borderRadius: radius.sm, backgroundColor: colors.border, borderWidth: 2, borderColor: "transparent" },
});
