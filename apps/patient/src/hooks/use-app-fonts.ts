import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Outfit_600SemiBold, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { useFonts } from 'expo-font';

/**
 * Loads the two families the design system pairs: Outfit for headlines, Inter
 * for everything else.
 *
 * Only the weights actually named in `Type` are loaded. A font file is ~100kB
 * over the wire on first launch, and on a Conakry mobile connection that is a
 * real cost — shipping nine weights to use four is not free.
 *
 * Returns false while loading. Nothing should render text before then, or the
 * first frame lands in the system font and reflows once the real one arrives.
 */
export function useAppFonts(): boolean {
  const [loaded] = useFonts({
    Outfit_600SemiBold,
    Outfit_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  return loaded;
}
