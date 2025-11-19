#!/bin/bash
set -e

echo "🔨 Iniciando build para Vercel..."

# Instalar dependencias desde la raíz
echo "📦 Instalando dependencias..."
pnpm install

# Ir al directorio del portal-web
cd apps/portal-web

# Ejecutar build
echo "🔨 Ejecutando build..."
pnpm build

# Volver a la raíz
cd ../..

# Copiar dist a la raíz para Vercel
echo "📦 Copiando dist a la raíz..."
cp -r apps/portal-web/dist ./dist

echo "✅ Build completado! Dist está en ./dist"


