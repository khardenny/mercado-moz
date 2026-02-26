# Mercado Moz - Marketplace Moçambique

Este é um marketplace moderno adaptado ao mercado de Moçambique, permitindo a compra e venda de produtos localmente com suporte a pagamentos móveis (M-Pesa, e-Mola, mKesh).

## Tecnologias Utilizadas
- **Frontend:** HTML5, CSS3 (Flexbox/Grid), JavaScript Puro (Vanilla JS)
- **Backend:** Node.js com Express
- **Banco de Dados:** SQLite (via better-sqlite3) para persistência local simples
- **Autenticação:** JWT (JSON Web Tokens) e Bcrypt para senhas seguras
- **Upload de Imagens:** Multer

## Funcionalidades
- **Página Inicial:** Listagem de produtos com busca e filtros por província.
- **Modo Leve:** Opção para internet lenta que desativa animações e reduz carga visual.
- **Autenticação:** Cadastro e Login de usuários.
- **Painel do Vendedor:** Área para gerenciar e publicar novos produtos.
- **Integração WhatsApp:** Botão direto para negociar com o vendedor.
- **Produtos Patrocinados:** Destaque para produtos pagos ou de administradores.

## Como executar no VS Code

1. **Abrir a pasta do projeto** no Visual Studio Code.
2. **Abrir o terminal** (Ctrl + `).
3. **Instalar as dependências** (caso ainda não estejam instaladas):
   ```bash
   npm install
   ```
4. **Executar o projeto:**
   ```bash
   npm run dev
   ```
5. **Acessar o site:**
   O servidor iniciará em `http://localhost:3000`.

## Estrutura de Pastas
- `/public`: Arquivos estáticos (HTML, CSS, JS, Imagens)
- `/routes`: Definição das rotas da API
- `/models`: Configuração do banco de dados
- `server.ts`: Ponto de entrada do servidor Express

## Notas de Implementação
- O banco de dados SQLite é criado automaticamente como `marketplace.db` na raiz do projeto.
- As imagens enviadas são salvas na pasta `public/uploads`.
