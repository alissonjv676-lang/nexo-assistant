# NEXO Local Voice 0.6.0

Atualização cumulativa para Windows sobre a versão publicada 0.5.0, incluindo integralmente o patch Daily Motion 0.5.1. Modo local, sem novas dependências npm.

## Instalação 0.6.0

1. Faça backup do repositório (Code > Download ZIP).
2. Extraia este pacote e envie os arquivos para a raiz do GitHub, substituindo os homônimos. Não apague os demais arquivos. A 0.5.1 não precisa ser instalada separadamente.
3. Preserve `.github/workflows/windows.yml`, `package-lock.json`, `sync-lock.js` e `media.test.js` do GitHub. O workflow existente sincroniza os campos de versão e verifica as dependências antes de `npm ci`.
4. Commit: `Release NEXO Local Voice v0.6.0`. Valide a compilação em Actions antes de instalar o artefato `NEXO-Windows-x64`. Feche o NEXO antigo; appId e arquivos de dados foram preservados.

## Voz local: o que mudou

- Microfone no chat ou atalho global Ctrl+Alt+V (se registrado). Sessão curta e explícita, português brasileiro, usando System.Speech. O NEXO não escuta em segundo plano e não há wake word. Dizer “Ei, NEXO” no início de um comando é opcional, após ativar a escuta.
- Com confiança do reconhecedor de pelo menos 0,75, comandos locais predefinidos de mídia, volume, relógio, clima, bateria, PC e rotina podem executar diretamente. Confiança ausente ou menor, comandos de escrita, pesquisa de música, sites e outros pedidos ficam no campo de texto para revisão/Enter. Não há shell arbitrário.
- Clicar novamente no microfone, recolher a janela, mudar de seção, ocultar ou bloquear a tela interrompe a escuta de comandos. Sessões de ditado e comandos não usam o microfone simultaneamente. Ctrl+Alt+D continua separado e copia o ditado para colagem manual.
- Em Configurações > Voz local do NEXO, ative opcionalmente as respostas faladas ou use Testar voz local. O teste identifica o motor efetivamente utilizado. O Piper Dii é preferido quando já estiver instalado; fallback para a voz em português do Windows, com preferência feminina, não garantida se não houver voz feminina. Nenhuma chave de API é usada. Respostas faladas são opcionais e limitadas; notas, tarefas e memórias não são lidas em voz alta automaticamente. A narração do Daily permanece desativada.
- O reconhecimento exige um reconhecedor pt-BR compatível com System.Speech instalado no Windows, além de permissão de microfone para aplicativos desktop. O pacote de idioma do Windows por si só pode não fornecer esse reconhecedor. Se ausente, o NEXO informa explicitamente, e todos os comandos continuam disponíveis por texto. Vosk/Whisper e ativação por palavra-chave não estão incluídos.
- Piper é opcional, não vem no ZIP. O código existente procura `%LOCALAPPDATA%/NEXO-Voice/venv/Scripts/python.exe`, `%LOCALAPPDATA%/NEXO-Voice/dii_pt-BR.onnx` e `%LOCALAPPDATA%/NEXO-Voice/dii_pt-BR.onnx.json`. É preciso que o ambiente Python tenha `piper-tts` compatível, e que os arquivos do modelo Dii provenham de uma fonte confiável e sejam autorizados para o uso desejado. Confira a licença do modelo. Não execute instaladores desconhecidos. O indicador de arquivos encontrados não confirma execução: use Testar voz local.

## Validação 0.6.0

Node 22/Linux: 161 testes, 158 aprovados, 0 falhas e 3 ignorados por exigir Windows. O conjunto foi executado numa reconstrução cumulativa dos pacotes anteriores; o teste media.test.js local equivalente usa stdin para a validação PowerShell. O arquivo media.test.js já corrigido no GitHub não faz parte deste patch. Teste Chromium por harness em memória, usando a interface e scripts reais com IPC simulado: nenhuma escuta na inicialização, botão e atalho simulado, roteamento Spotify, revisão de escrita/baixa confiança, cancelamento e resultado tardio, reconhecedor ausente, resposta falada simulada e interrupção ao ocultar. A navegação direta foi bloqueada; o harness não verifica CSP nativa, captura real de áudio, voz instalada, dispositivos, registro real de atalho ou instalador Electron. Não foi medido consumo de CPU/RAM.

---

## Histórico 0.5.1 — Daily Motion


## Instalação histórica 0.5.1 (não executar separadamente)

1. Faça backup do repositório atual (Code > Download ZIP).
2. Extraia o patch 0.5.1 e envie seus arquivos diretamente para a raiz do GitHub, substituindo os homônimos. Não exclua outros arquivos.
3. Preserve `.github/workflows/windows.yml`, `sync-lock.js`, `package-lock.json` e `media.test.js`. O workflow atual sincroniza a versão do lockfile antes de `npm ci`. Para build local, execute `node sync-lock.js` antes de `npm ci`.
4. Commit: `Release NEXO Daily Motion v0.5.1`. Aguarde os testes e o build no GitHub Actions; baixe NEXO-Windows-x64, feche o aplicativo antigo e execute o instalador. O appId e os dados locais não mudaram.

## Novidades 0.5.1

- Localização: mapa sozinho, zoom vetorial, feixe de varredura azul, identificação progressiva da cidade e confirmação. O mapa permanece montado enquanto o clima entra. Não é GPS nem radar real.
- Clima: cabeçalho fixo; cinco cards (quando fornecidos pela fonte) construídos um por um, com entrada de 640 ms e intervalo de 740 ms no ritmo Natural; foco sequencial, barra de leitura animada e destaque da chuva. Localização e clima compartilham dimensões de 560 × 260, limitadas à área de trabalho. As preferências de velocidade continuam preservadas. Falhas de clima não interrompem a apresentação. A opção de acessibilidade do Windows para reduzir movimento é respeitada.
- Player: ilha musical de 440 × 214, capa real quando fornecida pelo Windows, faixa/artista, progresso, tempo restante, data/hora, controles locais e equalizador decorativo animado apenas enquanto a sessão Spotify informa Playing. O equalizador não mede áudio e não acessa microfone. Estado consultado aproximadamente a cada 10 segundos na ilha e na aba de música, ou 20 segundos na barra compacta; comandos locais atualizam após retorno do Windows. Atrasos da consulta e do sistema podem afetar a atualização. Não há painel de letras nesta versão (a leitura LRC legada permanece no código nativo, sem interface).
- Animações CSS leves, um player DOM persistente por visita, sem dependências novas. A IA e a narração do Daily continuam desligadas; memória e avatar permanecem.

## Validação 0.5.1

Node 22/Linux: 151 testes, 148 aprovados, zero falhas, 3 ignorados por exigir Windows. Chromium: interface real carregada em harness com IPC, clima, notícias e Spotify simulados, relógio acelerado. Verificados mapa persistente, entrada de 0 a 5 cards, foco, temperatura fixa, destaque da chuva, player, pausa/retomada, perda da sessão, aba de música e continuidade após HTTP 503. Navegação direta bloqueada pelo ambiente; CSP nativa, instalador, APIs reais e dispositivos Windows ainda precisam ser verificados. Não se mediu consumo de CPU/RAM.

## Novidades 0.5.0

- Identidade preta predominante, detalhes em azul/ciano/violeta; personagem vetorial original, sem imagens pesadas. 13 expressões, olhar global, reação de curiosidade à aproximação, alegria ao voltar ao desktop, expressões contextuais e animações suspensas quando oculto. Painel de início com atalhos para a rotina e memória. Mantida a estrutura de navegação existente, não é uma reprodução pixel a pixel do mockup.
- Daily: velocidade Natural por padrão, Mais rápida e Relaxada em Configurações. Preparação 2,7 s, relógio 5 s, mapa com varredura 3 s + confirmação 1,1 s; cada card climático aparece em 0,6 s, destaque por 1,8 s, chance de chuva por 3 s. Tempos multiplicados pelo fator de velocidade (0,8/1/1,35). A transição usa uma ilha nativa única e crossfade de conteúdo; mapa preservado entre localização e clima. Nenhuma dependência da voz. Previsão atual fixa no cabeçalho. Tarefas aparecem progressivamente. O tempo total varia conforme as notícias, tarefas, clima e conexão; cerca de 50–60 s até Spotify no ritmo Natural com dados completos.
- Presença: deduplicação das amostras de janela ativa, notificação de mudanças relevantes ao processo principal, polling de segurança a cada 200 ms, menor frequência de chamadas redundantes e cursor consultado na política de presença somente no modo Discreto. O auxiliar nativo ainda usa amostragem a cada 140 ms, com heartbeat. Não implementa SetWinEventHook. A janela não fecha ao perder o foco para o seletor de arquivos do NEXO. Redimensionamento da rotina em até cerca de 30 atualizações/s, com deduplicação. Os ganhos reais precisam ser medidos no Windows.
- Memória: migração dos registros anteriores preservando IDs, títulos e valores; categorias, tags, pesquisa sem acentos, edição, exclusão confirmada e relações explícitas. Grafo SVG interativo limitado a 50 nós visíveis; filtros/busca permitem ver outras memórias. Exportação manual por seletor de diretório cria pasta nova com NEXO.md e uma nota .md por memória, links wiki compatíveis com Obsidian. Não altera vaults existentes. O grafo não é um motor de IA nem um clone integral do Obsidian. Os comandos locais incluem `Lembra que gosto de rock`, `Abre minhas memórias` e `O que você sabe sobre música?`.
- A memória continua local, não criptografada; não armazene senhas. Arquivos de backup podem conter registros anteriores após uma exclusão. A exportação Markdown também contém os dados cadastrados, compartilhe somente se desejar. Não há aprendizado automático ou IA ativa.

## Validação desta atualização

Testes Node no Linux, incluindo regressões, migração, busca, edição, exportação, relações e presença: consulte TESTES-0.5.0.txt. Os testes exclusivos do Windows permanecem ativos e são executados pelo GitHub Actions. Teste de interface Chromium com IPC e respostas de rede simuladas, scripts carregados pelo harness e tempo acelerado: memória CRUD e busca, grafo, 13 expressões (inspeção visual), clima progressivo e continuação com HTTP 503 até Spotify. A navegação local foi bloqueada no ambiente; CSP nativa, instalador, APIs reais, consumo de CPU/RAM e integração Windows não foram verificados. Não publicar a versão como estável antes de validar em Windows.

## Recursos preservados da versão 0.4.0

- Spotify: controles nativos exclusivos do Spotify, título/artista/álbum, capa JPEG/PNG se fornecida pela sessão Windows, duração e posição quando publicadas. Nenhum dado é inventado se indisponível. Progresso extrapolado apenas durante reprodução. Volume e mudo via Core Audio do dispositivo padrão (não apenas Spotify). Pesquisa abre resultados, não inicia faixa específica.
- Letras: o código legado de importação LRC permanece, mas o painel de letras foi removido a partir da 0.5.1.
- Ferramentas > Widgets: relógio, bateria, PC, clima, foco, tarefas, agenda. Personalize seleção; opção de janela desktop não focável e transparente a cliques. A janela não é um widget anexado ao papel de parede; é uma janela comum sem sempre-no-topo, de posição fixa. Dados do PC e clima dependem das fontes reais. Clima desktop inicialmente Criciúma, atualizado quando a cidade é consultada no painel durante a sessão.
- Foco, timers e lembretes: persistentes no processo principal e no disco. Avisos ao terminar enquanto o NEXO está aberto; lembretes vencidos com app fechado são tratados na próxima abertura. Não iniciam o PC, não rodam com o NEXO fechado, não bloqueiam apps. Uma sessão de foco por vez.
- Agenda: calendário mensal, compromissos por data e horário; cadastro e exclusão locais. Compromissos não geram alarmes automaticamente.
- Memória: cadastro explícito de preferências e procedimentos, sem IA, inferência ou coleta em segundo plano; não há grafo semântico.
- Automações: agendamento diário de aviso, foco de 25 minutos ou rotina diária. Executam se o NEXO estiver ativo no minuto escolhido, uma vez por dia. Sem shell ou comandos arbitrários. Pode pausar/excluir. Não há recuperação de automações perdidas com app fechado.
- Histórico: opcional, desativado por padrão, registra tipo/resultado/data dos comandos do chat e automações; não registra textos privados. Até 200 registros. Desativar impede novos registros; apagar limpa a lista corrente. Backups locais da última gravação podem conter registros anteriores.
- Ditado: Ctrl+Alt+D (se registrado) inicia uma sessão local de reconhecimento System.Speech e copia o resultado para o clipboard; pressione Ctrl+V no WhatsApp ou outro programa. Ou abra Ferramentas > Ditado, revise e copie manualmente. Exige reconhecedor pt-BR compatível com System.Speech e permissão de microfone do Windows para apps desktop. Pode não existir em certas instalações. Não há Vosk embutido, escuta contínua, auto-colagem ou envio automático. A fala não é gravada em arquivo pelo NEXO. Não use em campos sensíveis. Cancelar no painel interrompe a sessão. O atalho não deve ser interpretado como garantia de um reconhecedor instalado.
- Personalidade: conserva 13 expressões, olhar global, brincadeiras, cochilo e presença contextual; novas ações locais mostram comemoração e o ditado ativa expressão de escuta. Mantém acabamento fosco. Consultas e animações são reduzidas quando oculto.
- Daily: mantém o mapa animado, construção progressiva dos cinco cards, cabeçalho estável, destaques por horário/chuva, fonte Open-Meteo com fallback MET Norway e cache quando disponível. Clima e notícias precisam de internet. O mapa é esquemático, não radar real. Sem narração para evitar travamentos.

## Segurança e limites
Ações são predefinidas, parâmetros validados no main, IPC restrito, contextIsolation/sandbox, CSP, sem execução de comandos livres. Configurações de IA antigas continuam protegidas, mas o chat não chama APIs de IA. Dados Core Plus são salvos no userData, com backups/recuperação do mecanismo existente. Não compartilhe userData. Não é criptografia para notas/memórias; não grave senhas. A janela de widgets recebe só os dados necessários, não conteúdo das memórias. A atualização não inclui novas credenciais ou modelo de voz. A integração Piper permanece opcional para respostas locais; não é usada na rotina. Não há Android, NEXO Food ou integração IA ativa nesta etapa.

## Validação original da versão 0.4.0
`npm test`: testes automatizados Node, incluindo regressões, persistência, automações, LRC, normalização do lockfile, validação de volume e respostas simuladas de reconhecimento. Testes PowerShell são ignorados no Linux e executados no Windows CI. O teste de interface Chromium usa a interface real com ponte IPC simulada e scripts inseridos pelo harness, porque o ambiente bloqueia navegação local; não verifica CSP nativa, dispositivos, voz, capa real, conectividade meteorológica ou instalador. Não houve validação física do Windows nem medição real de CPU/RAM. Verifique o GitHub Actions e teste as funções nativas antes de considerar a versão estável.
