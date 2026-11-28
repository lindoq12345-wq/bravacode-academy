# Guia de revisão de Python

## Da entrada ao resultado

Use `input()` para ler texto e valide a conversão antes de fazer contas. Experimente `int("5")` e depois `int("cinco")`. Coloque a conversão em um bloco `try` e trate `ValueError` com uma mensagem que diga como corrigir a entrada.

## Escreva a regra antes da impressão

Separe o cálculo da interface. Uma função que devolve uma categoria pode ser usada em um programa interativo, em uma rotina de lote e em um teste. Compare `prioridade(23)` com `prioridade(24)` antes de criar um relatório.

## Investigue um resultado errado

1. Execute com um caso pequeno que você consegue calcular de cabeça.
2. Na mesma função, use um caso de borda, como zero ou o limite da regra.
3. Leia a última linha do erro Python e a linha do seu código indicada acima.
4. Use o botão Verificar para distinguir saídas esperadas de valores e regras implementadas no Python.

## Próxima prática

Crie uma lista de contribuições fictícias com o valor e a data. Some os valores com uma função e imprima somente as contribuições daquele mês. Teste uma lista vazia, um único item e um valor inválido. O guia é original da BravaCode Academy e está sob CC BY 4.0.
