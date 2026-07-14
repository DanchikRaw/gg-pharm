import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { pdfDownloadUrl } from "../api";
import type { RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Result">;

export function ResultScreen({ navigation, route }: Props) {
  const { caseId, templateTitle } = route.params;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = pdfDownloadUrl(caseId);

  async function sharePdf() {
    setBusy(true);
    setError(null);
    try {
      const target = `${FileSystem.cacheDirectory}application-${caseId}.pdf`;
      const downloaded = await FileSystem.downloadAsync(url, target);
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        setError(`PDF сохранён: ${downloaded.uri}`);
        return;
      }
      await Sharing.shareAsync(downloaded.uri, {
        mimeType: "application/pdf",
        dialogTitle: templateTitle,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось открыть PDF");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.badge}>Готово</Text>
      <Text style={styles.title}>{templateTitle}</Text>
      <Text style={styles.lead}>
        PDF сформирован с данными из паспорта. Можете скачать и отправить файл.
      </Text>
      <Text style={styles.url} selectable>
        {url}
      </Text>

      <Pressable style={styles.primary} onPress={sharePdf} disabled={busy}>
        {busy ? (
          <ActivityIndicator color="#FFFCF6" />
        ) : (
          <Text style={styles.primaryText}>Открыть / поделиться PDF</Text>
        )}
      </Pressable>

      <Pressable
        style={styles.secondary}
        onPress={() => navigation.popToTop()}
        disabled={busy}
      >
        <Text style={styles.secondaryText}>Новое заявление</Text>
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F0E8", padding: 20 },
  badge: {
    alignSelf: "flex-start",
    color: "#1F4B3A",
    fontWeight: "700",
    marginBottom: 8,
    letterSpacing: 1,
    textTransform: "uppercase",
    fontSize: 12,
  },
  title: { fontSize: 24, fontWeight: "700", color: "#1A1A1A", marginBottom: 10 },
  lead: { fontSize: 15, color: "#5C564A", lineHeight: 22, marginBottom: 16 },
  url: {
    fontSize: 12,
    color: "#7A7264",
    marginBottom: 20,
    backgroundColor: "#E8E2D4",
    padding: 10,
  },
  primary: {
    backgroundColor: "#1F4B3A",
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 12,
  },
  primaryText: { color: "#FFFCF6", fontWeight: "700", fontSize: 16 },
  secondary: {
    borderWidth: 1,
    borderColor: "#1F4B3A",
    paddingVertical: 14,
    alignItems: "center",
  },
  secondaryText: { color: "#1F4B3A", fontWeight: "600" },
  error: { marginTop: 12, color: "#8B2E2E" },
});
