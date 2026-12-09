import config from '../app.config';

// Crash de produção no Android (Play Console, 09/12/2026), na abertura, em qualquer aparelho:
//   Unable to get provider androidx.startup.InitializationProvider
//   Caused by: Failed to create an instance of class androidx.work.impl.WorkDatabase…
//     at androidx.room.Room.getGeneratedImplementation
// O WorkManager (vem do react-native-maps: androidx.work:work-runtime) é iniciado pelo App Startup
// antes de qualquer tela. O Room acha o banco do WorkManager por reflexão (WorkDatabase_Impl, construtor
// sem argumentos). O build de release do Expo 58 liga o R8 (android.enableMinifyInReleaseBuilds=true), e no
// modo completo do R8 um "-keep class * extends RoomDatabase" sem membros não guarda o construtor.

type BuildPropsOptions = { android?: { extraProguardRules?: string; enableMinifyInReleaseBuilds?: boolean } };

function buildPropertiesOptions(): BuildPropsOptions | undefined {
  for (const p of config.plugins ?? []) {
    if (Array.isArray(p) && p[0] === 'expo-build-properties') return p[1] as BuildPropsOptions;
  }
  return undefined;
}

describe('build de release do Android', () => {
  it('o R8 guarda as classes geradas pelo Room com o construtor sem argumentos (WorkDatabase_Impl)', () => {
    const android = buildPropertiesOptions()?.android;
    const minifyOff = android?.enableMinifyInReleaseBuilds === false;
    const rules = (android?.extraProguardRules ?? '').replace(/\s+/g, ' ');
    const keepsRoomImpl = rules.includes('-keep class * extends androidx.room.RoomDatabase { <init>(); }');
    expect(minifyOff || keepsRoomImpl).toBe(true);
  });
});
