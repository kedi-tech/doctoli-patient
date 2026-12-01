import { useSegments } from 'expo-router';

/**
 * Where the insurance screens live depends on how they were reached. During
 * onboarding they sit in `(auth)`; a signed-in patient adding insurance later
 * from Home uses `/insurance/*`, because the route guard sends a completed
 * account out of `(auth)`.
 */
export function useInsuranceRoutes() {
  const onboarding = (useSegments() as readonly string[])[0] === '(auth)';
  return onboarding
    ? ({
        onboarding,
        photo: '/(auth)/insurance-photo',
        review: '/(auth)/insurance-review',
      } as const)
    : ({
        onboarding,
        photo: '/insurance/photo',
        review: '/insurance/review',
      } as const);
}
