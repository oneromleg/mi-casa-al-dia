# Mi Casa al Día

Aplicación móvil Android creada con Expo Router, React Native y TypeScript.

## Ejecutar

```powershell
npm install
npm run android
```

## Validar

```powershell
npm run typecheck
npx expo export --platform android
```

## Compilación Play Store

El archivo `eas.json` incluye un perfil de producción con salida AAB.
Para compilar en la nube necesitarás instalar y configurar EAS con tu cuenta:

```powershell
npx eas-cli@latest build --platform android --profile production
```

Los datos se almacenan localmente con AsyncStorage. La integración con Supabase y la IA mediante backend queda preparada como ampliación futura.
