// src/screens/HomeScreen.js
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { sair } from '../auth';
import { listarTarefas } from '../dados';

// Rótulo e cores de cada status (precisa bater com o CHECK da tabela).
const STATUS = {
  pendente: { rotulo: 'Pendente', cor: '#B45309', fundo: '#FEF3C7' },
  em_andamento: { rotulo: 'Em andamento', cor: '#1D4ED8', fundo: '#DBEAFE' },
  concluida: { rotulo: 'Concluída', cor: '#047857', fundo: '#D1FAE5' },
};

// "2026-11-24T19:00:00Z" -> "24/11/2026"
function formatarData(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const dia = String(d.getDate()).padStart(2, '0');
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  return dia + '/' + mes + '/' + d.getFullYear();
}

export default function HomeScreen({ usuario, onSair }) {
  const [tarefas, setTarefas] = useState([]);
  const [carregando, setCarregando] = useState(true); // primeira carga
  const [atualizando, setAtualizando] = useState(false); // puxar para atualizar
  const [erro, setErro] = useState('');
  const [saindo, setSaindo] = useState(false);
  const [erroSair, setErroSair] = useState('');

  const nome = usuario.name || 'usuário';
  const primeiroNome = nome.split(' ')[0];
  const inicial = (usuario.name || usuario.email || '?').charAt(0).toUpperCase();

  // Busca as tarefas. modo: 'inicial' (spinner no meio) ou 'puxar' (spinner no topo).
  async function carregar(modo) {
    setErro('');
    if (modo === 'puxar') setAtualizando(true);
    else setCarregando(true);

    try {
      const lista = await listarTarefas();
      setTarefas(lista);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }

  // Ao abrir a tela, busca uma vez.
  useEffect(() => {
    carregar('inicial');
  }, []);

  async function aoSair() {
    setErroSair('');
    setSaindo(true);
    try {
      await sair();
      onSair();
    } catch (e) {
      setErroSair(e.message);
      setSaindo(false);
    }
  }

  // Números do resumo
  const total = tarefas.length;
  const concluidas = tarefas.filter((t) => t.status === 'concluida').length;
  const abertas = total - concluidas;

  function renderCard({ item }) {
    const s = STATUS[item.status] || {
      rotulo: item.status,
      cor: '#374151',
      fundo: '#E5E7EB',
    };
    return (
      <View style={styles.card}>
        <View style={styles.cardTopo}>
          <Text style={styles.cardTitulo} numberOfLines={2}>
            {item.titulo}
          </Text>
          <View style={[styles.badge, { backgroundColor: s.fundo }]}>
            <Text style={[styles.badgeTexto, { color: s.cor }]}>{s.rotulo}</Text>
          </View>
        </View>
        {item.descricao ? (
          <Text style={styles.cardDescricao}>{item.descricao}</Text>
        ) : null}
        <Text style={styles.cardData}>Criada em {formatarData(item.created_at)}</Text>
      </View>
    );
  }

  const cabecalho = (
    <View>
      <View style={styles.topo}>
        <View style={styles.avatar}>
          <Text style={styles.avatarTexto}>{inicial}</Text>
        </View>
        <View style={styles.topoTextos}>
          <Text style={styles.ola}>Olá, {primeiroNome}!</Text>
          <Text style={styles.email} numberOfLines={1}>
            {usuario.email}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.botaoSair, saindo && styles.botaoDesativado]}
          onPress={aoSair}
          disabled={saindo}
        >
          {saindo ? (
            <ActivityIndicator color="#DC2626" size="small" />
          ) : (
            <Text style={styles.botaoSairTexto}>Sair</Text>
          )}
        </TouchableOpacity>
      </View>

      {erroSair !== '' && <Text style={styles.erro}>{erroSair}</Text>}

      <View style={styles.resumo}>
        <View style={styles.resumoItem}>
          <Text style={styles.resumoValor}>{total}</Text>
          <Text style={styles.resumoRotulo}>Total</Text>
        </View>
        <View style={styles.resumoItem}>
          <Text style={[styles.resumoValor, { color: '#B45309' }]}>{abertas}</Text>
          <Text style={styles.resumoRotulo}>Abertas</Text>
        </View>
        <View style={styles.resumoItem}>
          <Text style={[styles.resumoValor, { color: '#047857' }]}>{concluidas}</Text>
          <Text style={styles.resumoRotulo}>Concluídas</Text>
        </View>
      </View>

      <Text style={styles.secao}>Minhas tarefas</Text>

      {erro !== '' && (
        <View style={styles.caixaErro}>
          <Text style={styles.erro}>{erro}</Text>
          <TouchableOpacity onPress={() => carregar('inicial')}>
            <Text style={styles.tentarDeNovo}>Tentar de novo</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  let vazio = null;
  if (carregando) {
    vazio = <ActivityIndicator size="large" color="#4F46E5" style={{ marginTop: 32 }} />;
  } else if (erro === '') {
    vazio = (
      <View style={styles.vazio}>
        <Text style={styles.vazioTitulo}>Nenhuma tarefa ainda</Text>
        <Text style={styles.vazioTexto}>
          Cadastre tarefas para este e-mail no SQL Editor do Neon (passo 15) e puxe a
          lista para baixo para atualizar.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.tela}
      contentContainerStyle={styles.conteudo}
      data={tarefas}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderCard}
      ListHeaderComponent={cabecalho}
      ListEmptyComponent={vazio}
      refreshControl={
        <RefreshControl
          refreshing={atualizando}
          onRefresh={() => carregar('puxar')}
          colors={['#4F46E5']}
          tintColor="#4F46E5"
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#F3F4F6' },
  conteudo: { padding: 20, paddingTop: 60, paddingBottom: 40 },

  // Cabeçalho
  topo: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
  topoTextos: { flex: 1, marginLeft: 12 },
  ola: { fontSize: 20, fontWeight: '700', color: '#111827' },
  email: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  botaoSair: {
    borderWidth: 1.5,
    borderColor: '#DC2626',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    minWidth: 64,
    alignItems: 'center',
  },
  botaoDesativado: { opacity: 0.6 },
  botaoSairTexto: { color: '#DC2626', fontSize: 14, fontWeight: '600' },

  // Resumo
  resumo: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  resumoItem: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  resumoValor: { fontSize: 24, fontWeight: '700', color: '#111827' },
  resumoRotulo: { fontSize: 12, color: '#6B7280', marginTop: 2 },

  secao: { fontSize: 17, fontWeight: '700', color: '#111827', marginBottom: 12 },

  // Cards
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardTopo: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cardTitulo: { flex: 1, fontSize: 16, fontWeight: '600', color: '#111827' },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeTexto: { fontSize: 12, fontWeight: '600' },
  cardDescricao: { fontSize: 14, color: '#4B5563', marginTop: 8, lineHeight: 20 },
  cardData: { fontSize: 12, color: '#9CA3AF', marginTop: 10 },

  // Estados
  caixaErro: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  erro: { color: '#DC2626', fontSize: 14, marginBottom: 8 },
  tentarDeNovo: { color: '#4F46E5', fontSize: 14, fontWeight: '600' },
  vazio: { alignItems: 'center', marginTop: 24, paddingHorizontal: 16 },
  vazioTitulo: { fontSize: 16, fontWeight: '600', color: '#374151' },
  vazioTexto: { fontSize: 14, color: '#6B7280', textAlign: 'center', marginTop: 6 },
});
