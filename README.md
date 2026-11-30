# NEXO v0.2.1 — Assistente pessoal para Windows

Aplicativo Windows x64 com Electron, interface preta e roxa, robô animado e painel expansível. Android é uma etapa futura.

## Recursos atuais

- Comandos locais: hora, timers, lembretes em memória, notas, tarefas, status de CPU/RAM, cara ou coroa e abertura de sites autorizados.
- Chat opcional com Gemini ou Groq. Configure as chaves no aplicativo. Sem credenciais no código, CI ou repositório.
- O histórico do chat é mantido durante a sessão; os timers ainda são cancelados ao encerrar o NEXO. Voz, mídia nativa e lembretes persistentes ainda não foram implementados.
- Quando a IA sugere um comando permitido, é necessária confirmação no painel. Não há execução de comandos de shell arbitrários.

## Personalidade e cursor (atualização visual)

- Barra de 320 × 60 DIP no topo central da área útil do monitor; painel expansível de até 940 × 620 DIP. Tema preto e roxo sem neon.
- 13 expressões vetoriais, prévia ampliada em Configurações → Personalidade do NEXO e teste de bolinha/mosquinha. Não há imagens pesadas, dependências novas ou consumo de tokens nas animações.
- Os olhos seguem o cursor global do sistema, inclusive sobre outras janelas. O processo principal usa `screen.getCursorScreenPoint()` e entrega somente um vetor normalizado, sem histórico, captura de tela ou envio pela rede. O monitoramento pode ser desligado; as brincadeiras e o cochilo têm opção separada.
- Após 45 segundos de inatividade, brinca por sete segundos; alterna a bolinha e a mosquinha a cada 45 segundos enquanto estiver ocioso, e dorme aos 180 segundos. Atividade do sistema acorda o robô; ações e respostas têm prioridade sobre as brincadeiras. A preferência de movimento reduzido desativa brincadeiras automáticas e animações CSS.
- Alguns elogios e cumprimentos geram reações locais; o horário de São Paulo também funciona sem API. O estado de fala indica uma resposta textual; escuta é apenas prévia. Microfone e TTS não foram implementados.
- Esta atualização mantém a versão 0.2.1 e as dependências anteriores. `robot.js` foi incluído no pacote do Electron; não é necessário regenerar o lockfile.

## Segurança e armazenamento

O processo renderer está isolado (contextIsolation, sandbox, nodeIntegration desativado), com IPC restrito e CSP. As chaves são protegidas por safeStorage no Windows. A configuração antiga é migrada automaticamente para schemaVersion 1. Notas e tarefas têm backup da última gravação válida; se o JSON estiver danificado, a cópia original é preservada como `.corrupt-*` e o backup válido é restaurado quando disponível. O backup de configurações não guarda chaves (nem cifradas), para evitar restaurar credenciais antigas. Em caso de recuperação, recadastre as chaves. Não compartilhe a pasta userData.

O empacotamento configura Electron Fuses para desabilitar RunAsNode, argumentos de inspeção e NODE_OPTIONS, além de exigir o ASAR com verificação de integridade. O instalador continua sem assinatura digital; os fuses não substituem assinatura. Baixe apenas do repositório confiável.

## Compilação pelo GitHub

O workflow `.github/workflows/windows.yml` gera um artefato `NEXO-Lockfile` se ainda não houver `package-lock.json` versionado. Nesse caso, não compila o instalador. Extraia o artefato e envie o `package-lock.json` para a raiz do repositório, no mesmo commit de versão correspondente. O próximo build executará `npm ci`, `npm test` e `npm run build`, publicando `NEXO-Windows-x64` como artefato. Não envie node_modules ou dist ao GitHub.

Para desenvolvimento local, use Node.js 24. Se o lockfile existir, execute `npm ci`; depois `npm test`, `npm start`. No Windows, `npm run build` gera o instalador. Se as dependências forem alteradas, atualize e versione o lockfile antes da compilação.

## IA e custo

Gemini e Groq são opcionais. Os comandos locais não enviam dados para APIs. Verifique os limites da sua conta e mantenha a cobrança desativada se quiser evitar custos. Mensagens enviadas à IA são processadas pelo provedor selecionado. O aplicativo não troca automaticamente de provedor nem repete requisições após limite de uso. Erros de bloqueio, limite de saída e HTTP 429 são informados no chat.

## Testes

`npm test` usa o runner nativo do Node.js, sem dependências externas. Os testes de API utilizam respostas simuladas. 45 testes unitários aprovados no ambiente de desenvolvimento, incluindo as regras de olhar e inatividade. A arte SVG foi renderizada separadamente; o navegador bloqueou a abertura do HTML local, portanto a interface completa, a compilação Windows, o cursor global real, DPI/múltiplos monitores e as APIs reais ainda precisam de validação no ambiente do usuário.

## Próximas etapas

Ferramentas tipadas com validação no main, lembretes persistentes, fallback opcional entre provedores, atualizações por Releases, reconhecimento/síntese de voz, controle de mídia, NEXO Food e Android.
