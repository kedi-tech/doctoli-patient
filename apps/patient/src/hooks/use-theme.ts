/**
 * The palette for the scheme the app is currently painted in.
 *
 * `useColorScheme` already resolves the patient's stored preference against
 * the phone's setting, so this is a straight lookup — there is one place that
 * decides light or dark, and it is not here.
 */

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useTheme() {
  return Colors[useColorScheme()];
}
