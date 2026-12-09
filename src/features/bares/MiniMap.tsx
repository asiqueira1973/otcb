import Constants from 'expo-constants';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { palette, useTheme } from '../../components/theme';
import { copy } from '../../lib/copy';
import type { Bloco } from '../chat/types';

type Ponto = Extract<Bloco, { tipo: 'mapa' }>['pontos'][number];

// 8.12: provável com a cor de confirmado (dois estados na tela).
const COLOR = { confirmado: palette.confirmed, provavel: palette.confirmed, incerto: palette.unconfirmed } as const;

// Região que enquadra todos os pontos com folga. Recebe: pontos. Devolve: região do MapView.
export function regionFor(pontos: Ponto[]) {
  const lats = pontos.map((p) => p.latitude);
  const lngs = pontos.map((p) => p.longitude);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.6, 0.01),
    longitudeDelta: Math.max((maxLng - minLng) * 1.6, 0.01),
  };
}

// O MapView no Android usa o Google Maps SDK, que fecha o app ("API key not found") sem a chave
// com.google.android.geo.API_KEY no manifesto (android.config.googleMaps.apiKey no app.config.ts).
// O iOS usa o Apple Maps e não precisa de chave. Bug de produção de 09/12/2026: como o histórico do
// chat redesenha o bloco 'mapa', o app não abria mais no Android.
// Recebe: nada. Devolve: true se o mapa pode ser montado nesta plataforma.
export function mapaDisponivel(): boolean {
  if (Platform.OS !== 'android') return true;
  return Boolean(Constants.expoConfig?.android?.config?.googleMaps?.apiKey);
}

// Mini mapa do bloco 'mapa' (13.2; mapa não é aba, seção 28). Marcadores na cor do status; tocar abre a ficha.
// Recebe: pontos e ação de abrir. Devolve: o mapa estático (sem rolagem para não brigar com o chat).
export function MiniMap({ pontos, onOpen }: { pontos: Ponto[]; onOpen: (barId: string) => void }) {
  const theme = useTheme();
  // Sem chave no Android o bloco some; a lista e os cards de bar da mesma resposta continuam.
  if (pontos.length === 0 || !mapaDisponivel()) return null;
  return (
    <View
      testID="bloco-mapa"
      accessible
      accessibilityLabel={copy.blocks.map(pontos.length)}
      style={[styles.wrap, { borderColor: theme.border }]}
    >
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={regionFor(pontos)}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        userInterfaceStyle={theme.dark ? 'dark' : 'light'}
      >
        {pontos.map((p) => (
          <Marker
            key={p.bar_id}
            coordinate={{ latitude: p.latitude, longitude: p.longitude }}
            title={p.nome}
            description={copy.bar.status[p.status]}
            pinColor={COLOR[p.status]}
            onCalloutPress={() => onOpen(p.bar_id)}
          />
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 200, borderRadius: 14, overflow: 'hidden', borderWidth: 2 },
});
