# CricketToon 3D 🏏

Protótipo jogável de críquete cartoon em 3D, feito com Three.js, Node.js, Express e Socket.IO.

## O que já está implementado

- Campo 3D com gramado, pitch, arquibancada, torcida, placar, nuvens e vegetação.
- Personagem principal em formato de patinho, bowler, caracóis decorativos e bola.
- Movimento por teclado (WASD/setas) e controles direcionais para celular.
- Botão de rebater / tecla Espaço, pontuação, wickets e overs.
- Duas perspectivas: isométrica e terceira pessoa (tecla C).
- Criação e entrada em salas multiplayer por código, até 4 participantes.
- Sincronização de placar e movimento básico entre jogadores.
- Interface adaptável para computador e celular.

> Este é um primeiro protótipo funcional. O multiplayer sincroniza sala, placar e posição dos jogadores; a simulação de física, regras completas de críquete, matchmaking público e modelos Blender personalizados podem ser evoluídos em próximas etapas.

## Requisitos

- Node.js 20 ou superior
- VS Code
- Navegador atualizado

## Instalação no Windows

1. Extraia o ZIP.
2. Abra a pasta `CricketToon` no VS Code.
3. Abra o terminal integrado: **Terminal > New Terminal**.
4. Instale as dependências:

   ```bash
   npm install
   ```

5. Inicie o servidor:

   ```bash
   npm start
   ```

6. Abra no navegador:

   **http://crickettoon.local:3000**

### Configurar o endereço com o nome do jogo (Windows)

Para usar `crickettoon.local` em vez de `localhost`, o Windows precisa associar esse nome ao seu próprio computador:

1. Abra o Bloco de Notas como administrador.
2. Abra o arquivo `C:\Windows\System32\drivers\etc\hosts` (selecione "Todos os arquivos").
3. Adicione esta linha no final:

   ```text
   127.0.0.1 crickettoon.local
   ```

4. Salve e acesse `http://crickettoon.local:3000`.

O servidor escuta em `0.0.0.0`, então outros dispositivos da mesma rede podem acessar pelo IP local do computador que está executando o servidor, usando a porta `3000`. Para usar o nome personalizado também em outros dispositivos, configure a mesma associação no arquivo hosts deles.

## Comandos úteis

```bash
npm install       # instala os pacotes
npm start         # inicia o jogo
npm run dev       # reinicia o servidor quando server.js mudar
```

## Controles

| Ação | PC | Celular |
|---|---|---|
| Mover | WASD ou setas | Botões direcionais |
| Rebater | Espaço | Botão REBATER |
| Trocar câmera | C ou botão Câmera | Botão Câmera |

## Estrutura

```text
CricketToon/
├── public/
│   ├── game.js
│   ├── index.html
│   └── style.css
├── package.json
├── server.js
├── README.md
└── .gitignore
```

## Observação sobre publicação

O endereço `crickettoon.local` é um nome local configurado no computador, não um domínio público. Para jogar pela internet com amigos que estejam fora da mesma rede, publique o projeto em um serviço de hospedagem que suporte Node.js e WebSocket/Socket.IO.
