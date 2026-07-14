import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { fetchTemplates, type Template } from "../api";
import type { RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Templates">;

export function TemplatesScreen({ navigation }: Props) {
  const [items, setItems] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTemplates()
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1F4B3A" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Не удалось загрузить шаблоны</Text>
        <Text style={styles.hint}>{error}</Text>
        <Text style={styles.hint}>Проверьте, что API запущен на порту 8787</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.lead}>Выберите заявление — поля подставятся из паспорта</Text>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            onPress={() =>
              navigation.navigate("Scan", {
                templateId: item.id,
                templateTitle: item.title,
              })
            }
          >
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc}>{item.description}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F0E8", padding: 20 },
  lead: {
    fontSize: 16,
    color: "#2C2A24",
    marginBottom: 16,
    lineHeight: 22,
  },
  list: { gap: 12, paddingBottom: 24 },
  card: {
    backgroundColor: "#FFFCF6",
    borderColor: "#D8D0C0",
    borderWidth: 1,
    padding: 18,
  },
  cardPressed: { opacity: 0.85 },
  title: { fontSize: 18, fontWeight: "700", color: "#1F4B3A", marginBottom: 6 },
  desc: { fontSize: 14, color: "#5C564A", lineHeight: 20 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F0E8",
    padding: 24,
    gap: 8,
  },
  error: { fontSize: 17, fontWeight: "600", color: "#8B2E2E" },
  hint: { fontSize: 13, color: "#5C564A", textAlign: "center" },
});
