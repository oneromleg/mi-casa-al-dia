import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { BANNER_HOME } from '../config/ads';

const BANNER_AD_UNIT_ID = __DEV__
  ? TestIds.BANNER
  : BANNER_HOME;

interface AdBannerProps {
  unitId?: string;
}

export function AdBanner({ unitId = BANNER_AD_UNIT_ID }: AdBannerProps) {
  const finalUnitId = __DEV__ ? TestIds.BANNER : unitId;
  return (
    <View style={styles.container}>
      <BannerAd
        unitId={finalUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: true,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginVertical: 12,
  },
});

