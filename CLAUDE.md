# Enrola

Site de salão com agenda, projeto de demonstração da FoxTI. React, Vite e TypeScript.

## Comandos

- `npm run dev`: abre o site em `/foxti-site-enrola/`.
- `npm run check`: avisos, formatação, lint, tipos, testes e build. Rode antes de terminar.
- `npm run test:navegador`: fluxos no Chrome. Rode quando mexer em tela.
- `npm run format` e `npm run avisos`: consertam a formatação e o aviso de direitos autorais.

## Regras

- Regra de negócio é função pura em `src/domain`, sem importar nada de fora dali. O relógio e os dados
  chegam por parâmetro. As telas não calculam.
- As telas só falam com o salão pela interface `Salon` (`src/salon/salon.ts`). O que entrar nela vale
  para `src/salon/demo` e `src/salon/live`.
- Regra de marcação que mudar em `src/domain` muda também em `supabase/migrations`, em um arquivo novo.
  `tests/database` compara os dois.
- Código em inglês; telas, comentários, testes, documentação e commits em português. Termo novo entra
  em `docs/glossario.md`.
- Texto de tela: frase curta, sem emoji, sem travessão. Ondulado, cacheado e crespo têm o mesmo
  destaque; nada de "cabelo ruim" ou "domar".
- Cores e medidas vêm de `src/styles/tokens.css`. A marca da FoxTI só aparece no rodapé.
- Rota nova entra em `src/app.tsx` e em `src/pages.json`, que gera a página estática.
- Nada de pessoa, telefone ou marca reais. Nenhum pedido a servidor de fora na demonstração.

## Antes de terminar

Olhe a tela em 390 e em 1366 px, sem rolagem para o lado e sem erro no console.
