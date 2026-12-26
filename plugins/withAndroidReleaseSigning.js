const { withAppBuildGradle } = require('expo/config-plugins');

const RELEASE_SIGNING_CONFIG = [
  '        // @generated begin withAndroidReleaseSigning',
  '        release {',
  '          storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))',
  '          storePassword System.getenv("KEYSTORE_PASSWORD")',
  '          keyAlias System.getenv("KEY_ALIAS")',
  '          keyPassword System.getenv("KEY_PASSWORD")',
  '          minifyEnabled false',
  '          shrinkResources false',
  '        }',
  '        // @generated end withAndroidReleaseSigning',
].join('\n');

const RELEASE_SIGNING_MARKERS = /^[ \t]*\/\/ @generated begin withAndroidReleaseSigning[\s\S]*?^[ \t]*\/\/ @generated end withAndroidReleaseSigning/m;

function addReleaseSigningConfig(contents) {
  if (RELEASE_SIGNING_MARKERS.test(contents)) {
    return contents.replace(RELEASE_SIGNING_MARKERS, RELEASE_SIGNING_CONFIG);
  }

  const signingConfigsBlock = /^([ \t]*signingConfigs[ \t]*\{)/m;
  if (signingConfigsBlock.test(contents)) {
    return contents.replace(signingConfigsBlock, (opening) => `${opening}\n${RELEASE_SIGNING_CONFIG}`);
  }

  const androidBlock = /^([ \t]*android[ \t]*\{)/m;
  if (!androidBlock.test(contents)) {
    throw new Error('withAndroidReleaseSigning: android block not found in app/build.gradle.');
  }

  return contents.replace(androidBlock, (opening) => `${opening}\n    signingConfigs {\n${RELEASE_SIGNING_CONFIG}\n    }`);
}

module.exports = function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    let contents = addReleaseSigningConfig(config.modResults.contents);
    const releaseSigning = /(buildTypes\s*\{[\s\S]*?\brelease\s*\{[\s\S]*?signingConfig\s+)signingConfigs\.\w+/;

    if (!releaseSigning.test(contents)) {
      throw new Error('withAndroidReleaseSigning: release signingConfig not found in app/build.gradle.');
    }

    contents = contents.replace(releaseSigning, '$1signingConfigs.release');
    config.modResults.contents = contents;
    return config;
  });
};
