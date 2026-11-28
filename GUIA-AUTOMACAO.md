# Oficina de automação e IA local

## A mesma decisão em todas as ferramentas

Use três chamados fictícios com os campos `id`, `assunto` e `categoria`. A regra encaminha pagamento ao financeiro, entrega à logística e os demais assuntos ao atendimento. A saída deve preservar o ID e sempre incluir `destino` e `revisar`. Reserve `revisar: true` para entradas inválidas ou respostas fora do contrato. Compare as saídas com os mesmos exemplos em cada implementação.

| Ferramenta | Atividade | Evidência para entregar |
| --- | --- | --- |
| LangGraph | Modele validar, classificar e encaminhar como três nós e inclua uma transição para revisão. Comece com uma função determinística. | Tabela de transições e execução dos três casos de referência. |
| Langflow | Construa um fluxo visual de entrada, instrução de triagem e resultado. Teste primeiro com mensagens fictícias. | Captura do fluxo e comparação de duas respostas com o contrato. |
| Flowise | Peça ao fluxo que devolva a categoria e um resumo curto. Confira que entradas incompletas chegam à revisão. | Saída de um caso válido e de um caso incompleto. |
| n8n | Use um disparo manual, uma entrada de teste e um nó de decisão para definir destino por regra. | Registro da execução e do destino em cada ramo. |
| Dify | Separe a chegada do ticket, a construção da resposta e a saída. Faça a decisão original continuar verificável. | Avaliação manual da mesma amostra em dois fluxos. |
| Node-RED | Injete mensagens em um fluxo, use uma decisão por assunto e confira a saída em um nó de depuração. | JSON de casos e contagem por ramo. |

## Experimento com Ollama

Depois que a versão determinística funcionar, troque apenas a etapa de classificação por um modelo local disponível no Ollama. Use um prompt que liste as categorias aceitas e peça a resposta com a estrutura definida. Antes de encaminhar um chamado, valide a categoria e mantenha a revisão humana para casos fora do contrato.

Meça a diferença de precisão, tempo e respostas inválidas. Compare maiúsculas, mensagem vazia, assunto ambíguo e texto longo. Foque no aprendizado e use as ferramentas como alternativas para a mesma tarefa. A atividade pode ser feita apenas com os caminhos determinísticos enquanto o ambiente de modelo estiver indisponível.

Use somente entradas fictícias. Para compartilhar um fluxo, exporte os casos e a estrutura sem credenciais nem URLs privadas. Conteúdo original sob CC BY 4.0.
