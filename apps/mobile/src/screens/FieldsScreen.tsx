import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  FIELD_LABELS,
  finalizeCase,
  getCase,
  updateFields,
  type PassportFields,
} from "../api";
import type { RootStackParamList } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Fields">;

export function FieldsScreen({ navigation, route }: Props) {
  const { caseId, templateTitle } = route.params;
  const [fields, setFields] = useState<PassportFields | null>(null);
  const [confidence, setConfidence] = useState<
    Partial<Record<keyof PassportFields, number>>
  >({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCase(caseId)
      .then((c) => {
        setFields(c.fields);
        setConfidence(c.fieldConfidence || {});
      })
      .catch((e) => setError(e.message));
  }, [caseId]);

  async function onFinalize() {
    if (!fields) return;
    setBusy(true);
    setError(null);
    try {
      await updateFields(caseId, fields);
      const done = await finalizeCase(caseId);
      navigation.replace("Result", {
        caseId: done.id,
        templateTitle,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка генерации PDF");
    } finally {
      setBusy(false);
    }
  }

  if (!fields) {
    return (
      <View style={styles.center}>
        {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator />}
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.lead}>
        Проверьте поля перед генерацией PDF. Низкая уверенность подсвечена.
      </Text>

      {(Object.keys(FIELD_LABELS) as Array<keyof PassportFields>).map((key) => {
        const score = confidence[key];
        const low = typeof score === "number" && score < 80;
        return (
          <View key={key} style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>{FIELD_LABELS[key]}</Text>
              {typeof score === "number" ? (
                <Text style={[styles.score, low && styles.scoreLow]}>{score}%</Text>
              ) : null}
            </View>
            <TextInput
              style={[styles.input, low && styles.inputLow]}
              value={fields[key]}
              onChangeText={(text) => setFields({ ...fields, [key]: text })}
              autoCapitalize="characters"
            />
          </View>
        );
      })}

      <Pressable
        style={[styles.primary, busy && styles.disabled]}
        onPress={onFinalize}
        disabled={busy}
      >
        {busy ? (
          <ActivityIndicator color="#FFFCF6" />
        ) : (
          <Text style={styles.primaryText}>Сформировать PDF</Text>
        )}
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F0E8" },
  content: { padding: 20, paddingBottom: 40 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F0E8",
  },
  lead: { fontSize: 14, color: "#5C564A", marginBottom: 16, lineHeight: 20 },
  field: { marginBottom: 14 },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  label: { fontSize: 13, color: "#2C2A24", fontWeight: "600" },
  score: { fontSize: 12, color: "#1F4B3A" },
  scoreLow: { color: "#A15C12" },
  input: {
    borderWidth: 1,
    borderColor: "#D8D0C0",
    backgroundColor: "#FFFCF6",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: "#1A1A1A",
  },
  inputLow: { borderColor: "#D4A05A", backgroundColor: "#FFF8EC" },
  primary: {
    marginTop: 8,
    backgroundColor: "#1F4B3A",
    paddingVertical: 16,
    alignItems: "center",
  },
  primaryText: { color: "#FFFCF6", fontWeight: "700", fontSize: 16 },
  disabled: { opacity: 0.5 },
  error: { marginTop: 12, color: "#8B2E2E" },
});
