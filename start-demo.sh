#!/bin/bash

# Script para iniciar todos los servicios de la demo
# Uso: ./start-demo.sh

echo "🚀 Iniciando todos los servicios de Valery Fashion Architecture Demo..."
echo ""

# Verificar que pnpm esté instalado
if ! command -v pnpm &> /dev/null; then
    echo "❌ Error: pnpm no está instalado"
    echo "   Instala pnpm con: npm install -g pnpm"
    exit 1
fi

# Instalar dependencias si no están instaladas
if [ ! -d "node_modules" ]; then
    echo "📦 Instalando dependencias..."
    pnpm install
    echo ""
fi

echo "▶️  Iniciando todos los servicios en paralelo..."
echo "   Presiona Ctrl+C para detener todos los servicios"
echo ""

# Iniciar todos los servicios
pnpm dev


