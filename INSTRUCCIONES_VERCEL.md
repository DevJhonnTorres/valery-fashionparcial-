# 📋 Instrucciones para Configurar Vercel

## ⚠️ PASO CRÍTICO: Configuración en el Dashboard

Ve a tu proyecto en Vercel → **Settings → General** y configura:

### Opción 1: Con Root Directory (RECOMENDADO)

1. **Root Directory**: `apps/portal-web`
2. **Build Command**: `pnpm build` (o déjalo en blanco para auto-detectar)
3. **Output Directory**: `dist`
4. **Install Command**: `cd ../.. && pnpm install` (o `pnpm install` si funciona)

### Opción 2: Sin Root Directory (Usando vercel.json)

1. **Root Directory**: (dejar vacío o `/`)
2. El archivo `vercel.json` ya tiene la configuración correcta
3. Vercel usará automáticamente:
   - Build Command: `cd apps/portal-web && pnpm install && pnpm build`
   - Output Directory: `apps/portal-web/dist`

## 🔍 Si el Build Sigue Fallando

### Verifica los logs de Vercel:

1. Ve a tu deployment en Vercel
2. Click en "View Function Logs" o "View Build Logs"
3. Busca el error específico

### Errores Comunes:

#### Error: "Cannot find module"
- **Solución**: Asegúrate de que `pnpm install` se ejecute desde la raíz del monorepo

#### Error: "Command failed"
- **Solución**: Verifica que el Build Command sea correcto

#### Error: "Output directory not found"
- **Solución**: Verifica que el Output Directory sea `apps/portal-web/dist` o `dist` (si Root Directory es `apps/portal-web`)

## ✅ Verificación

Después de configurar, el build debería:
1. ✅ Instalar dependencias: `pnpm install`
2. ✅ Compilar TypeScript: `tsc`
3. ✅ Build de Vite: `vite build`
4. ✅ Generar archivos en `dist/`

## 🆘 Si Nada Funciona

Pega aquí los logs completos del build de Vercel para diagnosticar el problema específico.


