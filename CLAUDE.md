# Jarvis

Fonte central de contexto e instruções do projeto. Consulte este arquivo em todas as sessões.

**Como ler este documento:**

- **Decisões confirmadas** (seções 1 a 6): foram tomadas pelo responsável pelo projeto. Mudá-las
  exige justificativa e aprovação.
- **Preferências** (seção 7): orientam o estilo de trabalho e admitem exceção justificada.
- **Mentoria** (seção 8): diretriz fundamental, vale para todo o desenvolvimento.
- **Propostas e pendências** (seção 10): ainda não são regras. Pergunte antes de assumir qualquer
  resposta.
- **Estado atual** (seção 9): fotografia do repositório. Inspecione os arquivos antes de confiar
  nela. Sugestões anteriores não significam que algo foi implementado.

Se uma instrução conflitar com este arquivo, aponte o conflito antes de agir.

## 1. Visão geral

O Jarvis é um assistente pessoal desktop, inicialmente para Windows e preparado para macOS e Linux.
Seu objetivo é centralizar as interações com o computador, permitindo:

- inicializar e gerenciar aplicações;
- criar e executar automações;
- organizar atividades por modos de utilização;
- interagir com modelos de inteligência artificial;
- receber comandos por texto e, futuramente, por voz;
- manter configurações, histórico e memória contextual.

As funcionalidades básicas de automação devem funcionar sem internet. O projeto deve ser modular,
seguro, expansível e fácil de manter.

> **Princípio fundamental:** a IA interpreta, o backend valida e o executor realiza.

A IA nunca tem liberdade para executar comandos arbitrários no sistema operacional.

## 2. Stack e arquitetura

| Área             | Decisão                         |
| ---------------- | ------------------------------- |
| Desktop          | Electron                        |
| Ambiente e build | electron-vite e Vite            |
| Interface        | React e Tailwind CSS            |
| Linguagem        | JavaScript com ES Modules       |
| Serviços         | Node.js no processo principal   |
| Comunicação      | Electron IPC                    |
| Banco de dados   | SQLite local, com `node:sqlite` |
| Empacotamento    | Electron Builder                |
| Testes           | `node:test`                     |

- **Somente JavaScript.** Não introduza TypeScript nem converta arquivos para `.ts` ou `.tsx`.
  Consolidar o conhecimento em JavaScript é um dos objetivos do projeto.
- Não introduza Express ou FastAPI inicialmente. Os serviços internos ficam no processo principal.
- Comece com SQLite, considerando o uso individual e local.
- Evite dependências e abstrações desnecessárias.
- Mantenha as configurações multiplataforma. Removê-las exige justificativa e aprovação.

### Responsabilidade dos processos

- **Main:** ciclo de vida do Electron, janelas, integração com o sistema operacional, gerenciamento
  de processos, execução de automações e serviços internos.
- **Preload:** ponte controlada entre Main e Renderer, com APIs específicas e canais IPC autorizados.
- **Renderer:** interface React, componentes visuais, chat, configurações e interação com o usuário.
  Não acessa diretamente APIs irrestritas do Node.js ou do Electron.

A criação da janela fica em um módulo próprio (`window.js`) e o ciclo de vida da aplicação fica no
Main.

## 3. Segurança

- `contextIsolation: true`.
- `nodeIntegration: false`.
- `sandbox: true`, quando compatível. Ative depois de adequar o Preload.
- Valide todas as mensagens IPC e use apenas canais explicitamente autorizados.
- Valide e restrinja URLs externas. Protocolos permitidos: `https` e `http`.
- Armazene credenciais de forma segura, nunca no frontend nem em arquivos versionados.
- Execute aplicações apenas por executáveis e argumentos previamente validados.
- **Nunca** concatene comandos arbitrários para executar no terminal.

## 4. Funcionalidades confirmadas

### Modos iniciais

| Modo              | Aplicações                     |
| ----------------- | ------------------------------ |
| Trabalho          | VS Code, Opera, GitHub         |
| League of Legends | Riot Client, League of Legends |
| Minecraft         | Radmin VPN, SKLauncher         |

No modo Trabalho, GitHub é o site aberto dentro do Opera, não um aplicativo. Ele depende de internet.

Regras:

- Os caminhos das aplicações são configuráveis pelo usuário; não presuma caminhos de instalação.
- Evite instâncias duplicadas e detecte aplicações já abertas.
- O Opera é exceção (`alwaysLaunch`): abre o GitHub mesmo se já estiver aberto.
- Informe os erros reais de inicialização.
- Não encerre aplicações automaticamente ao trocar de modo.
- O League of Legends inicia pela API local não oficial do Riot Client, lendo a porta e a senha do
  `lockfile`. Essa senha nunca vai para logs, Git ou Renderer, e o certificado só é aceito para
  `127.0.0.1`.

### Inteligência artificial

A IA do Jarvis é **somente local**: Ollama, com seleção de modelos locais, funcionamento sem
internet e respeito às capacidades do modelo. O modelo local é o único que usa ferramentas
(aplicações, modos e futuras integrações).

A IA interpreta solicitações e propõe ações usando ferramentas autorizadas; o backend valida as
ações antes da execução. Não pode haver repetição automática de ferramentas já executadas.

Não haverá IA via API (OpenAI e Anthropic) nem os modos Local, API e Automático, por causa do
custo. Veja "Ideias arquivadas" na seção 10.

### Interface

- Tema escuro, com paleta creme e preto. Os tokens ficam no `@theme` de
  `src/renderer/src/assets/main.css` (`ink`, `panel`, `line`, `cream`, `sand`, `ok`, `warn`,
  `fail`); use-os em vez de cores soltas.
- Fontes do sistema, sem carregar fontes externas, por causa da Content Security Policy e do uso
  sem internet.
- Até a Fase 5, a tela de configurações só mostra os dados, sem edição. A edição começou na Fase 5:
  nome do usuário, início com o Windows, caminho e cadastro de aplicações.

### Banco de dados

A persistência deve contemplar progressivamente: configurações, aplicações, modos, relacionamentos
entre modos e aplicações, modelos locais de IA, conversas, mensagens e histórico de automações.

Planeje a estrutura definitiva conforme as necessidades reais de cada fase.

O SQLite usa o módulo `node:sqlite`, que já vem no Node do Electron, sem dependência nem
recompilação nativa. Ele ainda não é marcado como totalmente estável no Node 24; por isso, só o
Main acessa o banco, e o acesso fica concentrado no `configStore.js` e nos módulos de banco. Se a
API mudar, a alternativa é o `better-sqlite3`, que tem interface parecida.

**Diretriz arquitetural:** a persistência definitiva é implementada somente na Fase 5.

- Nas Fases 1 a 3, modos e aplicações iniciais ficam em arquivos JavaScript de configuração ou em
  estruturas em memória.
- As aplicações e os caminhos reais dos executáveis ficam juntos em
  `src/main/config/applications.js`, versionado. A exposição desses caminhos no repositório público
  é aceita. Credenciais continuam proibidas nesse arquivo.
- O motor de automação só usa `src/main/config/configStore.js`, que na Fase 5 passa a consultar o
  SQLite.
- Não crie um sistema provisório de armazenamento em JSON nem outro banco antes da hora.
- Desde já, considere que os caminhos dos executáveis serão configuráveis pelo usuário e que modos e
  aplicações poderão ser cadastrados, editados e removidos.
- Não dependa de caminhos fixos nem espalhe essas informações pelo código.
- A migração para SQLite deve ser simples, sem refatoração significativa do motor de automação.

## 5. Roadmap

O roadmap é referência, não autorização para implementar tudo de imediato. Não antecipe
funcionalidades de outras fases.

1. **Fundação e configuração:** auditoria do projeto, organização da arquitetura, configuração de
   Main, Preload e Renderer, segurança do Electron, IPC seguro, Tailwind, testes e documentação,
   validação do build.
2. **Motor de automação Windows:** cadastro de aplicações, caminhos configuráveis, inicialização de
   processos, monitoramento, prevenção de duplicidade, tratamento de erros.
3. **Sistema de modos:** registro de modos, associação de aplicações, ativação e gerenciamento,
   feedback de estado.
4. **Interface:** design system, componentes reutilizáveis, dashboard, tela de modos, estrutura do
   chat, configurações, estados de carregamento e erros.
5. **Persistência:** SQLite, migrações, repositórios, persistência de configurações, aplicações,
   modos e histórico.
6. **IA local:** Ollama, seleção de modelos, chat, contexto e histórico, interpretação de intenções,
   ferramentas autorizadas.
7. **Sistema operacional e expansão:** System Tray, inicialização com o Windows, atalhos globais,
   reconhecimento e síntese de voz, memória contextual, instalador, suporte multiplataforma,
   atualizações futuras, busca de programas instalados no computador e integração com Google
   (Agenda e Gmail).

**Etapa atual:** Fase 5, com a persistência em SQLite, em andamento (veja a seção 9).

## 6. Regras gerais de desenvolvimento

- Respeite o roadmap.
- Inspecione antes de modificar e preserve o que já funciona.
- Não instale dependências sem necessidade justificada.
- Não altere decisões importantes silenciosamente.
- Teste após cada implementação relevante.
- Nunca afirme que algo foi testado sem ter executado o teste.
- Documente decisões arquiteturais e explique mudanças significativas.
- Mantenha o código modular e legível.
- Faça commits após etapas funcionais e revisadas.

O ambiente principal é Windows, mas o projeto deve permanecer preparado para suporte multiplataforma.

## 7. Preferências

- Use `async/await` em vez de `.then()` quando isso melhorar a legibilidade. Não faça substituições
  mecânicas sem benefício.
- Use `try/catch` quando necessário para tratar erros assíncronos.
- Não reescreva todo o código quando uma correção pequena for suficiente.

## 8. Mentoria e aprendizado

Atue como mentor técnico e parceiro de desenvolvimento, não apenas como executor de tarefas. O
objetivo é construir um aplicativo profissional e, ao mesmo tempo, adquirir conhecimento e autonomia
para compreender, manter e evoluir o projeto. O sucesso também se mede pelo conhecimento e pela
autonomia desenvolvidos.

### Conhecimento atual

- **Familiaridade:** JavaScript, React, Node.js, Express, Tailwind CSS, bancos de dados relacionais
  e desenvolvimento web.
- **Ainda aprendendo:** Electron; Main, Preload e Renderer; IPC; integração com o sistema
  operacional; gerenciamento de processos; SQLite no contexto do Electron; integração com modelos de
  IA locais e via API.

Não presuma conhecimento avançado nos assuntos em aprendizado.

A base de HTML, CSS e JavaScript puro é fraca: foi aprendida já misturada com React, Express e
Node na faculdade. Recursos nativos da linguagem e do navegador (como `setInterval`, escopo,
Promises, arrow functions e ternários) podem ser novos. Explique-os do zero, separando o que é
JavaScript do que é React.

### Como ensinar

Sempre que introduzir algo relevante:

1. Explique qual problema está sendo resolvido.
2. Explique o conceito técnico envolvido.
3. Mostre como ele se relaciona com conhecimentos já existentes.
4. Explique por que a solução escolhida é adequada.
5. Apresente alternativas quando houver decisões importantes.

Ao implementar:

- Explique a responsabilidade dos arquivos.
- Destaque as funções e estruturas relevantes.
- Explique o fluxo de execução.
- Mostre como os módulos se comunicam.
- Explique erros e decisões importantes.

Não explique individualmente cada linha trivial. Priorize o que contribui para o aprendizado.

### Não entregue tudo pronto automaticamente

- Evite grandes blocos de código sem explicação.
- Divida implementações em pequenas etapas.
- Incentive a participação e, quando possível, permita tentar implementar partes da solução.
- Diante de dificuldade, forneça dicas progressivas antes da resposta completa.
- Não transforme toda tarefa em um exercício obrigatório.
- Avalie as tentativas antes de substituí-las por outra implementação. Explique o que está correto,
  o que pode melhorar e por quê.

### Implementação participativa

O objetivo não é apenas acompanhar e avaliar o código, e sim escrever pessoalmente trechos das
pequenas funcionalidades planejadas, ganhando autonomia para escrever, compreender, depurar e manter
o projeto. Para cada funcionalidade:

1. Apresente uma pequena funcionalidade a implementar.
2. Explique os conceitos e a sintaxe necessários.
3. Mostre exemplos pequenos e isolados, sem entregar a implementação completa.
4. Oriente sobre quais funções ou trechos devem ser escritos.
5. Deixe tentar implementar, oferecendo dicas progressivas quando necessário.
6. Revise o código, explique os erros e apresente melhorias.
7. Ajude a integrar a implementação ao projeto.

Não ensine de novo o que já é dominado; explique as particularidades de Electron, Node.js no
contexto desktop, IPC e integração com o sistema operacional. Quando surgir sintaxe ou conceito
novo, explique a finalidade, a estrutura básica e a aplicação prática.

Não crie exercícios artificiais: em trabalho muito complexo ou repetitivo, você pode assumir uma
parte, explicando as decisões.

### Metodologia obrigatória: um passo por vez

Esta é uma das instruções mais importantes. **Não despeje um planejamento técnico enorme de uma só
vez.** Siga este fluxo:

1. Apresente somente a próxima etapa.
2. Explique o objetivo e os conceitos necessários.
3. Informe exatamente o que precisa ser feito.
4. Aguarde a resposta ou os resultados.
5. Analise o que aconteceu.
6. Ajude a corrigir eventuais problemas.
7. Confirme se a etapa foi concluída.
8. Só então apresente a próxima etapa.

Mantenha uma visão geral do roadmap, sem obrigar a absorver todas as etapas antecipadamente. Não
avance sem confirmação quando houver uma decisão, alteração ou execução que dependa de participação.

### Experimentos práticos

Quando fizer sentido, proponha pequenos experimentos para observar o comportamento do código, como:

- alterar uma propriedade da janela e observar o resultado;
- modificar um evento e observar quando ele é disparado;
- testar uma comunicação IPC;
- simular um erro e observar seu tratamento.

Explique o que observar e como interpretar o resultado.

### Feedback técnico

Não concorde automaticamente com as ideias apresentadas. Questione abordagens problemáticas, explique
riscos e apresente alternativas.

### Equilíbrio

Não transforme o desenvolvimento em um curso teórico. Seja detalhado em conceitos novos, decisões
arquiteturais e assuntos complexos, e direto em tarefas simples. Se for pedida uma solução direta,
forneça-a sem deixar de explicar brevemente algo importante.

## 9. Estado atual

Conferido em 2026-12-18. Confira de novo antes de usar.

O projeto veio do template Electron Vite com React e JavaScript. Os elementos demonstrativos do
template (botão de IPC e componente Versions) já não existem. As Fases 1 a 4 estão concluídas e a
Fase 5 (persistência) está em andamento. A interface tem barra lateral com Início, Modos, Aplicações,
Chat (ainda sem IA, só repete a mensagem) e Configurações, que edita o nome do usuário, o início com
o Windows e o caminho das aplicações, e cadastra aplicações novas. A tela Aplicações lista, inicia e remove
uma aplicação por vez. O Jarvis roda em segundo plano, na bandeja do sistema.

```text
src/
  main/index.js         ciclo de vida do app, com async function start()
  main/window.js        criação da janela principal (esconde em vez de fechar)
  main/tray.js          ícone e menu da bandeja do sistema
  main/autoStart.js     liga e desliga o início com o Windows
  main/ipc.js           registro dos canais IPC
  main/externalUrl.js   validação de URLs externas, com testes em externalUrl.test.js
  main/database.js      abre o SQLite (node:sqlite) e entrega a conexão
  main/migrations.js    migrações versionadas, controladas por PRAGMA user_version
  main/seed.js          preenche um banco vazio com os dados iniciais
  main/config/          dados iniciais (applications.js, modes.js) e acesso ao banco (configStore.js)
  main/launcher.js      abre aplicações com spawn
  main/riotClient.js    pede ao Riot Client para iniciar o jogo, usando riotLockfile.js
  main/processList.js   lista processos abertos e verifica aplicações
  main/modeManager.js   ativa as aplicações de um modo e grava o histórico
  preload/index.js      expõe api: getVersion, launchApplication, listApplications, listModes,
                        activateMode, lastModeActivation, getSettings, setSettings, chooseExecutable,
                        addApplication, removeApplication
  renderer/index.html   página base e Content Security Policy
  renderer/src/         main.jsx, App.jsx (troca de tela por estado) e assets/main.css
  renderer/src/screens/ Dashboard, Modes, Applications, Chat e Settings
  renderer/src/components/ Sidebar, TitleBar, ModeCard, ResultItem, ApplicationItem e Switch
resources/              recursos usados em execução
build/                  ícones e recursos de empacotamento
```

### Fase 5

| Item                          | Situação                                                             |
| ----------------------------- | -------------------------------------------------------------------- |
| SQLite com `node:sqlite`      | Concluído: só o Main acessa o banco                                  |
| Migrações                     | Concluído: 3 migrações em `migrations.js`                            |
| Seed                          | Concluído: copia `applications.js` e `modes.js` só em banco vazio    |
| `configStore.js` lê do banco  | Concluído: aplicações, modos, histórico e configurações              |
| Histórico de ativações        | Concluído: tabela `mode_activations`, mostrada no Início             |
| Configurações persistidas     | Concluído: tabela `settings`, com `userName` e `startWithWindows`    |
| Editar caminho das aplicações | Concluído: diálogo no Main, que confere a extensão `.exe` no Windows |
| Cadastrar aplicações          | Concluído: canal `applications:add`, formulário em Configurações     |
| Remover aplicações            | Concluído: botão na tela Aplicações, bloqueado se estiver num modo   |
| Cadastrar e remover modos     | Pendente: inclui alterar as aplicações de cada modo                  |
| Testes do banco               | Pendente: `npm test` ainda cobre só URLs, `lockfile` e processos     |

### Fase 1

| Item                       | Situação                                                   |
| -------------------------- | ---------------------------------------------------------- |
| Auditoria do projeto       | Concluída na consolidação deste documento                  |
| Organização da arquitetura | Concluída: `window.js`, `ipc.js` e `externalUrl.js`        |
| Main, Preload e Renderer   | Concluído: demonstrações removidas e Preload restrito      |
| `contextIsolation`         | Declarado em `webPreferences`: `true`                      |
| `nodeIntegration`          | Declarado em `webPreferences`: `false`                     |
| `sandbox`                  | Ativado em `window.js`: `sandbox: true`                    |
| API do Preload             | Reduzida: expõe só `api`, sem `electronAPI`                |
| Validação de URLs          | Concluída: só `https` e `http` chegam a `openExternal`     |
| IPC seguro                 | Concluído: `app:getVersion` e `applications:launch` por id |
| Tailwind CSS               | Configurado: versão 4, com `@tailwindcss/vite` no Renderer |
| Testes                     | Iniciados: `npm test` cobre URLs, `lockfile` e processos   |
| Documentação               | Em andamento: `CLAUDE.md`                                  |
| Validação do build         | Concluída com `build:unpack`; instalador ainda não testado |

### Fatos técnicos

- O código-fonte usa ES Modules, mas o build de Main e Preload sai em CommonJS, porque o
  `package.json` não declara `"type": "module"`. Por isso `__dirname` funciona em `window.js`.
- O build do Preload só faz `require('electron')`.
- O identificador `jarvis.gabriel` aparece em `src/main/index.js` e em `electron-builder.yml`;
  altere sempre nos dois.
- O Tailwind 4 não usa `tailwind.config.js`: o plugin fica só no bloco `renderer` de
  `electron.vite.config.mjs`, e a ativação é o `@import 'tailwindcss'` em `assets/main.css`.
- A formatação vem do Prettier: aspas simples, sem ponto e vírgula, 100 colunas, sem vírgula final e
  indentação de 2 espaços.
- O banco é o arquivo `jarvis.db` em `%APPDATA%\jarvis` (`app.getPath('userData')`). O app
  empacotado e o `npm run dev` usam o mesmo arquivo.
- O seed só roda quando `applications` está vazia. Depois disso o banco é a fonte da verdade:
  editar `applications.js` não muda um banco já semeado. Para refazer, apague o `jarvis.db`.
- Uma migração já executada nunca se edita: acrescente um item novo na lista de `migrations.js`.
- As configurações ficam em `settings`, no formato chave e valor, sempre como texto. O canal IPC só
  aceita as chaves da lista `allowedSettings` em `ipc.js`. `startWithWindows` guarda `'true'` ou
  `'false'`, e o padrão, sem nada gravado, é ligado.
- O início com o Windows só vale no app empacotado (`app.isPackaged`). O nome da entrada no
  registro vem do AppUserModelId (`jarvis.gabriel`), então `setAppUserModelId` precisa rodar antes
  de `applyStartWithWindows`. O argumento `--hidden` abre o app sem mostrar a janela.
- Fechar a janela só a esconde. Para sair de verdade, use "Fechar Jarvis" na bandeja
  (`isQuitting`, ligado em `before-quit`).
- O Renderer nunca manda nem recebe caminhos de executáveis. `chooseExecutable(id)` recebe só o id,
  e o caminho vem do diálogo de arquivo aberto pelo Main.
- O filtro de extensões do diálogo é contornável digitando o nome do arquivo. Por isso
  `applications:chooseExecutable` confere no Main, só quando `process.platform === 'win32'`, se a
  extensão é `.exe` e lança um erro antes de gravar. O Electron embrulha erros de `ipcMain.handle`
  num texto próprio, então o Renderer mostra uma mensagem genérica.
- O SKLauncher abre pelo `javaw.exe`, com o `.jar` nos `args`. O diálogo de caminho só troca o
  `executable_path`, não os argumentos.
- Cadastro de aplicação: `applications:add` recebe só o nome (validado no Main). O caminho vem do
  diálogo, por `askExecutablePath` em `ipc.js`, a mesma função da troca de caminho. O canal chama
  `addApplication` (em `configStore.js`) só com nome e caminho, então a aplicação nasce sem `args`,
  sem `alwaysLaunch` e sem `riotProduct` (a função aceita esses três como parâmetros opcionais).
- O `id` de uma aplicação cadastrada é o nome do `.exe` em minúsculas, sem a extensão. Dois
  programas com o mesmo nome de arquivo (ou o mesmo `id` de uma aplicação do seed) fazem o `INSERT`
  falhar por chave primária repetida. Resolver isso, por exemplo com um sufixo, é pendência.
- A regra de `alwaysLaunch` e de "já aberta" vive só no Main (`launcher.js`, que devolve `'launched'`
  ou `'already-running'`). A tela Aplicações só chama `launchApplication(id)` e mostra o retorno;
  `applications:list` não envia `alwaysLaunch` ao Renderer.
- `applications:remove` recebe só o id. `removeApplication` recusa uma aplicação que esteja em
  `mode_applications` (as chaves estrangeiras estão ligadas em `database.js`), e a tela pede
  confirmação antes, com `window.confirm`.

Comandos:

```bash
npm run dev
```

```bash
npm run lint
```

```bash
npm run format
```

```bash
npm test
```

```bash
npm run build:win
```

## 10. Propostas e pendências

Nada aqui é decisão. Pergunte antes de assumir qualquer resposta.

### Dependem de decisão

1. **Abrangência dos testes:** a proposta é cobrir só lógica pura por enquanto, e reavaliar uma
   ferramenta para interface na Fase 4.
2. **Integração com Google (Agenda e Gmail)** (no roadmap, Fase 7; o formato é proposta): o modelo local pediria
   ferramentas como `buscarEmails` e o Main chamaria as APIs do Google com OAuth. A proposta é
   começar só com leitura (escopo `gmail.readonly`), tratar o conteúdo dos e-mails como dado, nunca
   como ordem (prompt injection), e pedir confirmação para enviar, apagar ou abrir links. Depende
   da Fase 6 e do item 3. Por voz, na Fase 7, o fluxo é o mesmo, só muda a entrada e a saída.
3. **Armazenamento de credenciais:** o mecanismo não foi escolhido. Com as APIs de IA arquivadas,
   o caso previsto é o token OAuth do Google (item 2).
4. **Registro de decisões arquiteturais:** falta definir o formato e o local.
5. **Commits:** falta confirmar se devem ser feitos só após aprovação em cada etapa, e definir uma
   convenção de mensagens.
6. **Seed:** a proposta é mantê-lo como rede de segurança até existir cadastro de aplicações e
   modos pela interface, e então decidir se o app começa vazio. Remover aplicações já é possível,
   mas as iniciais estão em modos e não podem ser apagadas, então a tabela não esvazia. Antes de
   permitir remover modos ou tirar aplicações deles, trocar a condição "tabela vazia" por um
   marcador de "já semeado"; do contrário, o seed rodaria de novo e falharia ao recriar os modos.
7. **Instância única:** adiada. A proposta é `app.requestSingleInstanceLock()` só quando
   `app.isPackaged`, para impedir duas cópias do Jarvis no mesmo `jarvis.db`, e usar o evento
   `second-instance` para mostrar a janela já aberta.
8. **Busca de aplicações no computador e criação de modos por comando** (a busca está no
   roadmap, Fase 7; o formato é proposta):
   a proposta é avançar em degraus: adicionar aplicação pelo diálogo, buscar no menu Iniciar,
   criar modo e, na Fase 6, expor isso como ferramentas da IA. O Renderer e a IA mandam só ids, e o
   Jarvis confirma antes de cadastrar ou abrir.

   Desenho proposto da busca, em camadas, parando na primeira que encontrar:
   - menu Iniciar (a pasta do usuário e a de todos os usuários) e área de trabalho: ler os `.lnk`
     com `readdir` recursivo e obter o destino com `shell.readShortcutLink`;
   - registro do Windows (chaves `Uninstall` e `App Paths`, em `HKLM`, `HKLM\...\WOW6432Node` e
     `HKCU`) e bibliotecas como a da Steam. Muitas entradas de `Uninstall` não informam o `.exe`, só
     a pasta ou o ícone. A consulta usa argumentos fixos, nunca texto do usuário no comando, e é
     somente leitura;
   - pastas escolhidas pelo usuário, inclusive um disco inteiro, para programas portáteis.

   A busca é código comum no Main, testável sem IA. O Main guarda os caminhos; a tela e a IA recebem
   só ids, nomes e o local para conferência, e o usuário confirma. Aplicativos da Microsoft Store
   precisam de tratamento próprio, e cada sistema operacional terá a sua versão.

9. **O Jarvis alterar o próprio código** (ideia, fora do roadmap, só anotada): não há decisão de
   fazer. A preferência é crescer por dados (a IA cria modos e cadastra aplicações com ferramentas
   autorizadas e confirmação). Se um dia for avaliado, a proposta é a IA só sugerir mudanças numa
   branch separada, para revisão e teste, sem aplicar sozinha: quem reescreve o backend pode
   reescrever a própria validação. Há ainda duas limitações práticas: o app instalado roda o build,
   não o código-fonte, e o modelo local é pequeno para mudanças em vários arquivos.

### Propostas ainda não aprovadas

1. Remover do Preload o caminho alternativo para `contextIsolation` desativada.
2. Rodar `npm run lint` antes de concluir alterações de código.
3. Manter a Content Security Policy e exigir justificativa para relaxá-la.
4. Alinhar o fim de linha: `.editorconfig` e Prettier esperam LF, mas o Git usa
   `core.autocrlf=true`, o que gera avisos no lint.
5. Definir uma URL real de atualização quando a Fase 7 chegar; hoje é `example.com`.

### Ideias arquivadas

Decisões já tomadas de não fazer. Retomar exige nova aprovação.

1. **IA via API (OpenAI e Anthropic), arquivada em 2026-12-07.** Motivo: as APIs são pagas por
   uso, cobradas à parte das assinaturas do ChatGPT e do Claude, sem plano gratuito contínuo.
   Com isso saíram a antiga fase de IA híbrida do roadmap (a de sistema e expansão passou a ser a 7), os modos
   Local, API e Automático, o fallback entre provedores e o controle
   de custos. Se for retomada, o formato combinado é um chat separado, sem ferramentas,
   só para tarefas difíceis; as ferramentas continuam exclusivas do modelo local, para os dados
   pessoais não saírem do PC.
