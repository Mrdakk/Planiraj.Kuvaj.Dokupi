import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, layout, radii, spacing, typography } from '@/constants/theme';
import { tabLabels } from '@/constants/routes';

type IconName = keyof typeof Ionicons.glyphMap;

const tabIcons: Record<string, [IconName, IconName]> = {
  index: ['calendar-outline', 'calendar'],
  recipes: ['book-outline', 'book'],
  shopping: ['cart-outline', 'cart'],
  kitchen: ['restaurant-outline', 'restaurant'],
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primaryStrong,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: [
          styles.bar,
          { height: layout.tabBarHeight + insets.bottom, paddingBottom: insets.bottom + spacing.sm },
        ],
        tabBarLabelStyle: styles.label,
        tabBarIconStyle: styles.iconSlot,
        tabBarIcon: ({ focused }) => {
          const [outline, filled] = tabIcons[route.name] ?? ['ellipse-outline', 'ellipse'];
          return (
            <View style={[styles.icon, focused && styles.iconActive]}>
              <Ionicons
                name={focused ? filled : outline}
                size={22}
                color={focused ? colors.primary : colors.textMuted}
              />
            </View>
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

const styles = StyleSheet.create({
  bar: {
    paddingTop: spacing.xs + spacing.xxs,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    elevation: 0,
    shadowOpacity: 0,
  },
  iconSlot: {
    width: 60,
    height: 30,
  },
  icon: {
    width: 60,
    height: 30,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActive: {
    backgroundColor: colors.primarySoft,
  },
  label: {
    ...typography.label,
    fontWeight: 'normal',
    marginTop: spacing.xxs,
  },
});
