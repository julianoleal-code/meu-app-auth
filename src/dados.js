// src/dados.js
// Consulta dados do usuário logado na Neon Data API.

import { buscarJwt } from './auth';

const DATA_API_URL = process.env.EXPO_PUBLIC_NEON_DATA_API_URL;

function traduzirErroDados(data, status) {
  const code = data && data.code ? String(data.code) : '';

  if (status === 401) return 'Sua sessão expirou. Saia e entre de novo.';
  if (code === '42P01' || code === 'PGRST205') {
    return 'Tabela "tarefas" não encontrada. Confira o passo 14 e atualize o schema cache.';
  }
  if (code === '42501') {
    return 'Sem permissão para ler a tabela. Confira o GRANT do passo 14.';
  }
  return (data && data.message) || 'Erro ao buscar dados (' + status + ').';
}

// Devolve a lista de tarefas do usuário logado (mais novas primeiro).
// Não filtramos por usuário aqui: o RLS do banco já faz isso.
export async function listarTarefas() {
  if (!DATA_API_URL) {
    throw new Error(
      'Variável EXPO_PUBLIC_NEON_DATA_API_URL não encontrada. Confira o .env e rode npx expo start -c.'
    );
  }

  const jwt = await buscarJwt();

  const url =
    DATA_API_URL +
    '/tarefas?select=id,titulo,descricao,status,created_at&order=created_at.desc';

  let resposta;
  try {
    resposta = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: 'Bearer ' + jwt,
        Accept: 'application/json',
      },
    });
  } catch (e) {
    throw new Error('Não foi possível conectar. Verifique sua internet.');
  }

  const texto = await resposta.text();
  let data = null;
  try {
    data = texto ? JSON.parse(texto) : null;
  } catch (e) {
    data = null;
  }

  if (!resposta.ok) {
    throw new Error(traduzirErroDados(data, resposta.status));
  }
  return Array.isArray(data) ? data : [];
}
