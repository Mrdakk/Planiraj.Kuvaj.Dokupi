import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, layout, spacing, typography } from '@/constants/theme';
import { tabLabels } from '@/constants/routes';

type IconName = keyof typeof Ionicons.glyphMap;

const tabIcons: Record<string, [IconName, IconName]> = {
  index: ['calendar-outline', 'calendar'],
  recipes: ['book-outline', 'book'],
  shopping: ['cart-outline', 'cart'],
  kitchen: ['restaurant-outline', 'restaurant'],
};

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 0,
          shadowOpacity: 0,
          height: layout.tabBarHeight,
          paddingTop: spacing.sm,
          paddingBottom: spacing.md,
        },
        tabBarLabelStyle: {
          ...typography.label,
        },
        tabBarIcon: ({ focused }) => {
          const [outline, filled] = tabIcons[route.name] ?? ['ellipse-outline', 'ellipse'];
          return (
            <Ionicons
              name={focused ? filled : outline}
              size={24}
              color={focused ? colors.primary : colors.textMuted}
            />
          );
        },
      })}
    >
      <Tabs.Screen name="index" options={{ title: tabLabels.plan }} />
      <Tabs.Screen name="recipes" options={{ title: tabLabels.recipes }} />
      <Tabs.Screen name="shopping" options={{ title: tabLabels.shopping }} />
      <Tabs.Screen name="kitchen" options={{ title: tabLabels.kitchen }} />
    </Tabs>
  );
}
