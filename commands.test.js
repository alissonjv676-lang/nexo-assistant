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
