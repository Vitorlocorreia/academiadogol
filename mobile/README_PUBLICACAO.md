# Publicação do Aplicativo Academia do Gol (App Store & Google Play)

## 1. Testar no celular agora mesmo (Expo Go)
```bash
cd mobile
npm start
```
Escaneie o QR Code com o aplicativo **Expo Go** no Android ou na câmera do iPhone.

## 2. Configurar EAS Build (Nuvem Expo — sem precisar de Mac)
1. Crie uma conta gratuita em https://expo.dev
2. Instale a CLI da EAS e faça login:
```bash
npm install -g eas-cli
eas login
cd mobile
eas init
```

## 3. Gerar APK de Teste (Android)
```bash
eas build --platform android --profile preview
```

## 4. Gerar Builds de Produção para as Lojas
- **Google Play Store (AAB):**
```bash
eas build --platform android --profile production
eas submit --platform android
```
- **Apple App Store (IPA):**
```bash
eas build --platform ios --profile production
eas submit --platform ios
```

## 5. Links Obrigatórios já Prontos no Site
- **Política de Privacidade:** `https://academiadogol.vercel.app/privacidade`
- **Termos de Uso:** `https://academiadogol.vercel.app/termos`
- **Exclusão de Conta:** Integrada na aba `Perfil -> Excluir minha conta`
