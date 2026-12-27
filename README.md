# Free-lance

Página estática de apresentação da Tecsafe, com serviços de segurança
eletrônica e tecnologia. Não há servidor de aplicação neste repositório.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Abra [a página local](http://127.0.0.1:8080/). O endereço HTML anterior
redireciona para a página inicial.
O site usa CSS, JavaScript e ilustrações SVG locais em `assets/`, sem build
ou dependências de CDN.

As ilustrações não são fotos de instalações. Os dois JPGs e os dois MP4s
referenciados na versão anterior não estão disponíveis no repositório; a
seção de cases mantém as descrições sem oferecer vídeos indisponíveis.
Use apenas mídia autorizada ao acrescentar fotos ou vídeos.

O planejador prepara a mensagem localmente. As respostas não ficam salvas
no navegador e o site não abre o WhatsApp até você escolher esse destino.
Evite incluir credenciais, endereço completo ou informações de terceiros.

Em HTTPS ou localhost, o service worker salva as páginas e a ilustração
estática. A cena 3D é opcional e não faz parte do cache inicial.
Ao atualizar os arquivos do shell, incremente a versão em `assets/cache.js`.
A nova versão aguarda confirmação antes de substituir o shell em uso.

## Arquitetura e demonstração

- As páginas HTML funcionam como catálogo estático; não exigem banco de dados.
- `assets/quote-model.js` prepara a mensagem do orçamento. O navegador só
  abre o WhatsApp depois de uma ação explícita; não há envio automático.
- `sw.js` e `assets/cache.js` gerenciam o shell offline. A navegação e a
  acessibilidade são verificadas em Chromium nos testes Playwright.

Para demonstrar localmente, abra **Planejar orçamento**, selecione um serviço,
pré-visualize o texto e pare antes de abrir o WhatsApp. Para publicar no GitHub
Pages, selecione **Settings → Pages → Source → GitHub Actions** e execute
**Publicar no GitHub Pages**. O catálogo não cobra nem conclui contratações.

Para uma demonstração offline, primeiro carregue o catálogo em HTTPS ou
localhost com conexão. Depois que o service worker estiver ativo, desconecte
a rede e recarregue uma página do catálogo; a cena 3D opcional pode ficar
indisponível, mas a ilustração estática deve permanecer.

## Validação

Use Node.js 22.22.2+ na linha 22 ou 24.15.0+ na linha 24.

```sh
npm ci
npx playwright install chromium
npm run check
```

O Playwright serve uma cópia local no subcaminho `/Free-lance/`, usado
pelos links do 404 no GitHub Pages. Os testes interceptam a abertura do
WhatsApp sem enviar mensagens reais.

Para isolar uma falha, use `npm run lint:html` para validar o HTML,
`npm test` para os contratos e a lógica local ou `npm run test:e2e` para os
fluxos no Chromium. Rode `npm run check` para executar os três na mesma ordem.
