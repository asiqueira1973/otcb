import { screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { MiniMap } from '../../src/features/bares/MiniMap';
import { renderWithSafeArea } from '../../test-utils/render';

// Bug de produção (09/12/2026): no Android o app fechava logo na abertura.
// O MapView do react-native-maps no Android usa o Google Maps SDK, que derruba o app
// ("API key not found") quando o manifesto não tem com.google.android.geo.API_KEY. O app.config.ts
// não configura essa chave, e o histórico do chat (com o bloco 'mapa') volta a ser desenhado a cada
// abertura: depois da primeira resposta com mapa, o app não abria mais.

const pontos = [{ bar_id: 'b1', nome: 'Bar A', latitude: -23.56, longitude: -46.69, status: 'confirmado' as const }];

function setOS(os: 'ios' | 'android') {
  jest.replaceProperty(Platform, 'OS', os);
}

let mockAndroidMapsKey: string | undefined;
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return { name: 'OTCB', slug: 'otcb', android: mockAndroidMapsKey ? { config: { googleMaps: { apiKey: mockAndroidMapsKey } } } : {} };
    },
  },
}));

function setAndroidMapsKey(apiKey: string | undefined) {
  mockAndroidMapsKey = apiKey;
}

afterEach(() => jest.restoreAllMocks());

describe('MiniMap no Android', () => {
  it('sem chave do Google Maps no Android, não monta o MapView (evita o crash na abertura)', async () => {
    setOS('android');
    setAndroidMapsKey(undefined);
    await renderWithSafeArea(<MiniMap pontos={pontos} onOpen={jest.fn()} />);
    expect(screen.queryByTestId('map-view')).toBeNull();
  });

  it('com a chave configurada no Android, mostra o mapa', async () => {
    setOS('android');
    setAndroidMapsKey('chave-de-teste');
    await renderWithSafeArea(<MiniMap pontos={pontos} onOpen={jest.fn()} />);
    expect(screen.getByTestId('map-view')).toBeTruthy();
  });

  it('no iOS (Apple Maps, sem chave) o mapa continua aparecendo', async () => {
    setOS('ios');
    setAndroidMapsKey(undefined);
    await renderWithSafeArea(<MiniMap pontos={pontos} onOpen={jest.fn()} />);
    expect(screen.getByTestId('map-view')).toBeTruthy();
  });
});
