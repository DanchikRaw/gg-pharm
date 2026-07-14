import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { TemplatesScreen } from "./src/screens/TemplatesScreen";
import { ScanScreen } from "./src/screens/ScanScreen";
import { FieldsScreen } from "./src/screens/FieldsScreen";
import { ResultScreen } from "./src/screens/ResultScreen";
import type { RootStackParamList } from "./src/types";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: "#F3F0E8" },
          headerTintColor: "#1F4B3A",
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: "#F3F0E8" },
        }}
      >
        <Stack.Screen
          name="Templates"
          component={TemplatesScreen}
          options={{ title: "Заявления" }}
        />
        <Stack.Screen
          name="Scan"
          component={ScanScreen}
          options={{ title: "Паспорт" }}
        />
        <Stack.Screen
          name="Fields"
          component={FieldsScreen}
          options={{ title: "Проверка данных" }}
        />
        <Stack.Screen
          name="Result"
          component={ResultScreen}
          options={{ title: "PDF", headerBackVisible: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
