# 🚀 Configuración para Vercel

## ⚠️ IMPORTANTE: Configuración en el Dashboard de Vercel

Para que el build funcione correctamente, debes configurar lo siguiente en el **Dashboard de Vercel** (Settings → General):

### Configuración del Proyecto:

1. **Root Directory**: `apps/portal-web`
   - Esto le dice a Vercel que el proyecto está en esa carpeta

2. **Build Command**: `pnpm build`
   - O dejar que Vercel lo detecte automáticamente (detectará Vite)

3. **Output Directory**: `dist`
   - Vite genera los archivos en `dist/`

4. **Install Command**: `cd ../.. && pnpm install`
   - O simplemente `pnpm install` si el Root Directory está bien configurado

### Alternativa: Sin Root Directory

Si no configuras Root Directory, Vercel usará la raíz del repo y necesitarás:

- **Build Command**: `cd apps/portal-web && pnpm install && pnpm build`
- **Output Directory**: `apps/portal-web/dist`

## 🔧 Variables de Entorno (Opcional)

Si tus servicios backend están en otra URL:
- `VITE_API_URL` = `https://tu-backend-url.com/api`

## ✅ Verificación

Después de configurar, el build debería:
1. Instalar dependencias con pnpm
2. Compilar TypeScript
3. Generar el build de Vite en `dist/`
4. Desplegar los archivos estáticos


