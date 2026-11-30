# NEXO v0.1 - prototipo desktop local

Nome provisorio. Windows x64. Sem APIs, telemetria ou comandos arbitrarios. Interface sempre no topo, notas locais, timers em memoria, relogio e comandos de texto simples. Fechar o aplicativo cancela timers; notas permanecem. Nao inclui IA generativa, microfone ou controle avancado do PC nesta versao.

## GitHub

Crie um repositorio privado e envie todos os arquivos, inclusive `.github/workflows/windows.yml`. Para preservar arquivos ocultos, prefira Git/GitHub Desktop. Em Actions, selecione Build Windows e Run workflow se nao iniciar automaticamente. Apos a compilacao, baixe o artefato NEXO-Windows-x64. O instalador nao e assinado; valide a origem e nao ignore alertas de seguranca indiscriminadamente. O workflow usa npm install porque o lockfile ainda nao foi gerado; apos a primeira instalacao, versione package-lock.json e mude para npm ci.

## Teste local

Node.js 24 e Git sao recomendados. Execute `npm install`, `npm test`, `npm start`. Para gerar o instalador no Windows: `npm run build`.

## Comandos

- timer 10 minutos para pizza
- anota comprar cafe
- minhas notas
- que horas sao?
- cara ou coroa

## Proximas etapas

Configuracoes com armazenamento seguro de chaves (Electron safeStorage), IA opt-in com selecao de provedor/modelo e limites, Vosk/Piper, ferramentas locais permitidas. Nunca versionar chaves. Nao executar comandos de shell gerados pela IA.

## Validacao

Testes unitarios do interpretador local e verificacao sintatica realizados no ambiente de desenvolvimento. Compilacao do instalador e teste grafico no Windows ainda pendentes.
