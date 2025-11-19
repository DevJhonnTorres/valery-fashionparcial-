# 🚀 Guía de Despliegue en Vercel

## ⚠️ Importante: Arquitectura del Proyecto

Este proyecto tiene **múltiples servicios backend** que normalmente no se despliegan en Vercel:
- API Gateway (puerto 3001)
- ERP Service (puerto 3002)
- DB Mock (puerto 3003)
- Monitoring (puerto 3004)
- Backup Service (puerto 3005)
- DR Region (puerto 3006)

**Vercel está optimizado para frontends y serverless functions**, no para servicios backend persistentes.

## 📋 Opciones de Despliegue

### Opción 1: Solo Frontend en Vercel (Recomendado para Demo)

Despliega solo el **Portal Web** en Vercel y mantén los servicios backend corriendo localmente o en otra plataforma.

#### Pasos:

1. **Conectar repositorio a Vercel:**
   - Ve a [vercel.com](https://vercel.com)
   - Importa el repositorio: `DevJhonnTorres/valery-fashionparcial-`
   - Configura el proyecto:
     - **Root Directory**: `apps/portal-web`
     - **Framework Preset**: Vite
     - **Build Command**: `pnpm build`
     - **Output Directory**: `dist`
     - **Install Command**: `pnpm install`

2. **Variables de Entorno (si los servicios backend están en otra URL):**
   - En Vercel, ve a Settings → Environment Variables
   - Agrega: `VITE_API_URL` = `https://tu-backend-url.com/api`

3. **Para desarrollo local:**
   - Los servicios backend deben estar corriendo localmente
   - El frontend usará `http://localhost:3001/api` automáticamente

### Opción 2: Backend en Railway/Render (Recomendado para Producción)

Para una demo completa, despliega los servicios backend en:
- **Railway**: https://railway.app (gratis con límites)
- **Render**: https://render.com (gratis con límites)

#### Pasos para Railway:

1. **Crear proyecto en Railway:**
   - Conecta tu repositorio de GitHub
   - Railway detectará automáticamente los servicios

2. **Configurar cada servicio:**
   - Crea un servicio para cada uno (api-gateway, erp-service, db-mock, etc.)
   - Configura el puerto y las variables de entorno

3. **Actualizar Vercel:**
   - Agrega la variable `VITE_API_URL` con la URL de tu API Gateway en Railway

### Opción 3: Todo en Vercel (Serverless Functions)

Convertir los servicios backend a Vercel Serverless Functions (requiere refactorización).

## 🎯 Despliegue Rápido (Solo Frontend)

### Desde la CLI de Vercel:

```bash
# Instalar Vercel CLI
npm i -g vercel

# Desde la raíz del proyecto
cd apps/portal-web
vercel

# Seguir las instrucciones
```

### Desde el Dashboard de Vercel:

1. Ve a https://vercel.com/new
2. Importa el repositorio: `DevJhonnTorres/valery-fashionparcial-`
3. Configura:
   - **Root Directory**: `apps/portal-web`
   - **Framework**: Vite
   - **Build Command**: `pnpm build` (o `npm run build`)
   - **Output Directory**: `dist`
4. Click en "Deploy"

## 🔧 Configuración del Monorepo en Vercel

Vercel necesita saber que es un monorepo. El archivo `vercel.json` ya está configurado, pero también puedes:

1. **Configurar en el dashboard:**
   - Root Directory: `apps/portal-web`
   - Build Command: `cd ../.. && pnpm install && cd apps/portal-web && pnpm build`
   - Output Directory: `apps/portal-web/dist`

2. **O usar el archivo vercel.json:**
   - Ya está creado en la raíz del proyecto
   - Vercel lo detectará automáticamente

## 📝 Notas Importantes

- ⚠️ **Los servicios backend NO funcionarán en Vercel** tal como están (son servicios persistentes)
- ✅ **Solo el frontend (portal-web) se puede desplegar en Vercel**
- 🔗 **Para una demo completa**, necesitas desplegar los backends en Railway, Render, o similar
- 🎯 **Para una presentación local**, simplemente ejecuta `pnpm dev` y abre http://localhost:3000

## 🚀 Después del Despliegue

Una vez desplegado, tu frontend estará disponible en:
- `https://tu-proyecto.vercel.app`

Si los servicios backend están en otra plataforma:
- Actualiza `VITE_API_URL` en Vercel con la URL de tu API Gateway
- El frontend se conectará automáticamente

## 🐛 Troubleshooting

### Error: "Cannot find module"
- Asegúrate de que el Root Directory esté configurado como `apps/portal-web`
- Verifica que `pnpm install` se ejecute correctamente

### Error: "Build failed"
- Revisa los logs en Vercel
- Asegúrate de que todas las dependencias estén en `package.json`

### El frontend no se conecta al backend
- Verifica que `VITE_API_URL` esté configurado correctamente
- Asegúrate de que los servicios backend estén accesibles públicamente


