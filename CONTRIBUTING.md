# Contribuir

1. Instale as dependências com `npm ci`. Use uma versão de Node compatível com
   `package.json`.
2. Prepare o Chromium para os testes com `npx playwright install chromium`.
3. Rode `npm run check` antes de enviar a alteração. O comando valida o HTML,
   testa os módulos do planejador e verifica os fluxos no navegador.

Ao alterar o planejador, descreva a página, a operação e a diferença entre o
resultado esperado e o observado. Use plantas e endereços fictícios: o resumo
deve poder ser revisado sem publicar informações de clientes.
