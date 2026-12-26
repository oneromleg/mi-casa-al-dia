import AsyncStorage from '@react-native-async-storage/async-storage';
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';
import { INTERSTITIAL_SAVE } from '../config/ads';

const AD_UNIT_ID = __DEV__ ? TestIds.INTERSTITIAL : INTERSTITIAL_SAVE;

let interstitial: InterstitialAd | null = null;
let isLoaded = false;

export function preloadSaveInterstitial() {
  try {
    interstitial = InterstitialAd.createForAdRequest(AD_UNIT_ID, {
      requestNonPersonalizedAdsOnly: true,
    });

    interstitial.addAdEventListener(AdEventType.LOADED, () => {
      isLoaded = true;
    });

    interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      isLoaded = false;
      preloadSaveInterstitial();
    });

    interstitial.load();
  } catch (e) {
    console.error('Failed to preload interstitial ad:', e);
  }
}

export async function maybeShowSaveInterstitial() {
  try {
    const rawCount = await AsyncStorage.getItem('@micasaaldia/save_count');
    const currentCount = rawCount ? parseInt(rawCount, 10) : 0;
    const nextCount = currentCount + 1;
    await AsyncStorage.setItem('@micasaaldia/save_count', nextCount.toString());

    // Never show on first save in session/history (count === 1)
    if (nextCount === 1) {
      if (!isLoaded) preloadSaveInterstitial();
      return;
    }

    // Show 1 out of every 3 saves after the first one (e.g. 4th, 7th, 10th...)
    if ((nextCount - 1) % 3 === 0) {
      if (interstitial && isLoaded) {
        interstitial.show();
        isLoaded = false;
      } else {
        preloadSaveInterstitial();
      }
    }
  } catch (e) {
    console.error('Error in maybeShowSaveInterstitial:', e);
  }
}
