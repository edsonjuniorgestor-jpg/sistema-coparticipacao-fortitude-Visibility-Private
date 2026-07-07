# Sistema de Coparticipacao Sul America

Aplicacao web estatica para ler arquivos TXT de posicao fixa da relacao de coparticipacao, validar registros, conferir totais do trailer e exportar a analise em CSV ou PDF.

## Funcionalidades

- Tela de login antes do acesso ao sistema.
- Importacao de arquivos `.txt` no navegador, sem envio para servidor.
- Leitura do layout oficial com registros `10` (header), `20` (detalhe) e `90` (trailer).
- Valor de coparticipacao lido pela regra correta: campo numerico de 15 posicoes, com 13 inteiros e 2 decimais.
- Aplicacao do sinal `+` ou `-` informado no detalhe e no trailer.
- Validacao de tamanho minimo, tipo de registro, campos obrigatorios, CPF, total do trailer e quantidade de linhas do arquivo.
- Tabela com busca por nome, CPF, codigo, setor, empresa ou titular.
- Exportacao para CSV.
- Exportacao para PDF usando a impressao do navegador.

## Como rodar localmente

Este projeto nao exige instalacao de dependencias.

1. Abra a pasta do projeto.
2. De dois cliques em `index.html`.
3. Selecione um arquivo TXT ou clique em `Carregar exemplo`.

Credenciais iniciais:

```text
Usuario: fortitude
Senha: Fortitude@2026
```

Para alterar, edite o arquivo `src/config.js`.

## Configuracao para o dono do sistema

O arquivo que o dono precisa alterar e:

```text
src/config.js
```

Exemplo:

```js
window.FORTITUDE_CONFIG = {
  appName: "Conferencia de coparticipacao",
  companyName: "Fortitude",
  loginUser: "fortitude",
  loginPassword: "Fortitude@2026"
};
```

Para trocar login e senha, altere somente:

```js
loginUser: "novo_usuario",
loginPassword: "nova_senha"
```

Depois salve, faca commit e envie para o GitHub. A Vercel publica automaticamente a nova versao.

Tambem e possivel servir a pasta com qualquer servidor estatico, por exemplo:

```powershell
python -m http.server 8080
```

Depois acesse:

```text
http://localhost:8080
```

## Layout TXT usado pelo sistema

### Header - tipo `10`

| Posicao | Tamanho | Campo | Regra |
| --- | ---: | --- | --- |
| 01-02 | 2 | Tipo de Registro | `10` |
| 03-12 | 10 | Data de Geracao do Arquivo | Data no formato `dd/mm/aaaa` ou digitos equivalentes |
| 13-19 | 7 | Mes de Competencia | Mes no formato `mm/aaaa` ou digitos equivalentes |
| 20-150 | 131 | Area Livre | Brancos |

### Detalhe - tipo `20`

| Posicao | Tamanho | Campo | Regra |
| --- | ---: | --- | --- |
| 01-02 | 2 | Tipo de Registro | `20` |
| 03-18 | 16 | Codigo do Beneficiario | Obrigatorio |
| 19-50 | 32 | Nome do Beneficiario | Obrigatorio |
| 51-56 | 6 | Setor | Setor de lotacao do titular |
| 57-68 | 12 | CPF | CPF do titular |
| 69-75 | 7 | Mes de referencia | Mes de pagamento do sinistro |
| 76-76 | 1 | Sinal | `+` ou `-` |
| 77-91 | 15 | Valor da Coparticipacao | Numerico, 13 inteiros e 2 decimais |
| 92-96 | 5 | Codigo da Empresa | Codigo da empresa |
| 97-106 | 10 | Data de Nascimento | Data de nascimento do beneficiario |
| 107-121 | 15 | Codigo do Titular | Codigo do titular sem prefixo da empresa |
| 122-153 | 32 | Nome do Titular | Nome do titular do plano |
| 153-181 | 29 | Area Livre | Brancos |

### Trailer - tipo `90`

| Posicao | Tamanho | Campo | Regra |
| --- | ---: | --- | --- |
| 01-02 | 2 | Tipo de Registro | `90` |
| 03-03 | 1 | Sinal | `+` ou `-` |
| 04-18 | 15 | Valor Total da Coparticipacao | Numerico, 13 inteiros e 2 decimais |
| 19-24 | 6 | Quantidade de Linhas do arquivo | Total fisico de linhas, incluindo header e trailer |
| 25-150 | 126 | Area Livre | Brancos |

## Regra de valores

Os campos de valor nao possuem virgula nem ponto. O sistema divide o numero por 100.

Exemplo:

```text
000000000012345
```

Resultado:

```text
R$ 123,45
```

Se o sinal do registro for `-`, o valor entra como negativo.

## Exportar PDF

O botao `Exportar PDF` abre uma janela de impressao formatada em A4 horizontal. Para salvar:

1. Clique em `Exportar PDF`.
2. Escolha `Salvar como PDF` na impressora do navegador.
3. Confirme o destino do arquivo.

## Publicacao online

Como o sistema e estatico, ele pode ser publicado gratuitamente em plataformas simples.

Importante: o login incluido neste projeto e uma barreira simples de acesso no navegador. Para uma protecao forte em ambiente online, use tambem uma camada de autenticacao do provedor de hospedagem, como Cloudflare Access, Netlify Password Protection, Vercel Authentication ou um backend proprio.

### GitHub Pages

1. Crie um repositorio no GitHub.
2. Envie os arquivos `index.html`, `README.md` e a pasta `src`.
3. No GitHub, abra `Settings > Pages`.
4. Em `Build and deployment`, escolha `Deploy from a branch`.
5. Selecione a branch `main` e a pasta `/root`.
6. Salve e aguarde o link publicado.

### Netlify

1. Acesse Netlify e escolha `Add new site`.
2. Envie a pasta do projeto por drag and drop.
3. Aguarde a publicacao.

### Vercel

1. Importe o repositorio no Vercel.
2. Mantenha o framework como `Other`.
3. Publique sem comando de build.

## Privacidade

O processamento acontece no navegador. O TXT nao e enviado para backend por este projeto.
