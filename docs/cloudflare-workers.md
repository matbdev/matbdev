# Publicação no Cloudflare Workers

O Wrangler publica exclusivamente `dist/`, gerado pelo build existente, sem script Worker.
As rotas localizadas permanecem estáticas. O Vite copia a página 404 de
`src/assets/static/404.html`.

## Workers Builds

| Campo | Valor |
| --- | --- |
| Worker | matbdev |
| Branch de produção | main |
| Diretório raiz | / |
| Build | npm run build |
| Deploy | npx wrangler deploy |
| Variável de build | NODE_VERSION=24 |

O Wrangler é executado via npx, sem adicionar dependências à aplicação.

## Validação local

```sh
npm ci
npm run build
npx wrangler dev
```

## Migração de domínio

1. Valide o deployment em workers.dev antes de transferir o domínio.
2. Registre a configuração DNS anterior para rollback.
3. Desassocie matbdev.com do Pages e associe-o ao Worker em Settings > Domains & Routes.
4. Confira as rotas /, /en/, /pt-BR/, /robots.txt, /sitemap.xml e /llms.txt (HTTP 200).
5. Confirme que uma rota inexistente retorna HTTP 404.
6. Mantenha o Pages até concluir a validação.

O Wrangler não inclui rotas de produção para evitar transferência prematura do domínio.

## Indexação

O build já gera robots.txt permitindo rastreamento e declara o sitemap.
Revise as políticas de bots, regras WAF e AI Crawl Control da zona no painel Cloudflare.
Permita crawlers de busca verificados e confirme o rastreamento pelo teste de URL publicada
no Google Search Console. Envie https://matbdev.com/sitemap.xml.
