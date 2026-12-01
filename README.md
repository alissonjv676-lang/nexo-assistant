# NEXO Daily Island + Context Presence (v0.2.1)

Pacote cumulativo: inclui a presença contextual, os comandos naturais do Spotify e a rotina Daily Island. Sem novas dependências npm. Mantenha o package-lock.json e o workflow atuais. O rodapé identifica Context Presence.

## Como utilizar

Digite `Minha rotina`, `Bom dia, NEXO`, `Resumo do dia` ou `NEXO Daily` no chat; ou clique em Rotina diária no painel ou na bandeja do Windows. A rotina se abre no topo e muda as dimensões da própria janela em cada cena: relógio e saudação, localização/clima, tarefas, notícias individuais, resumo e Spotify. O clima apresenta cada horário disponível com destaque e fundo animado, de acordo com o código meteorológico. O mapa simplificado é local; usa limites generalizados Natural Earth (https://www.naturalearthdata.com/, dados de domínio público) e coordenadas da cidade selecionada, não GPS. Não serve para navegação.

Avance, volte ou pause pelos controles inferiores. Ao selecionar uma previsão ou uma manchete diretamente, a progressão automática é pausada. Em modo automático, as previsões são destacadas em sequência. O player final permanece aberto até concluir ou recolher. O botão Voz permite narração opcional, desativada inicialmente, pelo Windows PowerShell/System.Speech com uma voz em português instalada (preferência pt-BR). Se não estiver disponível, a rotina segue visualmente. Não há reconhecimento de voz, J.A.R.V.I.S. pago, nem envio da narração para serviços externos. A fala é cancelada ao pausar, trocar de cena ou fechar a rotina. Os dados de tarefas e da música são locais; nenhuma reprodução começa automaticamente.

O clima utiliza Open-Meteo (https://open-meteo.com/, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/; franquia gratuita de uso não comercial) e a cidade inicial Criciúma, Santa Catarina, editável. As notícias são manchetes reais do RSS da Agência Brasil (https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml), com descrição curta quando publicada no feed. Clima e notícias necessitam de internet; têm cache em memória de 10 minutos e mensagens explícitas de indisponibilidade. Nenhum token Gemini/Groq é utilizado. Não utiliza GPS, captura de tela, nem registra o conteúdo digitado. O tamanho da janela é limitado a seis cenas predefinidas; o ajuste respeita a preferência do sistema de movimento reduzido quando disponível. Mantém o recolhimento ao perder foco e a presença nos cantos.

## Validação

- 108 testes automatizados aprovados, 1 ignorado por exigir Windows, 0 falhas. Incluem funções de layout, posição do mapa, narração simulada, cancelamento, validação de texto, clima/RSS e regressões anteriores.
- Prévia gráfica renderizada em Chromium com a mesma interface e JavaScript, com ponte IPC simulada e arquivos incorporados pelo harness devido ao bloqueio de navegação local do ambiente. O harness não reproduz a CSP do aplicativo instalado; a CSP original permanece intacta no HTML entregue. Testados: navegação pelas seis etapas, seleção de manchetes e horas, avanço automático 14h/15h/16h, pausa, fechamento e requisição de narração simulada. Sem erros de JavaScript observados.
- Pendentes: build do instalador, animação de setBounds em Electron/Windows, voz real instalada, fontes reais de clima e notícias e sessão real do Spotify nesta versão. Não há prova de funcionamento do áudio local até testar no PC.

---

# NEXO v0.2.1 — Assistente pessoal para Windows

Aplicativo Windows x64 com Electron, interface preta e roxa, robô animado e painel expansível. Android é uma etapa futura.

## Recursos atuais

- Comandos locais: hora, timers, lembretes em memória, notas, tarefas, status de CPU/RAM, cara ou coroa e abertura de sites autorizados.
- Chat opcional com Gemini ou Groq. Configure as chaves no aplicativo. Sem credenciais no código, CI ou repositório.
- O histórico do chat é mantido durante a sessão; os timers ainda são cancelados ao encerrar o NEXO. Voz e lembretes persistentes ainda não foram implementados.
- Quando a IA sugere um comando permitido, é necessária confirmação no painel. Não há execução de comandos de shell arbitrários.

## Personalidade e cursor (atualização visual)

- Barra de 320 × 60 DIP no topo central da área útil do monitor; painel expansível de até 940 × 620 DIP. Tema preto e roxo sem neon.
- 13 expressões vetoriais, prévia ampliada em Configurações → Personalidade do NEXO e teste de bolinha/mosquinha. Não há imagens pesadas, dependências novas ou consumo de tokens nas animações.
- Os olhos seguem o cursor global do sistema, inclusive sobre outras janelas. O processo principal usa `screen.getCursorScreenPoint()` e entrega somente um vetor normalizado, sem histórico, captura de tela ou envio pela rede. O monitoramento pode ser desligado; as brincadeiras e o cochilo têm opção separada.
- Após 45 segundos de inatividade, brinca por sete segundos; alterna a bolinha e a mosquinha a cada 45 segundos enquanto estiver ocioso, e dorme aos 180 segundos. Atividade do sistema acorda o robô; ações e respostas têm prioridade sobre as brincadeiras. A preferência de movimento reduzido desativa brincadeiras automáticas e animações CSS.
- Alguns elogios e cumprimentos geram reações locais; o horário de São Paulo também funciona sem API. O estado de fala indica uma resposta textual; escuta é apenas prévia. Microfone e TTS não foram implementados.
- Esta atualização mantém a versão 0.2.1 e as dependências anteriores. `robot.js` foi incluído no pacote do Electron; não é necessário regenerar o lockfile.

## NEXO Music — controle nativo do Spotify

- Abra o Spotify desktop no Windows 10 1809+ ou Windows 11 e inicie uma faixa. No NEXO, clique em Música e Atualizar. A aba mostra nome, artista, álbum e estado, quando publicados pela sessão de mídia. Atualiza a cada 20 segundos apenas enquanto a aba Música estiver aberta; não mantém processos de mídia rodando em segundo plano.
- Play, pause, anterior e próxima usam a API Windows GlobalSystemMediaTransportControlsSessionManager por meio de Windows PowerShell 5.1. Não exigem Premium, chaves de API ou login adicional, mas dependem dos controles oferecidos pelo player e das restrições da conta/faixa. Não controlam sessões de navegadores nem outros apps.
- Comandos locais: `abre Spotify`, `pausa a música`, `despausa a música`, `pula essa música`, `música anterior`, `qual música está tocando?`. `toca Henrique e Juliano` e `pesquisa Djavan no Spotify` abrem a pesquisa no navegador; não iniciam uma música automaticamente. A busca envia apenas o termo ao site do Spotify quando solicitada. Internet continua necessária para streaming.
- O processo principal aceita apenas ações predefinidas; o script PowerShell é fixo, sem interpolação de texto do usuário. Não usa shell arbitrário, privilégios administrativos, alteração de políticas do Windows, acesso a senha ou cookies. Não há fallback para teclas multimídia que poderiam afetar outro app. Nenhum comando de transporte é repetido automaticamente. O resultado indica se o player aceitou a ação, e o estado retornado pode levar algum tempo para refletir a mudança.
- Não implementados nesta etapa: controle de dispositivos Spotify Connect, volume, capas de álbuns, pesquisa com reprodução direta, voz e presença inteligente. O ícone musical é apenas decorativo.
- Para operar sem IA, selecione Local (sem IA) em Configurações e salve; as chaves já armazenadas não precisam ser apagadas. Os comandos de mídia são locais mesmo com um provedor de IA selecionado.
- Versão de pacote mantida em 0.2.1 (Music). Sem dependências novas; o lockfile existente continua válido. O código nativo requer validação real em Windows com Spotify aberto. Os testes de transporte aqui usam respostas simuladas; o CI Windows também verifica a sintaxe PowerShell.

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

Ferramentas tipadas com validação no main, lembretes persistentes, fallback opcional entre provedores, atualizações por Releases, presença inteligente, reconhecimento/síntese de voz, volume e recursos avançados de mídia, NEXO Food e Android.

## Context Presence (v0.2.1)

- **Inteligente** (padrão): o NEXO permanece clicável no topo da área de trabalho. O movimento do mouse e a inatividade não controlam mais a visibilidade. Quando a janela ativa de outro programa sobrepõe a região da ilha, ele se oculta; volta quando o desktop ou uma região livre permanece disponível por aproximadamente 450 ms, sem roubar foco. Se a janela ativa não sobrepõe a ilha, ela pode continuar visível.
- **Discreto**: usa um canto livre se a janela ativa cobrir a ilha; se ambos os cantos estiverem ocupados, oculta. A troca de canto só ocorre nesse contexto. **Sempre visível** mantém a ilha no topo. Todos recolhem o painel quando perde foco.
- Para abrir durante a ocultação, use Ctrl + Alt + N (ou Ctrl + Alt + Shift + N se o primeiro estiver ocupado) ou o ícone roxo da bandeja. A opção Ocultar até chamar continua disponível. Se não houver atalho nem bandeja, o modo Sempre visível é forçado para preservar o acesso.
- A detecção usa um único processo auxiliar local do PowerShell/Win32, consultando a categoria da janela ativa e suas coordenadas a cada 250 ms. Não lê títulos, conteúdo das janelas, teclas ou imagens, não grava histórico e não envia informações pela internet. A classificação é geométrica: não interpreta o conteúdo da tela nem detecta todas as sobreposições de janelas em segundo plano. Se o auxiliar não funcionar, mantenha o acesso por atalho/bandeja ou use Sempre visível. O movimento do cursor continua sendo usado somente para olhar do robô e, no modo Discreto, para evitar um canto ocupado pelo ponteiro.
- Mantém Spotify, expressões, timers e Daily Island. Os testes de política e IPC simulam a janela ativa. O teste nativo do auxiliar e a verificação de foco, DPI e comportamento Win+D precisam ser executados no Windows. Não altera dependências, lockfile ou workflow.

## Daily Island (revisão visual)

Rotina compacta, sem cabeçalho ou rodapé permanente, com superfícies pretas e destaques roxos discretos. A janela varia de tamanho conforme a etapa. A navegação aparece ao passar o mouse ou ao focar os controles pelo teclado. A narração continua opcional e usa a voz do Windows. A previsão destaca cada horário e altera os efeitos de fundo conforme os dados do Open-Meteo; o mapa local é uma representação geográfica simplificada, não um mapa de ruas. As notícias são manchetes reais do RSS, com links para a fonte. O Spotify consulta a sessão de mídia existente e não começa playlists automaticamente. Nenhuma dependência nova.

Validação: testes unitários e prévia Chromium com IPC/dados simulados; animação nativa da janela, voz e fontes reais dependem de validação no Windows.
