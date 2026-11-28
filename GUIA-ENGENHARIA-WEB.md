# Oficina de engenharia web

Monte um pequeno painel de chamados fictícios. A oficina conecta HTML semântico, CSS responsivo, JavaScript, Git e um protótipo de API. Use dados de teste.

## Etapa 1 — HTML, CSS e JavaScript

Crie `index.html` com o exemplo. Abra no navegador e use o botão cinco vezes. Com Tab e Enter, confira se o contador também responde sem mouse.

```html
<!doctype html>
<html lang="pt-BR">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Chamados fictícios</title>
<style>
  body { margin: 1rem auto; padding: 0 1rem; max-width: 36rem; font: 1rem system-ui; }
  button { padding: .6rem 1rem; }
  button:focus-visible { outline: 3px solid #005a8d; outline-offset: 3px; }
</style>
<main>
  <h1>Painel de chamados</h1>
  <button type="button" id="adicionar">Registrar chamado fictício</button>
  <p role="status">Chamados registrados: <output id="total">0</output></p>
</main>
<script>
  let total = 0;
  const contador = document.querySelector("#total");
  document.querySelector("#adicionar").addEventListener("click", () => {
    total += 1;
    contador.value = total;
  });
</script>
</html>
```

Amplie o painel com uma lista de categorias. Crie o item com `document.createElement("li")` e insira o texto com `textContent`. Confira o layout com 390 px de largura e um título comprido.

## Etapa 2 — Git e revisão

Inicialize um repositório na pasta da oficina com `git init`. Use `git status` antes de adicionar o arquivo. Registre o exemplo com `git add index.html` e `git commit -m "Cria painel de chamados"`. Faça uma segunda alteração e compare com `git diff`. Em um repositório seu no GitHub, experimente descrever a mudança em um pull request de teste.

## Etapa 3 — Contrato HTTP com FastAPI

Crie `main.py` com uma rota `GET` que devolve uma lista fixa. Instale FastAPI e Uvicorn em um ambiente virtual próprio para a oficina.

```python
from fastapi import FastAPI

app = FastAPI()


@app.get("/chamados")
def chamados():
    return [{"id": 1, "categoria": "cadastro", "estado": "aberto"}]
```

Inicie com `python -m uvicorn main:app`. Abra `http://127.0.0.1:8000/docs`, execute a rota e compare o JSON com o contrato esperado. Depois faça uma segunda rota de consulta que responda 404 para IDs inexistentes. Para o exercício com Docker, prepare uma imagem com a versão de Python do seu ambiente e exponha somente a porta de desenvolvimento. Explique onde ficariam configurações e dados persistentes.

## Entrega

Inclua a interface, o código da API, três cenários de teste e instruções para executar localmente. Diga quais passos poderiam ser automatizados numa ferramenta visual e quais exigem revisão humana. Licença do conteúdo original CC BY 4.0.
