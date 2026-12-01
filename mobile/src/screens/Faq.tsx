import React, { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Feather } from '@expo/vector-icons';
import api from '../api/client';
import { ThemeContext } from '../contexts/ThemeContext';
import { AuthContext } from '../contexts/AuthContext';
import XmbBackground from '../components/XmbBackground';
import GlassCard from '../components/GlassCard';

export default function Faq({ navigation }: any) {
  const [faqs, setFaqs] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  // Estados do modal de criação/edição
  const [modalVisible, setModalVisible] = useState(false);
  const [editingFaq, setEditingFaq] = useState<any | null>(null);
  const [category, setCategory] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { isDark, colors } = useContext(ThemeContext);
  const { user } = useContext(AuthContext);

  const canManage = user?.role === 'technician' || user?.role === 'manager';

  const modalCardBg = isDark ? '#12161F' : '#F8FAFC';
  const fieldBg = isDark ? '#0A0D12' : '#FFFFFF';
  const backdropBg = isDark ? 'rgba(0, 0, 0, 0.78)' : 'rgba(15, 23, 42, 0.45)';

  async function loadFaqs() {
    try {
      setError(false);
      const res = await api.get('/api/v1/faqs');
      setFaqs(res.data);
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadFaqs();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadFaqs();
  };

  function openCreateModal() {
    setEditingFaq(null);
    setCategory('');
    setQuestion('');
    setAnswer('');
    setModalVisible(true);
  }

  function openEditModal(faq: any) {
    setEditingFaq(faq);
    setCategory(faq.category || '');
    setQuestion(faq.question || '');
    setAnswer(faq.answer || '');
    setModalVisible(true);
  }

  function closeModal() {
    Keyboard.dismiss();
    setModalVisible(false);
    setEditingFaq(null);
  }

  async function handleSaveFaq() {
    Keyboard.dismiss();

    if (!question.trim() || !answer.trim()) {
      Alert.alert('Atenção', 'Preencha a pergunta e a resposta.');
      return;
    }

    const payload = {
      faq: {
        category: category.trim(),
        question: question.trim(),
        answer: answer.trim(),
      },
    };

    try {
      setSubmitting(true);
      if (editingFaq) {
        const res = await api.patch(`/api/v1/faqs/${editingFaq.id}`, payload);
        setFaqs((prev) =>
          prev.map((item) => (item.id === editingFaq.id ? res.data : item))
        );
      } else {
        const res = await api.post('/api/v1/faqs', payload);
        setFaqs((prev) => [res.data, ...prev]);
      }

      setCategory('');
      setQuestion('');
      setAnswer('');
      setEditingFaq(null);
      setModalVisible(false);
    } catch (err: any) {
      const msg =
        err.response?.data?.errors?.join('\n') ||
        err.response?.data?.error ||
        'Não foi possível salvar a dúvida.';
      Alert.alert('Erro', msg);
    } finally {
      setSubmitting(false);
    }
  }

  function handleDeleteFaq(faq: any) {
    Alert.alert(
      'Excluir dúvida',
      `Deseja realmente excluir "${faq.question}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingId(faq.id);
              await api.delete(`/api/v1/faqs/${faq.id}`);
              setFaqs((prev) => prev.filter((item) => item.id !== faq.id));
              if (expandedId === faq.id) setExpandedId(null);
            } catch (err: any) {
              const msg =
                err.response?.data?.errors?.join('\n') ||
                err.response?.data?.error ||
                'Não foi possível excluir a dúvida.';
              Alert.alert('Erro', msg);
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  }

  const filteredFaqs = faqs.filter((faq: any) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return (
      (faq.question || '').toLowerCase().includes(term) ||
      (faq.answer || '').toLowerCase().includes(term) ||
      (faq.category || '').toLowerCase().includes(term)
    );
  });

  return (
    <XmbBackground>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accentSilver} />}
      >
        <View style={styles.topHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Dúvidas Frequentes</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Veja se seu problema já tem solução antes de abrir um chamado.
            </Text>
          </View>

          {canManage && (
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: fieldBg, borderColor: colors.border }]}
              onPress={openCreateModal}
            >
              <Feather name="plus" size={18} color={colors.accentSilver} />
              <Text style={[styles.addBtnText, { color: colors.accentSilver }]}>Nova</Text>
            </TouchableOpacity>
          )}
        </View>

        <TextInput
          style={[styles.searchInput, { backgroundColor: fieldBg, borderColor: colors.border, color: colors.textPrimary }]}
          placeholder="Buscar dúvida..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />

        {loading ? (
          <ActivityIndicator size="large" color={colors.accentSilver} style={{ marginTop: 40 }} />
        ) : error ? (
          <View style={styles.emptyBox}>
            <Text style={{ color: colors.statusDanger, marginBottom: 12 }}>Erro ao carregar dúvidas.</Text>
            <TouchableOpacity style={[styles.retryBtn, { borderColor: colors.border }]} onPress={loadFaqs}>
              <Text style={{ color: colors.accentSilver, fontWeight: 'bold' }}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : filteredFaqs.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>Nenhuma dúvida encontrada.</Text>
        ) : (
          filteredFaqs.map((faq: any) => {
            const isOpen = expandedId === faq.id;
            return (
              <GlassCard key={faq.id} onPress={() => setExpandedId(isOpen ? null : faq.id)}>
                <View style={styles.cardBody}>
                  {faq.category ? (
                    <Text style={[styles.categoryTag, { color: colors.accentSilver }]}>{faq.category.toUpperCase()}</Text>
                  ) : null}
                  <View style={styles.cardHeader}>
                    <Text style={[styles.question, { color: colors.textPrimary }]}>{faq.question}</Text>
                    <Feather name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.accentSilver} />
                  </View>
                  {isOpen && (
                    <Text style={[styles.answer, { color: colors.textSecondary }]}>{faq.answer}</Text>
                  )}

                  {canManage && (
                    <View style={[styles.cardActions, { borderTopColor: colors.border }]}>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: fieldBg, borderColor: colors.border }]}
                        onPress={() => openEditModal(faq)}
                      >
                        <Feather name="edit-2" size={14} color={colors.accentSilver} />
                        <Text style={[styles.actionText, { color: colors.textPrimary }]}>Editar</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: fieldBg, borderColor: colors.border }]}
                        onPress={() => handleDeleteFaq(faq)}
                        disabled={deletingId === faq.id}
                      >
                        {deletingId === faq.id ? (
                          <ActivityIndicator size="small" color={colors.statusDanger} />
                        ) : (
                          <>
                            <Feather name="trash-2" size={14} color={colors.statusDanger} />
                            <Text style={[styles.actionText, { color: colors.statusDanger }]}>Excluir</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </GlassCard>
            );
          })
        )}

        {!loading && (
          <TouchableOpacity
            style={[styles.helpBtn, { backgroundColor: fieldBg, borderColor: colors.border }]}
            onPress={() => navigation.navigate('NewTicket')}
          >
            <Feather name="plus-circle" size={18} color={colors.accentSilver} style={{ marginRight: 8 }} />
            <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Não resolveu? Abrir um chamado</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Modal para criar ou editar FAQ */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={closeModal}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={[styles.modalOverlay, { backgroundColor: backdropBg }]}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.keyboardWrapper}
            >
              <TouchableWithoutFeedback onPress={() => {}}>
                <View style={[styles.modalOuter, { borderColor: colors.border }]}>
                  <BlurView
                    intensity={isDark ? 45 : 85}
                    tint={isDark ? 'dark' : 'light'}
                    style={[styles.modalContent, { backgroundColor: modalCardBg }]}
                  >
                    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                      <View style={styles.modalHeader}>
                        <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                          {editingFaq ? 'Editar Dúvida Frequente' : 'Nova Dúvida Frequente'}
                        </Text>
                        <TouchableOpacity
                          onPress={closeModal}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Feather name="x" size={22} color={colors.textSecondary} />
                        </TouchableOpacity>
                      </View>

                      <TextInput
                        style={[styles.input, { backgroundColor: fieldBg, borderColor: colors.border, color: colors.textPrimary }]}
                        placeholder="Categoria (ex: Rede, Impressora, Sistema)"
                        placeholderTextColor={colors.textMuted}
                        value={category}
                        onChangeText={setCategory}
                        returnKeyType="next"
                      />

                      <TextInput
                        style={[styles.input, { backgroundColor: fieldBg, borderColor: colors.border, color: colors.textPrimary }]}
                        placeholder="Pergunta"
                        placeholderTextColor={colors.textMuted}
                        value={question}
                        onChangeText={setQuestion}
                        returnKeyType="next"
                      />

                      <TextInput
                        style={[styles.input, styles.textArea, { backgroundColor: fieldBg, borderColor: colors.border, color: colors.textPrimary }]}
                        placeholder="Resposta / Passo a passo da solução..."
                        placeholderTextColor={colors.textMuted}
                        value={answer}
                        onChangeText={setAnswer}
                        multiline
                        numberOfLines={4}
                      />

                      <View style={styles.modalActions}>
                        <TouchableOpacity
                          style={[styles.hideKeyboardBtn, { backgroundColor: fieldBg, borderColor: colors.border }]}
                          onPress={Keyboard.dismiss}
                        >
                          <Feather name="chevron-down" size={18} color={colors.textSecondary} />
                          <Text style={[styles.hideKeyboardText, { color: colors.textSecondary }]}>Fechar teclado</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.submitBtn,
                            {
                              backgroundColor: colors.accentSilver,
                              borderColor: colors.border,
                              opacity: submitting ? 0.6 : 1,
                            },
                          ]}
                          onPress={handleSaveFaq}
                          disabled={submitting}
                        >
                          {submitting ? (
                            <ActivityIndicator size="small" color={colors.background} />
                          ) : (
                            <Text style={[styles.submitBtnText, { color: colors.background }]}>
                              {editingFaq ? 'Salvar Alterações' : 'Salvar Dúvida'}
                            </Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    </ScrollView>
                  </BlurView>
                </View>
              </TouchableWithoutFeedback>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </XmbBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 15 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14 },
  addBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, marginLeft: 10 },
  addBtnText: { fontSize: 13, fontWeight: 'bold', marginLeft: 4 },
  searchInput: { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 15, marginBottom: 16 },
  cardBody: { padding: 18 },
  categoryTag: { fontSize: 11, fontWeight: 'bold', marginBottom: 6 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  question: { fontSize: 16, fontWeight: '600', flex: 1, marginRight: 10 },
  answer: { fontSize: 14, marginTop: 10, lineHeight: 20 },
  cardActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14, paddingTop: 12, borderTopWidth: 1 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1 },
  actionText: { fontSize: 12, fontWeight: '600' },
  emptyBox: { alignItems: 'center', marginTop: 30 },
  emptyText: { textAlign: 'center', marginTop: 30 },
  retryBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10, borderWidth: 1 },
  helpBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 15, borderRadius: 12, borderWidth: 1, marginTop: 10 },
  modalOverlay: { flex: 1, justifyContent: 'center', padding: 20 },
  keyboardWrapper: { width: '100%', maxHeight: '85%' },
  modalOuter: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  modalContent: { padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold' },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14, marginBottom: 12 },
  textArea: { minHeight: 90, textAlignVertical: 'top' },
  modalActions: { gap: 10, marginTop: 4 },
  hideKeyboardBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 10, padding: 10, gap: 6 },
  hideKeyboardText: { fontSize: 13, fontWeight: '600' },
  submitBtn: { borderWidth: 1, borderRadius: 10, padding: 14, alignItems: 'center' },
  submitBtnText: { fontWeight: 'bold', fontSize: 15 },
});