#!/bin/bash
# Script de build para Vercel
set -e

echo "🔨 Iniciando build..."

# Instalar dependencias desde la raíz del monorepo
cd ../..
echo "📦 Instalando dependencias del monorepo..."
pnpm install

# Volver al directorio del portal-web
cd apps/portal-web

echo "🔨 Ejecutando build..."
pnpm build

echo "✅ Build completado!"


