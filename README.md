# NEXO Core 0.3.0 — modo local e identidade fosca

Atualização incremental sobre Context Presence + Daily Build. Substitua os arquivos deste ZIP na raiz do repositório atual; não apague os outros módulos. O mesmo appId e as dependências foram preservados. O package.json agora indica 0.3.0; no package-lock.json existente altere somente os campos version da raiz e de packages[""], de 0.2.1 para 0.3.0. Não altere as versões das dependências nem gere um lockfile novo. O workflow existente continua sendo utilizado.

## Alterações
- Barra de 290 x 40 DIP no topo, robô vetorial menor, acabamento preto/roxo fosco; brilho forte removido. Mantém o painel com navegação e recursos já existentes. O nome da faixa do Spotify aparece quando uma sessão nativa recente confirma reprodução; consulta silenciosa a cada 30 segundos apenas com a barra visível (20 segundos na aba Música). Pode haver atraso no nome da faixa; não é sincronização em tempo real.
- Presença contextual: permanece acessível no desktop, recolhe/oculta conforme a janela ativa. Mantém Ctrl+Alt+N e bandeja.
- 13 expressões existentes preservadas, com acabamento revisado, reação à digitação no próprio chat, movimento musical discreto e reação ao despertar. O olhar continua local, em intervalos de 100 ms quando ativo, com limiar para evitar alterações SVG redundantes. Ao ocultar, suspende consultas de olhar e animações do personagem; não monitora teclas de outros aplicativos. Timers continuam ativos durante a sessão, não são persistentes após sair do NEXO.
- IA generativa desativada na interface e no processo principal, inclusive em instalações com provedor anteriormente escolhido. Chaves cifradas não são apagadas. Fola em nuvem indisponível; a narração inteira do Daily permanece desligada nesta etapa. Código local de voz existente preservado para evolução futura. Microfone ainda não implementado.
- Daily Build: escaneamento, mapa mantido no fundo, cabeçalho fixo, cards construídos um por um, destaque sequencial e do horário atual e maior chance de chuva quando disponível. Transições automáticas independentes de voz. Open-Meteo com tentativa alternativa MET Norway/cache, e tratamento de indisponibilidade. Fontes dependem de internet; não simulam informações reais. Use Minha rotina, Clima ou Vai chover hoje? (comandos locais). A consulta direta usa a cidade selecionada.
- O modo local reconhece um conjunto delimitado de frases; não substitui um modelo generativo. O Spotify, tarefas, notas e atalhos existentes foram mantidos.

## Validação
125 testes Node aprovados, 2 ignorados por exigirem Windows, 0 falhas. Sintaxe JS verificada. Teste Chromium com IPC e dados simulados (CSP removida somente no harness, preservada no aplicativo): dimensões compactas, faixa de música, reação à digitação, consulta climática local, ausência de chamada de IA com configuração antiga, suspensão de consultas ao esconder. Teste de Daily com temporização acelerada: cinco cards progressivos, mapa idêntico durante a transição, temperatura fixa, horário atual e maior chance de chuva, avanço até Spotify sem voz, recuperação de HTTP 503. Nenhum erro JS observado. Pendentes: build Windows, redimensionamento nativo, áudio, consultas reais, uso de CPU/RAM e comportamento global do cursor e presença. Não há garantia de meta de CPU/RAM sem medição no Windows.

## Instalação
Publique o patch na raiz e confira a compilação na aba Actions. Feche a versão em execução antes de instalar a nova. Não envie node_modules, dist, arquivos de configuração pessoais ou credenciais. Este patch não substitui o lockfile nem o workflow. O código não foi publicado diretamente, pois o acesso ao GitHub é somente leitura.

---

## Histórico técnico das versões anteriores (pode conter recursos hoje desativados)

# Atualização Daily Island — Mapa, clima e voz neural (v0.2.1)

Esta atualização incremental parte do pacote Context Presence. Mantenha `package-lock.json` e o workflow atuais. A localização agora é uma etapa independente, com aproximação geográfica animada e marcador. Ela aparece mesmo com a apresentação automática desativada, permanece por pelo menos 4,8 s em modo automático e aguarda a narração, quando ligada. A cidade é a configurada pelo usuário, não a localização GPS. Se a consulta falhar, somente a cidade padrão Criciúma dispõe de coordenadas aproximadas locais; outras cidades exibem coordenadas indisponíveis. O mapa Natural Earth continua simplificado, não serve para navegação. A previsão usa o indicador `is_day` do Open-Meteo e ícones SVG/CSS com sol, nuvens, chuva, trovoadas, neve ou lua. O ícone principal e a temperatura acompanham o horário selecionado. A voz continua opcional e a rotina pode ser pausada.

## Voz feminina: Fola e Dii

Em Configurações > Voz do NEXO, selecione Dii (local, padrão), Fola Assistente pessoal, Fola Mordomo ou Windows. Depois abra Minha rotina e ative Voz. A voz está disponível na rotina diária; não há reconhecimento de fala nem narração geral do chat neste pacote.

Fola é experimental e usa `gemini-3.8-flash-tts` com `voiceName=Fola` e dois estilos de interpretação. Reutiliza a chave Gemini já protegida pelo Windows, independentemente do provedor de chat. Use apenas um projeto Gemini sem faturamento. O NEXO não consegue verificar o plano nem impedir cobrança caso o projeto seja pago. Consulte https://ai.google.dev/gemini-api/docs/pricing. O serviço pode recusar a chave gratuita ou a voz. A configuração de voz em nuvem é opcional; os textos da saudação, cidade, clima e notícias são enviados ao Google, que pode usar dados da camada gratuita para melhorar seus produtos. As tarefas e a faixa do Spotify permanecem locais. Nenhuma credencial aparece no renderer. O áudio é reproduzido em memória, sem salvar gravações em disco. Não há envio da amostra WAV do usuário.

Se a API falhar, o NEXO tenta Dii e depois a voz portuguesa do Windows (preferência feminina pt-BR). Há timeout de 20 segundos para síntese na nuvem, pausa de cinco minutos após falha e limite de 20 solicitações por dia UTC por processo (reiniciar reinicia o contador; não representa garantia de franquia). Sem retry automático. Trocar de cena, pausar ou fechar cancela o pedido e a reprodução. A voz local é usada sem chamadas ao Gemini quando escolhida. O modelo Piper é carregado a cada fala e pode levar alguns segundos.

### Instalar a voz Dii uma única vez (opcional)

Instale Python 3.12 x64 de https://www.python.org/downloads/ com o launcher `py`, se ainda não o tiver. Abra PowerShell normal, sem administrador. Execute:

```powershell
$dir = Join-Path $env:LOCALAPPDATA 'NEXO-Voice'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
py -3.12 -m venv "$dir\venv"
& "$dir\venv\Scripts\python.exe" -m pip install piper-tts==1.8.0
```

Baixe os dois arquivos originais da voz, sem baixar o checkpoint de treinamento:

- https://huggingface.co/Phoonnx/pipertts_pt-BR_dii/resolve/main/dii_pt-BR.onnx
- https://huggingface.co/Phoonnx/pipertts_pt-BR_dii/resolve/main/dii_pt-BR.onnx.json

Salve ambos, com os nomes originais, em `%LOCALAPPDATA%\NEXO-Voice` (digite esse caminho na barra do Explorador). Não envie essa pasta ou o modelo ao GitHub. Reinicie o NEXO. Modelo de aproximadamente 63,5 MB, dependências Python adicionais. Compatibilidade da voz com Piper e reprodução real ainda precisam de validação no Windows.

Dii: TigreGotico Lda / Phoonnx (https://huggingface.co/Phoonnx/pipertts_pt-BR_dii), CC BY-NC-ND 4.0, uso pessoal não comercial, sem derivados. Motor Piper atual: https://github.com/OHF-Voice/piper1-gpl (GPL-3.0-or-later; instalação separada). O repositório original rhasspy/piper foi arquivado. O pacote não distribui Piper nem a voz Dii. Não utilizar a voz para atividades comerciais sem autorização do titular.

### Testes e limitações

117 testes aprovados, 2 ignorados por exigirem Windows, 0 falhas. Testes incluem requisição Gemini simulada, formato WAV/PCM, tratamento de quota, fallback, cancelamento e etapas privadas. A correção de mapa e clima foi preservada da atualização anterior. O build, a interface das novas configurações, o áudio real no Windows, o acesso Fola na conta gratuita e a compatibilidade Dii/Piper precisam de validação. Nenhuma dependência npm foi alterada. O patch antigo v0.3.0 do Claude não foi aplicado. Hermes Agent é referência futura de memória e automação, não uma dependência deste pacote.

---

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

## Daily Scan — revisão de fluidez e disponibilidade

- A previsão começa a ser consultada ao abrir a rotina. Criciúma tem coordenadas aproximadas locais; outras cidades são resolvidas por geocodificação independente da previsão. Nenhum GPS ou escaneamento do computador é realizado. A animação de escaneamento é uma apresentação da localização configurada.
- A localização abre com mapa, aproximação, faixa de escaneamento e confirmação do marcador, acompanhada de narração opcional. A troca de cena tem saída suave, redimensionamento nativo de 480 ms e entrada progressiva. Mantém navegação, voz Fola/Dii/Windows, tarefas, Spotify e presença contextual.
- Em erros de conexão e HTTP 502/503/504, há uma única nova tentativa após 650 ms. O cache de previsão em memória dura 10 minutos; em caso de falha pode ser mostrado por até 3 horas, explicitamente datado e identificado como salvo. Sem cache, a rotina apresenta um aviso e continua. Não há retry automático em 429. O cache não sobrevive ao encerramento do app.
- Validação: 122 testes Node aprovados, dois ignorados por exigir Windows; Chromium com ponte IPC e dados simulados validou navegação manual e sequência automática acelerada até Spotify, escaneamento, troca dos horários, HTTP 503 e continuação. O harness incorporou os scripts localmente sem CSP por bloqueio de navegação; a CSP do app não foi alterada. A prévia GIF registra a interface no navegador, com mudanças de tamanho simuladas, não o redimensionamento nativo do Windows. Ainda é necessário testar build, transições nativas, voz real e consulta real ao clima no PC. Nenhuma dependência nova.

## Daily Continuous — revisao de estabilidade e animacao (0.2.1)

Atualizacao focada somente na rotina. Abra `Minha rotina` ou `Bom dia, NEXO`. Cada nova abertura inicia a progressao automatica, mesmo se a anterior foi pausada; Voz permanece uma preferencia opcional. A apresentacao explicitamente aberta continua quando perde foco; feche com X, Esc ou o atalho global. O painel normal continua recolhendo ao perder foco. Bloquear a sessao encerra a rotina.

A sequencia abre com a ilha compacta, expande o relogio, apresenta mapa local com aproximacao, varredura em movimento e marcador de localizacao, e preserva o mapa no fundo enquanto exibe a previsao. A consulta meteorologica e as manchetes comecam antecipadamente. O redimensionamento nativo agora confirma a conclusao antes de renderizar a nova cena; a locucao e o tempo minimo da cena sao barreiras independentes. Se o IPC de voz nao responder, o temporizador cancela a fala e segue. O Gemini TTS experimental tem prazo de 9 segundos para gerar audio antes do fallback. Nao altera chaves, APIs de chat, permissao de microfone, controle de Spotify ou dependencias. Nao inicia playlists sem comando.

Se Open-Meteo retornar 502/503/504 ou falhar na conexao, o processo principal pode consultar MET Norway Locationforecast 2.0 (https://api.met.no/weatherapi/locationforecast/2.0/documentation), com coordenadas arredondadas da cidade selecionada e identificador do aplicativo. Fonte alternativa: dados do Norwegian Meteorological Institute, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), adaptados pelo NEXO (horario, arredondamento e icones). Cache em memoria de tres horas para respostas bem-sucedidas; falhas da fonte alternativa tem intervalo minimo de dez minutos. A previsao alternativa nao e uma observacao atual; campos ausentes, como chance de chuva ou minima/maxima, nao sao inventados. Se as fontes estiverem indisponiveis, o mapa permanece independente e a rotina segue com os demais recursos. As duas fontes recebem somente a localizacao configurada, nao GPS nem dados pessoais de notas/tarefas. O provedor pode registrar IP e coordenadas. Nenhuma chave ou API paga adicional.

Validacao: 124 testes Node aprovados, 2 ignorados (Windows), 0 falhas. Teste de interface Chromium com IPC, voz, dados e redimensionamento simulados: sequencia completa ate Spotify, reinicio apos pausa anterior, erro HTTP 503, timeout de voz e continuidade. O ambiente bloqueou navegacao direta, entao o harness incorporou os arquivos e removeu a CSP apenas da copia de teste; a CSP do app permanece intacta. O acesso de rede do ambiente falhou na resolucao DNS do MET Norway. A compilacao, audio real, fontes meteorologicas reais e animacao nativa no Windows ainda precisam de validacao. O mapa e esquematico; nao representa radar meteorologico real. Base: Daily Scan publicado no GitHub, v0.2.1.

## Daily Build — revisao de construcao visual

A rotina diaria usa progressao visual automatica, sem esperar ou chamar TTS. A voz fica temporariamente desativada apenas na rotina; configuracoes e engines existentes sao preservados. O mapa e a previsao compartilham o mesmo elemento de mapa e o mesmo tamanho nativo. A previsao monta o cabecalho atual, depois insere os cards horarias individualmente, destaca-os em ordem e finaliza destacando o horario de referencia da observacao e a maior probabilidade de precipitacao disponivel. O cabecalho nao muda para a temperatura de um horario futuro. A fonte continua Open-Meteo, com MET Norway de reserva e cache, sem raspar Google ou ClicTempo. A varredura e ilustrativa, nao radar real. Dados ausentes nao sao inventados. Controles discretos superiores: pausa, painel, fechar; sem paginacao. A consulta com falha mantem o mapa e segue para as tarefas. O Spotify permanece no final.

Validacao: 124 testes Node aprovados, dois ignorados por exigirem Windows. Teste Chromium com ponte IPC e dados simulados: insercao 1/2/3/4/5, identidade do elemento do mapa, cabecalho fixo, destaque da hora e do maior percentual, fonte visivel sem corte em 510 x 236, ausencia de paginacao e chamadas TTS, chegada ao Spotify, erro HTTP 503 e continuidade. Teste de interface com temporizadores acelerados; previa GIF em ritmo normal. A janela nativa Electron e as consultas reais ainda exigem teste no Windows. Sem novas dependencias nem alteracao de lockfile.
