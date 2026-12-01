const {test}=require('node:test');const assert=require('node:assert/strict');const {parseCommand}=require('./commands');
test('timer',()=>assert.deepEqual(parseCommand('timer 10 minutos para pizza'),{type:'timer',seconds:600,label:'timer 10 minutos para pizza'}));test('limites',()=>assert.equal(parseCommand('timer 0 segundos').type,'error'));test('nota',()=>assert.deepEqual(parseCommand('Anota comprar café'),{type:'note',text:'comprar café'}));test('comando desconhecido',()=>assert.equal(parseCommand('apaga arquivos').type,'unknown'));test('hora',()=>assert.equal(parseCommand('Que horas são?').type,'clock'));
test('lembrete',()=>assert.deepEqual(parseCommand('me lembra de ligar em 30 minutos'),{type:'timer',seconds:1800,label:'me lembra de ligar em 30 minutos'}));
test('tarefa',()=>assert.deepEqual(parseCommand('cria uma tarefa de revisar o site'),{type:'task',text:'revisar o site'}));
test('pc',()=>assert.equal(parseCommand('Como está meu PC?').type,'pc'));
test('site permitido',()=>assert.deepEqual(parseCommand('abre Google Ads'),{type:'site',name:'google ads'}));
test('site arbitrario bloqueado',()=>assert.equal(parseCommand('abre https://example.com').type,'unknown'));
test('timer abbreviated minutes',()=>assert.equal(parseCommand('timer 10 min').seconds,600));
test('note removes que',()=>assert.equal(parseCommand('anota que preciso comprar café').text,'preciso comprar café'));
test('natural reminder daqui a',()=>assert.equal(parseCommand('me lembra de ligar daqui a 30 min').seconds,1800));

test('São Paulo clock works offline',()=>assert.deepEqual(parseCommand('Que horas são em São Paulo sabe me dizer?'),{type:'clock',timeZone:'America/Sao_Paulo'}));
test('other cities not guessed',()=>assert.equal(parseCommand('Que horas são em Tóquio?').type,'unknown'));

test('media commands use local parser',()=>{for(const [s,action] of [['Pausa a música','pause'],['Despausa a música','play'],['Pula essa música','next'],['Música anterior','previous'],['Qual música está tocando?','status'],['Abre Spotify','open'],['Toca uma música no Spotify','play'],['Pausa música','pause']])assert.deepEqual(parseCommand(s),{type:'media',action});});
test('search preserves accents and only opens search',()=>{assert.deepEqual(parseCommand('Toca João Gomes'),{type:'media',action:'search',query:'João Gomes'});assert.deepEqual(parseCommand('Pesquisa Djavan no Spotify'),{type:'media',action:'search',query:'Djavan'});});
test('non-music search remains unknown',()=>assert.equal(parseCommand('procura o arquivo relatório').type,'unknown'));
test('too-long music search rejected',()=>assert.equal(parseCommand('toca '+ 'a'.repeat(121)).type,'error'));

test('informal current track questions route to Spotify locally',()=>{
  for(const text of ['qual a musica q ta tocando agora?','Qual o nome da música que está tocando?','que música tá tocando?','me fala qual música tá tocando agora','Nexo, o que tá tocando agora?','Ei, Nexo, me diz qual a música que tá tocando no Spotify','quem está cantando?'])assert.deepEqual(parseCommand(text),{type:'media',action:'status'},text);
});
test('informal media controls route locally before AI',()=>{
  for(const [text,action] of [['pode pausar essa música?','pause'],['pausa ela por favor','pause'],['NEXO, despausa aí','play'],['dá play no Spotify','play'],['continua a música','play'],['pula pra próxima','next'],['pode trocar de música?','next'],['volta uma música','previous'],['volte pra anterior','previous']])assert.deepEqual(parseCommand(text),{type:'media',action},text);
});
test('does not treat music advice or negations as actions',()=>{
  for(const text of ['não pausa a música','como pausar a música?','explique o Spotify','qual música devo ouvir?','como tocar guitarra?','para o computador'])assert.equal(parseCommand(text).type,'unknown',text);
});
test('conversational search keeps original artist spelling',()=>assert.deepEqual(parseCommand('Nexo, pode tocar João Gomes no Spotify?'),{type:'media',action:'search',query:'João Gomes'}));

require('node:test').test('weather questions are local',()=>{for(const text of ['Vai chover hoje?', 'Como tá o clima?', 'Previsão do tempo','Mostra o clima'])require('node:assert/strict').deepEqual(parseCommand(text),{type:'weather'});});
