import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { createCase, getCase } from "../api";
import type { RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Scan">;

export function ScanScreen({ navigation, route }: Props) {
  const { templateId, templateTitle } = route.params;
  const [uri, setUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(fromCamera: boolean) {
    setError(null);
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      setError("Нет доступа к камере/галерее");
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({
          quality: 0.8,
          allowsEditing: true,
          aspect: [4, 3],
        })
      : await ImagePicker.launchImageLibraryAsync({
          quality: 0.8,
          allowsEditing: true,
          aspect: [4, 3],
        });

    if (!result.canceled && result.assets[0]?.uri) {
      setUri(result.assets[0].uri);
    }
  }

  async function submit() {
    if (!uri) return;
    setBusy(true);
    setError(null);
    try {
      const created = await createCase(templateId, uri, "passport.jpg");
      let current = created;
      const started = Date.now();
      while (current.status === "extracting" || current.status === "uploading") {
        if (Date.now() - started > 45000) {
          throw new Error("Таймаут распознавания");
        }
        await sleep(800);
        current = await getCase(created.id);
      }
      if (current.status === "error") {
        throw new Error(current.error || "Ошибка распознавания");
      }
      navigation.replace("Fields", {
        caseId: current.id,
        templateTitle,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отправить");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{templateTitle}</Text>
      <Text style={styles.hint}>
        Сфотографируйте разворот паспорта или выберите фото. Для MVP распознавание
        работает в демо-режиме.
      </Text>

      <View style={styles.preview}>
        {uri ? (
          <Image source={{ uri }} style={styles.image} resizeMode="cover" />
        ) : (
          <Text style={styles.placeholder}>Фото паспорта ещё не выбрано</Text>
        )}
      </View>

      <View style={styles.row}>
        <Pressable style={styles.secondary} onPress={() => pick(true)} disabled={busy}>
          <Text style={styles.secondaryText}>Камера</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={() => pick(false)} disabled={busy}>
          <Text style={styles.secondaryText}>Галерея</Text>
        </Pressable>
      </View>

      <Pressable
        style={[styles.primary, (!uri || busy) && styles.disabled]}
        onPress={submit}
        disabled={!uri || busy}
      >
        {busy ? (
          <ActivityIndicator color="#FFFCF6" />
        ) : (
          <Text style={styles.primaryText}>Распознать и заполнить</Text>
        )}
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F0E8", padding: 20 },
  title: { fontSize: 20, fontWeight: "700", color: "#1F4B3A", marginBottom: 8 },
  hint: { fontSize: 14, color: "#5C564A", lineHeight: 20, marginBottom: 16 },
  preview: {
    height: 220,
    borderWidth: 1,
    borderColor: "#D8D0C0",
    backgroundColor: "#E8E2D4",
    marginBottom: 16,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  image: { width: "100%", height: "100%" },
  placeholder: { color: "#7A7264" },
  row: { flexDirection: "row", gap: 12, marginBottom: 12 },
  secondary: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#1F4B3A",
    paddingVertical: 14,
    alignItems: "center",
  },
  secondaryText: { color: "#1F4B3A", fontWeight: "600" },
  primary: {
    backgroundColor: "#1F4B3A",
    paddingVertical: 16,
    alignItems: "center",
  },
  primaryText: { color: "#FFFCF6", fontWeight: "700", fontSize: 16 },
  disabled: { opacity: 0.5 },
  error: { marginTop: 12, color: "#8B2E2E" },
});
