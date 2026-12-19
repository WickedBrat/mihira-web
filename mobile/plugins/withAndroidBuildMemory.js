// Keeps the Android release build inside a 16 GB build machine (the default EAS worker).
// Unlimited parallel Gradle workers plus C++ compiles (Skia, Reanimated) ran it out of memory.
const { withGradleProperties } = require('@expo/config-plugins');

const PROPS = {
  'org.gradle.workers.max': '2',
  'org.gradle.jvmargs': '-Xmx4g -XX:MaxMetaspaceSize=1g',
  'kotlin.daemon.jvmargs': '-Xmx2g',
};

module.exports = function withAndroidBuildMemory(config) {
  return withGradleProperties(config, (cfg) => {
    for (const [key, value] of Object.entries(PROPS)) {
      const existing = cfg.modResults.find((item) => item.type === 'property' && item.key === key);
      if (existing) existing.value = value;
      else cfg.modResults.push({ type: 'property', key, value });
    }
    return cfg;
  });
};
