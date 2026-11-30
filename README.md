# NEXO Daily Flow + Corner Presence (v0.2.1)

Pacote cumulativo: inclui a presença nos cantos, os comandos naturais do Spotify e a nova rotina cinematográfica. Sem novas dependências npm. Mantenha o package-lock.json e o workflow atuais. O rodapé identifica Daily Flow.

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

## Corner Presence (v0.2.1)

- **Inteligente** (padrão): a barra do topo se recolhe para um rosto de 86 × 60 no canto inferior, acima da barra de tarefas, durante atividade contínua (aprox. 1,2 s) ou ao se aproximar da região das abas. Se o cursor se aproxima do rosto, ele troca entre canto inferior direito e esquerdo, com intervalo mínimo de 600 ms. O rosto não captura cliques. Volta ao topo após cerca de 3 s de inatividade e 650 ms de área livre.
- **Discreto**: barra no topo até o cursor se aproximar; então vai para o canto livre e retorna após a área ficar livre. **Sempre visível** mantém a barra compacta. Todos recolhem o painel quando perde foco.
- Para abrir durante o modo de canto, use **Ctrl + Alt + N** (ou Ctrl + Alt + Shift + N se o primeiro estiver ocupado) ou o ícone roxo da bandeja. A opção Ocultar até chamar continua disponível. Se não houver atalho nem bandeja, o modo Sempre visível é forçado para preservar o acesso.
- Usa coordenadas de cursor e tempo de inatividade do Windows, sem capturar teclas, imagens ou títulos de janelas. Não detecta especificamente jogos ou vídeo em tela cheia. Timers seguem ativos enquanto o processo estiver aberto; sair do aplicativo encerra timers em memória.
- Mantém as expressões, olhos, brincadeiras espontâneas, comandos locais e ajustes de linguagem do Spotify da atualização anterior. Sem dependências novas; lockfile e workflow permanecem iguais. Testes unitários simulam geometria, política, foco, troca de canto, recuperação e passagem de cliques. A validação nativa no Windows continua necessária.
