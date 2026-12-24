import test from "node:test";
import assert from "node:assert/strict";
import { answerAssistantQuestion } from "../assistant-faq.js";

test("responde perguntas frequentes ignorando acentos e maiúsculas", () => {
  assert.match(answerAssistantQuestion("OS CURSOS SÃO GRATUITOS?"), /curso Radar Code Academy custa R\$ 97 no lançamento/i);
  assert.match(answerAssistantQuestion("Como funciona o certificado?"), /não equivale a diploma reconhecido pelo MEC/i);
  assert.match(answerAssistantQuestion("Como apoio via PIX?"), /R\$ 10, R\$ 20 ou R\$ 50/);
});

test("orienta estudantes em trilhas, projetos e progresso", () => {
  assert.match(answerAssistantQuestion("Estou começando agora"), /trilha de Python, que tem 40 aulas/i);
  assert.match(answerAssistantQuestion("Quero uma ideia de projeto"), /lista de tarefas/i);
  assert.match(answerAssistantQuestion("Como salvo meu progresso?"), /fica salvo neste navegador/i);
  assert.match(answerAssistantQuestion("Tem oficina de n8n?"), /oficinas de automação com IA e n8n/i);
});

test("não inventa respostas para assuntos fora da FAQ", () => {
  assert.match(answerAssistantQuestion("Qual é a previsão do tempo?"), /Ainda não tenho uma resposta pronta/i);
  assert.match(answerAssistantQuestion("  "), /Escreva uma dúvida/i);
});
