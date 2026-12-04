# NEXO Unified 0.6.3 — Desktop Presence & Voice

Código-fonte cumulativo para Windows. Mesclagem da série NEXO 0.4.0–0.6.0 com o patch da rotina diária do Claude (arquivo nexo-v0.5.0-atualizacao.zip). Não é necessário instalar versões intermediárias. A IA generativa e a narração da rotina continuam desativadas. Sem novas dependências npm.

## Instalação

1. Faça backup do repositório (Code > Download ZIP). Se houver modificações locais do Claude Code que não foram enviadas, compare antes de substituir.
2. Extraia este pacote. Envie todos os arquivos da raiz, incluindo package.json e package-lock.json, substituindo homônimos. O diretório .github contém o workflow anterior inalterado: não precisa substituí-lo se o mesmo já estiver no GitHub. Se o navegador não enviar .gitignore, edite-o manualmente com o conteúdo do pacote.
3. Apague do repositório o ZIP antigo `nexo-v0.2.1-daily-flow-atualizacao.zip`, se ainda existir. Não envie este ZIP inteiro ao GitHub.
4. Commit: `Release NEXO Unified v0.6.3`. Abra Actions > Build Windows. O workflow continua validando dependências e executando npm ci, npm test e npm run build. O lockfile já está sincronizado em 0.6.3.
5. Se o build ficar verde, baixe NEXO-Windows-x64. Feche o aplicativo anterior, instale NEXO Setup 0.6.3.exe. O appId local.nexo.assistant e os esquemas de dados foram mantidos. Faça backup de dados locais antes da instalação; não compartilhe userData.

## Correções da 0.6.3 — presença contextual

- Modo Inteligente (padrão de instalações novas): a barra compacta aparece somente quando a área de trabalho do Windows foi confirmada. Qualquer outro aplicativo ativo, mesmo em outro monitor ou uma janela pequena, oculta o NEXO. Não depende de saber se existem abas, de ler URLs ou de capturar tela. Em caso de estado desconhecido, detector sem resposta ou erro de geometria, fica oculto até confirmar o desktop. O retorno exige 450 ms de contexto estável.
- A barra automática deixou de ser uma janela sempre no topo: outra camada de proteção contra cobrir abas e menus. O painel ou Daily abertos explicitamente podem ficar no topo; o painel recolhe ao perder foco, e existe uma checagem de reserva se o evento de blur for perdido. O Daily aberto manualmente continua até fechamento explícito, como antes. As preferências de presença previamente salvas são mantidas; selecione Configurações > Presença inteligente > Inteligente — somente no desktop se tiver escolhido outro modo.
- Inicialização sem sobreposição: aguarda a confirmação da área de trabalho antes de mostrar a barra. Em caso de falha, o monitor nativo descarta o estado anterior e tenta reiniciar em intervalos crescentes de 2 a 30 segundos, sem abrir vários processos. A interface indica se a detecção está ativa ou em recuperação. Nenhum título, URL, nome de aplicativo, texto digitado ou conteúdo de janelas é salvo ou enviado.
- Atalho Ctrl+Alt+N (ou alternativa indicada nas configurações) e ícone da bandeja continuam abrindo o painel mesmo oculto. O modo Sempre visível continua disponível por opção do usuário; se atalho e bandeja estiverem indisponíveis, é usado como fallback para evitar perder acesso. O modo Discreto usa apenas cantos livres quando a geometria é conhecida.
- A rotina diária programada abre automaticamente somente quando o desktop estiver ativo e o NEXO não estiver expandido/oculto manualmente/bloqueado. Caso contrário, envia uma notificação, sem tomar o foco. Não existe fila automática para abrir depois; abra pelo menu quando desejar.
- Menos atualizações de interface quando oculto, retirada do tooltip longo da barra, atualização de mídia ao retornar à área de trabalho. Nenhuma alteração de dados ou dependências npm. Mantém todas as correções de 0.6.2.

### Teste no Windows após instalar

1. Abra o painel com Ctrl+Alt+N, selecione o modo Inteligente e clique em Aplicar modo. Feche o painel e volte ao desktop (Win+D ou minimize as janelas). Confira o retorno da barra sem foco.
2. Abra Chrome/WhatsApp/Spotify, alterne abas, maximize e restaure uma janela. A barra deve sumir. Volte ao desktop. Teste também com dois monitores; a regra inteligente oculta a barra quando qualquer outro aplicativo estiver ativo.
3. Com um aplicativo aberto, chame o painel pelo atalho e recolha. A barra deve continuar oculta. Se não aparecer no desktop, abra pelo atalho/bandeja e confira a mensagem Detecção de janelas. Não altere permissões administrativas ou políticas do PowerShell.
4. Teste Spotify reproduzindo/pausado e o microfone após a instalação opcional do Vosk. O indicador de música pode ser desativado em Movimento e rotina diária.

## Correções da 0.6.2 incorporadas

- Equalizador: a regra CSS de movimento reduzido deixava as cinco barras estáticas. Agora o NEXO tem uma preferência explícita, ligada por padrão, em Configurações > Movimento e rotina diária. Somente o indicador de música ignora a configuração de movimento reduzido quando esta opção está ativada; as demais animações preservam suas regras de acessibilidade. Em pausa ou sem sessão, as barras ficam estáticas. O estado repetido não reescreve atributos desnecessariamente. Não captura áudio.
- Diagnóstico separado da síntese de voz: Configurações > Voz local do NEXO > Diagnosticar reconhecimento informa se o Vosk ou System.Speech está disponível, e detecta dependências ausentes ou dispositivo de entrada indisponível. Não inicia gravação nessa verificação; no Vosk, verifica o dispositivo padrão e formato de entrada. A leitura real do microfone só ocorre na sessão solicitada.
- A instalação do Vosk não altera o Piper Dii nem os dados do NEXO. O reconhecimento acontece em processo separado, iniciado somente por uma sessão de comando/ditado, com timeout e cancelamento. Não grava arquivos de áudio, não usa API nem envia a fala pela rede. Modelo pequeno: pode cometer erros; comandos de confiança baixa exigem revisão.

### Instalar o reconhecimento offline (uma vez)

1. Instale o NEXO 0.6.3 pelo workflow como de costume.
2. Na pasta **extraída deste ZIP de código-fonte**, abra `Instalar-Voz-NEXO.cmd` (ele usa `setup-voice.py` na mesma pasta). Não execute arquivos de origem desconhecida. Leia a confirmação; digite S para prosseguir. Não é necessário administrador.
3. Caso o script peça Python, instale o Python 3.11 ou 3.12 x64 com o Python Launcher (py.exe) pelo site https://www.python.org/downloads/windows/ e abra o script novamente.
4. O script cria um venv separado em `%LOCALAPPDATA%\NEXO-Recognition`, instala vosk 0.3.45 e sounddevice 0.5.3 via PyPI e baixa o modelo `vosk-model-small-pt-0.3` (aproximadamente 31 MB) do site oficial https://alphacephei.com/vosk/models. Instalação requer internet. O modelo tem licença Apache 2.0; os pacotes e suas dependências têm suas próprias licenças. O script verifica o carregamento do modelo, mas não usa o microfone. O download do modelo usa HTTPS; não há checksum independente publicado nesta integração. As dependências transitivas do Python não estão congeladas.
5. Abra Configurações > Voz local do NEXO > Diagnosticar reconhecimento. Permita acesso ao microfone para aplicativos da área de trabalho em Configurações do Windows > Privacidade e segurança (ou Privacidade) > Microfone. Confirme o dispositivo de entrada em Sistema > Som.
6. No Início, limpe o campo de texto, clique no microfone (ou Ctrl+Alt+V) e diga “pausa a música” após iniciar a escuta. Se a confiança for baixa, revise a transcrição e pressione Enter. A ativação por palavra-chave sem apertar o botão ainda não existe. Ctrl+Alt+D inicia ditado separado; cole com Ctrl+V.
7. Se o diagnóstico falhar, envie a mensagem exibida pelo NEXO ou pelo script de instalação. O modelo permanece instalado nas próximas atualizações. Para desinstalá-lo, feche o NEXO e remova somente `%LOCALAPPDATA%\NEXO-Recognition`.

### Validação registrada na 0.6.2

- 187 testes Node: 184 aprovados, 0 falhas, 3 testes PowerShell exclusivos de Windows ignorados no Linux.
- Chromium com IPC simulado, movimento reduzido ligado: verificadas mudanças reais de `transform` nas cinco barras ao longo do tempo; pausa interrompeu a animação. Foram testados o controle de preferência, diagnóstico simulado, roteamento de fala para Spotify e mensagem de reconhecedor ausente, sem erros de JavaScript.
- Sintaxe de ambos os scripts Python validada. A instalação real do Vosk, o reconhecimento de fala, as permissões de microfone, o Electron nativo e o instalador ainda não foram executados no Windows. Não há garantia de acurácia do modelo pequeno; não há análise de áudio para as barras. Nenhuma dependência npm ou alteração do workflow.

## Rotina diária mesclada

- Nova arquitetura do Claude: janela Electron fixa no tamanho máximo da rotina, ilha interna animada em CSS, camadas persistentes, relógio pausável e cancelável, arquivos daily-flow.js, daily-stage.js e daily.css. IPC daily:hit valida booleano, apenas durante a rotina. O clique é restaurado ao sair, preservando a política dos cantos discretos.
- Nossa identidade visual preta, ciano, azul e violeta, avatar SVG, 13 expressões, memória local, widgets, tarefas, agenda e voz da 0.6.0 foram preservados. O CSS específico da antiga rotina foi removido; o CSS do painel, equalizador e demais componentes foi mantido.
- Localização esquemática antes do clima; mapa permanece no DOM; os cinco cards são inseridos individualmente (não um carrossel); animação de entrada, destaque horário por horário, maior chance de chuva e cabeçalho fixo. Dados reais de Open-Meteo e MET Norway quando disponíveis; nenhum dado inventado se a consulta falhar. O escaneamento é ilustrativo, não radar ou GPS.
- Ritmos rápida (0,8x da duração), natural e relaxada (1,35x da duração). No modo natural, um fluxo completo com cinco horas, quatro tarefas, duas notícias e pico de chuva dura aproximadamente 45–55 segundos, além de eventuais esperas de rede. Prazos de consulta são independentes do ritmo visual. A pausa também bloqueia a progressão de respostas de rede recebidas durante a pausa.
- Player da 0.5.1 mantido: capa quando fornecida pelo Windows, faixa/artista, tempos reais quando disponíveis, controle local e equalizador ligado ao estado de reprodução. Sem letras na ilha. Não usa captação de áudio para animar as barras. O DOM do player não é reconstruído a cada consulta.
- A fase musical permanece até fechar a rotina. A narração da rotina continua desligada para garantir independência da voz.

## Voz local: o que mudou

- Microfone no chat ou atalho global Ctrl+Alt+V (se registrado). Sessão curta e explícita, português brasileiro, usando Vosk quando instalado e System.Speech como alternativa. O NEXO não escuta em segundo plano e não há wake word. Dizer “Ei, NEXO” no início de um comando é opcional, após ativar a escuta.
- Com confiança do reconhecedor de pelo menos 0,75, comandos locais predefinidos de mídia, volume, relógio, clima, bateria, PC e rotina podem executar diretamente. Confiança ausente ou menor, comandos de escrita, pesquisa de música, sites e outros pedidos ficam no campo de texto para revisão/Enter. Não há shell arbitrário.
- Clicar novamente no microfone, recolher a janela, mudar de seção, ocultar ou bloquear a tela interrompe a escuta de comandos. Sessões de ditado e comandos não usam o microfone simultaneamente. Ctrl+Alt+D continua separado e copia o ditado para colagem manual.
- Em Configurações > Voz local do NEXO, ative opcionalmente as respostas faladas ou use Testar voz local. O teste identifica o motor efetivamente utilizado. O Piper Dii é preferido quando já estiver instalado; fallback para a voz em português do Windows, com preferência feminina, não garantida se não houver voz feminina. Nenhuma chave de API é usada. Respostas faladas são opcionais e limitadas; notas, tarefas e memórias não são lidas em voz alta automaticamente. A narração do Daily permanece desativada.
- O reconhecimento clássico do Windows não oferece pt-BR como idioma padrão. A partir da 0.6.2, o NEXO prefere o Vosk local com modelo português, sem conta/API. A instalação do modelo e runtime é separada, explicitamente autorizada pelo usuário. Use o procedimento abaixo. Whisper e ativação automática por palavra-chave não estão incluídos.
- Piper é opcional, não vem no ZIP. O código existente procura `%LOCALAPPDATA%/NEXO-Voice/venv/Scripts/python.exe`, `%LOCALAPPDATA%/NEXO-Voice/dii_pt-BR.onnx` e `%LOCALAPPDATA%/NEXO-Voice/dii_pt-BR.onnx.json`. É preciso que o ambiente Python tenha `piper-tts` compatível, e que os arquivos do modelo Dii provenham de uma fonte confiável e sejam autorizados para o uso desejado. Confira a licença do modelo. Não execute instaladores desconhecidos. O indicador de arquivos encontrados não confirma execução: use Testar voz local.

## Recursos preservados da versão 0.4.0

- Spotify: controles nativos exclusivos do Spotify, título/artista/álbum, capa JPEG/PNG se fornecida pela sessão Windows, duração e posição quando publicadas. Nenhum dado é inventado se indisponível. Progresso extrapolado apenas durante reprodução. Volume e mudo via Core Audio do dispositivo padrão (não apenas Spotify). Pesquisa abre resultados, não inicia faixa específica.
- Letras: o código legado de importação LRC permanece, mas o painel de letras foi removido a partir da 0.5.1.
- Ferramentas > Widgets: relógio, bateria, PC, clima, foco, tarefas, agenda. Personalize seleção; opção de janela desktop não focável e transparente a cliques. A janela não é um widget anexado ao papel de parede; é uma janela comum sem sempre-no-topo, de posição fixa. Dados do PC e clima dependem das fontes reais. Clima desktop inicialmente Criciúma, atualizado quando a cidade é consultada no painel durante a sessão.
- Foco, timers e lembretes: persistentes no processo principal e no disco. Avisos ao terminar enquanto o NEXO está aberto; lembretes vencidos com app fechado são tratados na próxima abertura. Não iniciam o PC, não rodam com o NEXO fechado, não bloqueiam apps. Uma sessão de foco por vez.
- Agenda: calendário mensal, compromissos por data e horário; cadastro e exclusão locais. Compromissos não geram alarmes automaticamente.
- Memória: cadastro explícito de preferências e procedimentos, sem IA, inferência ou coleta em segundo plano; não há grafo semântico.
- Automações: agendamento diário de aviso, foco de 25 minutos ou rotina diária. Executam se o NEXO estiver ativo no minuto escolhido, uma vez por dia. Sem shell ou comandos arbitrários. Pode pausar/excluir. Não há recuperação de automações perdidas com app fechado.
- Histórico: opcional, desativado por padrão, registra tipo/resultado/data dos comandos do chat e automações; não registra textos privados. Até 200 registros. Desativar impede novos registros; apagar limpa a lista corrente. Backups locais da última gravação podem conter registros anteriores.
- Ditado: Ctrl+Alt+D (se registrado) inicia uma sessão local de reconhecimento Vosk (ou System.Speech, quando disponível) e copia o resultado para o clipboard; pressione Ctrl+V no WhatsApp ou outro programa. Ou abra Ferramentas > Ditado, revise e copie manualmente. Exige Vosk instalado ou reconhecedor pt-BR compatível e permissão de microfone para apps desktop. O Vosk não está embutido no instalador. Não há escuta contínua, auto-colagem ou envio automático. A fala não é gravada em arquivo pelo NEXO. Não use em campos sensíveis. Cancelar no painel interrompe a sessão. O atalho não deve ser interpretado como garantia de um reconhecedor instalado.
- Personalidade: conserva 13 expressões, olhar global, brincadeiras, cochilo e presença contextual; novas ações locais mostram comemoração e o ditado ativa expressão de escuta. Mantém acabamento fosco. Consultas e animações são reduzidas quando oculto.
- Daily: mantém o mapa animado, construção progressiva dos cinco cards, cabeçalho estável, destaques por horário/chuva, fonte Open-Meteo com fallback MET Norway e cache quando disponível. Clima e notícias precisam de internet. O mapa é esquemático, não radar real. Sem narração para evitar travamentos.

## Segurança e limites
Ações são predefinidas, parâmetros validados no main, IPC restrito, contextIsolation/sandbox, CSP, sem execução de comandos livres. Configurações de IA antigas continuam protegidas, mas o chat não chama APIs de IA. Dados Core Plus são salvos no userData, com backups/recuperação do mecanismo existente. Não compartilhe userData. Não é criptografia para notas/memórias; não grave senhas. A janela de widgets recebe só os dados necessários, não conteúdo das memórias. A atualização não inclui novas credenciais ou modelo de voz. A integração Piper permanece opcional para respostas locais; não é usada na rotina. Não há Android, NEXO Food ou integração IA ativa nesta etapa.

## Validação da 0.6.3

- Node 22/Linux: 199 testes, 196 aprovados, zero falhas, três ignorados por exigir Windows. Os testes novos cobrem inicialização sobre navegador, retorno ao desktop, estado desconhecido, falha e reinício do detector, perda de foco, alteração de modo e abertura agendada sem roubar foco. Os testes de presença e detector usam janelas e processos simulados; não são testes físicos de integração Windows. A versão do lockfile coincide com package.json. O workflow permanece inalterado.
- A base desta atualização é o pacote cumulativo 0.6.2, que incorpora 0.6.1, a mesclagem do Claude e as versões anteriores. Os arquivos principais de presença e da 0.6.1 foram comparados com o GitHub. Não houve publicação automática.

### Validações anteriores da mesclagem 0.6.1
- Chromium com IPC simulado, interface HTML/CSS/JS real carregada em memória (a navegação direta foi bloqueada). Testados painel, acesso a memória, configurações de voz, sequência do relógio ao Spotify, permanência do mesmo mapa, 0–5 cards progressivos, temperatura fixa, foco sequencial, pausa e retomada, equalizador reproduzindo/pausado sem remontagem, continuidade em HTTP 503 e fechamento com Esc. Console sem erros de JS. Não houve verificação do CSP no Electron.
- Não executado npm ci, Electron nativo, build NSIS ou testes Windows neste ambiente. Ainda pendentes: clique transparente nativo e DPI/monitores múltiplos, microfone e voz real, Spotify, APIs meteorológicas reais, desempenho CPU/RAM e fidelidade final das transições no Windows. Não há garantia de funcionamento dessas integrações até testar o instalador.
- Base reconstruída dos pacotes disponíveis (0.4.0, 0.5.0, 0.6.0), teste media.test.js corrigido e patch Claude anexado, não um clone do HEAD mais recente. Nenhum commit foi publicado.
